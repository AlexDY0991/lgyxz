// node tools/mapedit/caves/shape.mjs p80 out.json : what can be walked on, worked
// out from the block plan itself, in map units (goes into src/maps/caves.json)
import fs from 'node:fs'
import {reach,rimAt} from './plan.js'
const id=process.argv[2],P=(await import('./'+id+'.js')).default,th=P.theta*Math.PI/180,c=Math.cos(th),s=Math.sin(th),r0=Math.round
const at=(u,v,y=0)=>[r0(1350+u*c-v*s),r0(900+(u*s+v*c)*.676-y*.7369)]
const floors=[],holes=[],rooms=[],near=h=>[h*1.09*s+8,h*1.09*c+6]
P.rooms||={};P.doors||=[]
const W=P.wall,lv=k=>P.rooms[k]?P.rooms[k][4]:P.blobs[k][4],lift=(u,v)=>Math.max(0,...Object.values(P.rooms).filter(r=>u>r[0]-70&&u<r[2]+70&&v>r[1]-70&&v<r[3]+70).map(r=>r[4]))
for(const [k,r] of Object.entries(P.rooms)){
 const t={...{l:16,t:18,r:near(W+Math.max(0,-r[4]))[0],b:near(W+Math.max(0,-r[4]))[1]},...(P.trim?.[k]||{})},[u0,v0,u1,v1]=[r[0]+t.l,r[1]+t.t,r[2]-t.r,r[3]-t.b],y=r[4]
 for(const q of P.cut?.[k]||[[u0,v0,u1,v1]]){const [a,b,d,e]=[Math.max(u0,q[0]),Math.max(v0,q[1]),Math.min(u1,q[2]),Math.min(v1,q[3])];floors.push([at(a,b,y),at(d,b,y),at(d,e,y),at(a,e,y)].flat())}
 const [x,yy]=at((u0+u1)/2,(v0+v1)/2,y),q=Math.min((u1-u0)/2,(v1-v0)/2)
 const hu=(u1-u0)/2,hv=(v1-v0)/2,rx=Math.min(hu/c*.98,hv/s*.98),ry=.676*Math.min(hu/s,hv/c)*.98;const Q=P.at?.[k];if(Q){const [x,z]=at(Q[0],Q[1],y);rooms.push([x,z,Q[2]||r0(Math.min(rx,Math.hypot(hu*c,hv*s))*.6),Q[3]||r0(ry*.6),k])}else rooms.push([x,yy,r0(Math.min(rx,Math.hypot(hu*c,hv*s))*.6),r0(ry*.6),k])}
for(const d of P.doors){const a=P.rooms[d[4]][4],b=P.rooms[d[5]][4],m=9,H=W+14,[er,eb]=near(H+Math.abs(a-b))
 if(d[6]==='u')floors.push([at(d[0]-er-14,d[1]+m,a),at(d[2]+30,d[1]+m,b),at(d[2]+30,d[3]-eb*.92,b),at(d[0]-er-14,d[3]-eb*.92,a)].flat())
 else floors.push([at(d[0]+m,d[1]-eb-14,a),at(d[2]-er*.9,d[1]-eb-14,a),at(d[2]-er*.9,d[3]+32,b),at(d[0]+m,d[3]+32,b)].flat())}
