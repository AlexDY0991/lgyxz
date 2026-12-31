// node tools/mapedit/caves/shape.mjs p80 out.json : what can be walked on, worked
// out from the block plan itself, in map units (goes into src/maps/caves.json)
import fs from 'node:fs'
const id=process.argv[2],P=(await import('./'+id+'.js')).default,th=P.theta*Math.PI/180,c=Math.cos(th),s=Math.sin(th),r0=Math.round
const at=(u,v,y=0)=>[r0(1350+u*c-v*s),r0(900+(u*s+v*c)*.676-y*.7369)]
const floors=[],holes=[],rooms=[],near=h=>[h*1.09*s+8,h*1.09*c+6]
const W=P.wall,lift=(u,v)=>Math.max(0,...Object.values(P.rooms).filter(r=>u>r[0]-70&&u<r[2]+70&&v>r[1]-70&&v<r[3]+70).map(r=>r[4]))
for(const [k,r] of Object.entries(P.rooms)){
 const t={...{l:16,t:18,r:near(W+Math.max(0,-r[4]))[0],b:near(W+Math.max(0,-r[4]))[1]},...(P.trim?.[k]||{})},[u0,v0,u1,v1]=[r[0]+t.l,r[1]+t.t,r[2]-t.r,r[3]-t.b],y=r[4]
 for(const q of P.cut?.[k]||[[u0,v0,u1,v1]]){const [a,b,d,e]=[Math.max(u0,q[0]),Math.max(v0,q[1]),Math.min(u1,q[2]),Math.min(v1,q[3])];floors.push([at(a,b,y),at(d,b,y),at(d,e,y),at(a,e,y)].flat())}
 const [x,yy]=at((u0+u1)/2,(v0+v1)/2,y),q=Math.min((u1-u0)/2,(v1-v0)/2)
 const hu=(u1-u0)/2,hv=(v1-v0)/2,rx=Math.min(hu/c*.98,hv/s*.98),ry=.676*Math.min(hu/s,hv/c)*.98;const Q=P.at?.[k];if(Q){const [x,z]=at(Q[0],Q[1],y);rooms.push([x,z,Q[2],Q[3],k])}else rooms.push([x,yy,r0(Math.min(rx,Math.hypot(hu*c,hv*s))*.6),r0(ry*.6),k])}
for(const d of P.doors){const a=P.rooms[d[4]][4],b=P.rooms[d[5]][4],m=9,H=W+14,[er,eb]=near(H+Math.abs(a-b))
 if(d[6]==='u')floors.push([at(d[0]-er-14,d[1]+m,a),at(d[2]+30,d[1]+m,b),at(d[2]+30,d[3]-eb*.92,b),at(d[0]-er-14,d[3]-eb*.92,a)].flat())
 else floors.push([at(d[0]+m,d[1]-eb-14,a),at(d[2]-er*.9,d[1]-eb-14,a),at(d[2]-er*.9,d[3]+32,b),at(d[0]+m,d[3]+32,b)].flat())}
const hole=(u,v,y,a,b,h)=>{const [x,z]=at(u,v,y);holes.push([x,r0(z-h*.28),r0(Math.hypot(a*c,b*s)*1.15+5),r0(Math.hypot(a*s,b*c)*.676*1.15+4+h*.26)])}
const K=(f,k)=>(u,v,y,...a)=>f(u,v,y,k,...a)
const no=()=>({scale:{set(){}},position:{}}),al=(k,a,b)=>k==='u'?[a,b]:[b,a],R=Math.random
const api=new Proxy({rr:(a,b)=>(a+b)/2,R:()=>.5,P,lv:k=>P.rooms[k][4],T:new Proxy({},{get:()=>function(){}}),M:{},root:{add(){}},lamps:[],
 tomb:(u,v,y,k)=>hole(u,v,y,...al(k,26,13),14),table:(u,v,y,k)=>hole(u,v,y,...al(k,22,9),12),statue:(u,v,y)=>hole(u,v,y,13,13,46),lantern:(u,v,y)=>hole(u,v,y,8,8,26),stub:(u,v,y,h)=>hole(u,v,y,12,12,Math.min(h*.8,40)),vat:(u,v,y,r=34)=>hole(u,v,y,r*.74,r*.74,30),crag:(u,v,y,r)=>hole(u,v,y,r*1.1,r*.9,r*.5),
 shelf:(u,v,y,k,l=70)=>hole(u,v,y,...al(k,l*.43,8),26)},{get:(o,k)=>k in o?o[k]:no})
P.build(api);for(const h of P.holes||[])hole(...h)
fs.writeFileSync(process.argv[3]||id+'.shape.json',JSON.stringify({rooms,floors,holes}));console.log(rooms.length,floors.length,holes.length)