const hole=(u,v,y,a,b,h)=>{const [x,z]=at(u,v,y);holes.push([x,r0(z-h*.28),r0(Math.hypot(a*c,b*s)*1.15+5),r0(Math.hypot(a*s,b*c)*.676*1.15+4+h*.26)])}
// Natural chambers: their own outline, a step in from the wall. Nothing stands in front of them.
const ways=[]
for(const [k,b] of Object.entries(P.blobs||{})){const pts=[];for(let i=0;i<40;i++){const t=i/40*2*Math.PI,m=Math.min(b[2],b[3]),q=reach(k,b,t)*(1-11/m);pts.push(at(b[0]+Math.cos(t)*b[2]*q,b[1]+Math.sin(t)*b[3]*q,b[4]))}floors.push(pts.flat());const Q=P.at?.[k],[x,y]=at(Q?Q[0]:b[0],Q?Q[1]:b[1],b[4]);rooms.push(Q&&Q[2]?[x,y,Q[2],Q[3],k]:[x,y,r0(b[2]*.7),r0(b[3]*.676*.7),k])}
for(const p of P.paths||[])for(let i=1;i<p.length-1;i++){const [a,b]=[p[i],p[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),w=p[0]-7,nx=-(b[1]-a[1])/L*w,ny=(b[0]-a[0])/L*w,ex=(b[0]-a[0])/L*44,ey=(b[1]-a[1])/L*44
 floors.push([at(a[0]+nx-ex,a[1]+ny-ey,a[2]),at(b[0]+nx+ex,b[1]+ny+ey,b[2]),at(b[0]-nx+ex,b[1]-ny+ey,b[2]),at(a[0]-nx-ex,a[1]-ny-ey,a[2])].flat())}
for(const [a,b,c,d,w,y,z=y] of P.spans||[]){const L=Math.hypot(c-a,d-b),nx=-(d-b)/L*(w-6),ny=(c-a)/L*(w-6),ex=(c-a)/L*26,ey=(d-b)/L*26;floors.push([at(a+nx-ex,b+ny-ey,y),at(c+nx+ex,d+ny+ey,z),at(c-nx+ex,d-ny+ey,z),at(a-nx-ex,b-ny-ey,y)].flat())}
const K=(f,k)=>(u,v,y,...a)=>f(u,v,y,k,...a)
const no=()=>({scale:{set(){}},position:{set(){}},rotation:{},material:{}}),al=(k,a,b)=>k==='u'?[a,b]:[b,a],R=Math.random
const api=new Proxy({rr:(a,b)=>(a+b)/2,R:()=>.5,P,lv,rim:(k,a,f=1)=>rimAt(P,k,a,f),T:new Proxy({},{get:()=>function(){}}),M:{},root:{add(){}},lamps:[],
 block:(u,v,y,a,b,h=0)=>hole(u,v,y,a,b,h),tomb:(u,v,y,k)=>hole(u,v,y,...al(k,26,13),14),table:(u,v,y,k)=>hole(u,v,y,...al(k,22,9),12),statue:(u,v,y)=>hole(u,v,y,13,13,46),lantern:(u,v,y)=>hole(u,v,y,8,8,26),stub:(u,v,y,h)=>hole(u,v,y,12,12,Math.min(h*.8,40)),vat:(u,v,y,r=34)=>hole(u,v,y,r*.74,r*.74,30),crag:(u,v,y,r)=>hole(u,v,y,r*1.1,r*.9,r*.5),
 shelf:(u,v,y,k,l=70)=>hole(u,v,y,...al(k,l*.43,8),26)
 ,crystal:(u,v,y,r)=>hole(u,v,y,r*.7,r*.7,r*.8),winch:(u,v,y,r=34)=>hole(u,v,y,r+16,r+18,20),shaft:(u,v,y,r)=>hole(u,v,y,r+5,r+5,0),cart:(u,v,y)=>hole(u,v,y,18,13,14),boat:(u,v,y,r=0,l=74)=>hole(u,v,y,Math.abs(Math.cos(r))*l*.45+8,Math.abs(Math.sin(r))*l*.45+10,6),rib:(u,v,y,H)=>hole(u,v,y,H*.045+4,H*.045+4,8),bell:(u,v,y,r)=>hole(u,v,y,r*.9,r*.9,r*.6)
 ,hourglass:(u,v,y,h)=>hole(u,v,y,h*.3,h*.3,h*.3),sinkhole:(u,v,y,a=40,b=30)=>hole(u,v,y,a,b,0),chest:(u,v,y)=>hole(u,v,y,8,5,4),anchor:(u,v,y,s=1)=>hole(u,v,y,30*s,16*s,4),gear:(u,v,y,r,flat=1)=>hole(u,v,y,flat?r*.9:r*.8,flat?r*.9:8,flat?0:r),post:(u,v,y)=>hole(u,v,y,6,6,20)},{get:(o,k)=>k in o?o[k]:no})
P.build(api);for(const h of P.holes||[])hole(...h)
// Places by name, on the 1500 × 1000 picture that caves.js counts in.
const marks={};for(const [k,[u,v,y=0]] of Object.entries(P.marks||{})){const [a,b]=at(u,v,typeof y==='string'?lv(y):y);marks[k]=[r0(a/1.8),r0(b/1.8)]}
fs.writeFileSync(process.argv[3]||id+'.shape.json',JSON.stringify({rooms,floors,holes,...P.marks&&{marks}}));console.log(rooms.length,floors.length,holes.length)
