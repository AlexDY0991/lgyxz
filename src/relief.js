/** The other townsfolk: bodies raised out of their own paintings. The picture
 * is laid on a net of small squares; how far each point stands out is what a
 * soap film over the same outline would do, so chests, arms and heads come out
 * round, and every strap and key stays where the painter put it. They are only
 * ever seen from the front (props.js keeps them so); there is no back.
 *
 * src/folk.json says, in points of the 384 x 576 picture, where each person
 * bends: head, waist, arms [shoulder, elbow, wrist], legs [hip, knee, ankle].
 *   split   x between the two halves of the coat and the legs
 *   rig     patches carried stiffly by one bone, dz further out or in
 *   loose   things that hang: on (bone), at (where they hang from), p (outline,
 *           or several), w [forward, sideways, speed] of their swing, bob
 *   glow    [x, y, radius, colour, halo size, halo colour]
 *   act     [bone, axis, how far, every so many seconds, for what part of them]
 * The left half of folkN.webp holds the loose things, the right half the rest. */
import * as T from 'three'
const W=384,H=576,S=4,nx=W/S+1,ny=H/S+1,N=nx*ny
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,k)=>a+(b-a)*k
const many=p=>Array.isArray(p[0][0])?p:[p]
const inside=(p,x,y)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if(b>y!==d>y&&x<(c-a)*(y-b)/(d-b)+a)r=!r}return r}
/** 1 inside the outline, with `soft` rounds of blur. */
function patch(p,soft=2){
 let f=new Float32Array(N)
 for(const q of many(p)){
  const xs=q.map(v=>v[0]/S),ys=q.map(v=>v[1]/S),r=Math.min(nx-1,Math.ceil(Math.max(...xs))),b=Math.min(ny-1,Math.ceil(Math.max(...ys)))
  for(let j=Math.max(0,Math.floor(Math.min(...ys)));j<=b;j++)for(let k=Math.max(0,Math.floor(Math.min(...xs)));k<=r;k++)if(inside(q,k*S,j*S))f[j*nx+k]=1
 }
 return blur(f,soft)
}
function blur(f,rounds){
 while(rounds-->0){
  const g=new Float32Array(N)
  for(let j=0,i=0;j<ny;j++)for(let k=0;k<nx;k++,i++){
   const l=k?i-1:i,r=k<nx-1?i+1:i,u=j?i-nx:i,d=j<ny-1?i+nx:i
   g[i]=(f[i]*4+(f[l]+f[r]+f[u]+f[d])*2)/12
  }
  f=g
 }
 return f
}
/** How far a film over `on` stands out: round for narrow things, `top` at most. */
function swell(on,top){
 const u=new Float32Array(N),z=new Float32Array(N)
 // Only the points it covers, one half of the chessboard and then the other.
 const cells=[[],[]]
 for(let j=1;j<ny-1;j++)for(let k=1,i=j*nx+1;k<nx-1;k++,i++)if(on[i])cells[(j+k)%2].push(i)
 for(let n=0;n<70;n++)for(const half of cells)for(const i of half)
  u[i]+=1.86*((u[i-1]+u[i+1]+u[i-nx]+u[i+nx]+S*S)/4-u[i])
 for(let i=0;i<N;i++)if(on[i]){const r=Math.sqrt(Math.max(0,2*u[i]));z[i]=top*Math.tanh(r/top*.8)}
 return z
}
const pixels=image=>{
 const c=document.createElement('canvas');c.width=nx*2;c.height=ny;const g=c.getContext('2d',{willReadFrequently:true})
 // Each point of the net looks at the paint round it.
 for(const s of [0,1])g.drawImage(image,s*W,0,W,H,s*nx+.5,.5,nx-1,ny-1)
 const d=g.getImageData(0,0,nx*2,ny).data,read=s=>{const a=new Float32Array(N);for(let j=0,i=0;j<ny;j++)for(let k=0;k<nx;k++,i++)a[i]=d[(j*nx*2+s*nx+k)*4+3]/255;return a}
 return [read(0),read(1)]
}
export function relief(o,{K,MID,GROUND}){
 const split=o.split,far=(q,z=0)=>[q[0],q[1],z],hipY=Math.min(o.waist+18,340)
 const bones={base:[0,MID,GROUND,0],hips:['base',split,hipY,0],chest:['hips',split,o.waist-6,0],neck:['chest',...far(o.neck,4)],
  skirtR:['hips',split-26,o.waist+20,0],skirtL:['hips',split+26,o.waist+20,0]}
 for(const s of ['R','L']){
  const a=o['arm'+s],l=o['leg'+s]
  bones['arm'+s]=['chest',...far(a?a.j[0]:[split+(s==='L'?40:-40),o.neck[1]+30])];bones['fore'+s]=['arm'+s,...far(a?a.j[1]:[split+(s==='L'?50:-50),o.waist],12)]
  bones['thigh'+s]=['hips',...far(l.j[0])];bones['calf'+s]=['thigh'+s,...far(l.j[1])];bones['foot'+s]=['calf'+s,...far(l.j[2])]
 }
 const loose=Object.entries(o.loose||{}).map(([name,q])=>({name:'x-'+name,...q}))
 for(const q of loose)bones[q.name]=[bones['x-'+q.on]?'x-'+q.on:q.on,q.at[0],q.at[1],24]
 const names=Object.keys(bones)
 return {
  bones,tilt:-.04,head:1.1,
  lamps:(o.glow||[]).filter(g=>g[4]).map(([x,y,,,size,color])=>{
   const hung=loose.find(q=>many(q.p).some(p=>inside(p,x,y)))
   return [hung?hung.name:o.armR&&inside(o.armR.p,x,y)?'foreR':'chest',x,y,30,size,color]}),
  shell(image){
   const [things,body]=pixels(image),on=body.map(a=>a>.4?1:0),pos=[],uv=[],si=[],sw=[],glow=[],ix=[]
   const z=swell(on,46),raise=(p,top,k=1)=>{const m=patch(p,0),f=swell(m.map((a,i)=>a&&on[i]?1:0),top);for(let i=0;i<N;i++)z[i]+=f[i]*k}
   const head=patch(o.head,3),arms=['R','L'].filter(s=>o['arm'+s]).map(s=>({s,m:patch(o['arm'+s].p,3),j:o['arm'+s].j})),legs=['R','L'].map(s=>({s,m:patch(o['leg'+s].p,2),j:o['leg'+s].j}))
   raise(o.head,20,.6);for(const a of arms)raise(o['arm'+a.s].p,24,.8)
   const rigs=(o.rig||[]).map(q=>({...q,m:patch(q.p,3)}));for(const q of rigs)for(let i=0;i<N;i++)z[i]+=q.dz*q.m[i]*(on[i]?1:0)
   const Z=blur(z,2)
   const pull=(i,x,y)=>{
    const out={},add=(n,w)=>{if(w>.004)out[n]=(out[n]||0)+w};let left=1
    for(const q of rigs){const w=q.m[i]*left;add(q.on,w);left-=w}
    {const w=head[i]*left;add('neck',w);left-=w}
    for(const {s,m,j} of arms){
     // Along the arm: which side of the elbow is nearer.
     const w=m[i]*left,near=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],k=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy));return Math.hypot(x-a[0]-dx*k,y-a[1]-dy*k)}
     const k=ease(.5+(near(j[0],j[1])-near(j[1],j[2]))/26);add('arm'+s,w*(1-k));add('fore'+s,w*k);left-=w
    }
    for(const {s,m,j} of legs){
     const w=m[i]*left,k=ease((y-j[1][1])/34+.5),f=ease((y-j[2][1])/18+.5);add('thigh'+s,w*(1-k));add('calf'+s,w*k*(1-f));add('foot'+s,w*k*f);left-=w
    }
    const low=ease((y-o.waist)/36+.5),cloth=ease((y-o.waist-18)/80),l=ease((x-split)/70+.5)
    add('chest',left*(1-low));add('hips',left*low*(1-cloth));add('skirtR',left*low*cloth*(1-l));add('skirtL',left*low*cloth*l)
    return out
   }
   // One sheet: every square with paint on it.
   const sheet=(paint,layer,depth,weight,keep)=>{
    const id=new Int32Array(N).fill(-1),at=i=>{
     if(id[i]>=0)return id[i]
     const k=i%nx,j=(i-k)/nx,x=k*S,y=j*S,w=Object.entries(weight(i,x,y)).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=w.reduce((a,b)=>a+b[1],0)||1
     pos.push((x-MID)*K,(GROUND-y)*K,depth(i)*K);uv.push((x+layer*W)/(W*2),1-y/H)
     for(let n=0;n<4;n++){si.push(w[n]?names.indexOf(w[n][0]):0);sw.push(w[n]?w[n][1]/sum:0)}
     const g=[0,0,0];for(const [gx,gy,r,c] of o.glow||[]){const q=Math.exp(-((x-gx)**2+(y-gy)**2)/(r*r));for(let n=0;n<3;n++)g[n]+=c[n]*q}glow.push(...g)
     return id[i]=pos.length/3-1
    }
    for(let j=0;j<ny-1;j++)for(let k=0;k<nx-1;k++){
     const i=j*nx+k;if(paint[i]+paint[i+1]+paint[i+nx]+paint[i+nx+1]<.06||keep&&!keep(i))continue
     const a=at(i),b=at(i+1),c=at(i+nx+1),d=at(i+nx);(j+k)%2?ix.push(a,d,c,a,c,b):ix.push(a,d,b,b,d,c)
    }
   }
   sheet(body,1,i=>Z[i],pull)
   for(const q of loose){
    const m=patch(q.p,1),own=new Float32Array(N);let deep=0
    for(let i=0;i<N;i++){own[i]=m[i]>.2&&things[i]>.35?1:0;if(own[i])deep=Math.max(deep,Z[i])}
    const f=blur(swell(own,16),1),w={[q.name]:1},z0=q.z??deep+4;for(let i=0;i<N;i++)f[i]+=z0
    sheet(things,0,i=>f[i],()=>w,i=>m[i]+m[i+1]+m[i+nx]+m[i+nx+1]>.5)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('glow',new T.Float32BufferAttribute(glow,3))
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));g.setIndex(ix);g.computeVertexNormals();return g
  },
  act({turn,bones,rest,t,go,s,breath,sway}){
   // Resting: shoulders rise with the breath, elbows ease a little.
   const add={},say=(n,axis,v)=>{(add[n]??={x:0,y:0,z:0})[axis]+=v}
   for(const [k,d] of [['R',1],['L',-1]]){say('arm'+k,'z',-d*.014*breath);say('arm'+k,'x',-d*.13*s*go);say('fore'+k,'z',d*.016*Math.sin(t*.9+d))}
   for(const [n,axis,far,every,part] of o.act||[]){
    // Now and then: up, held, and down again.
    const k=t%every/every/part;if(k<1)say(n,axis,far*ease(k*4)*ease((1-k)*3)*(1+.16*Math.sin(t*5)))
   }
   for(const [n,v] of Object.entries(add)){
    const own=n==='neck'||n==='chest'||n==='hips',r=bones[n].rotation
    own?r.set(r.x+v.x,r.y+v.y,r.z+v.z):turn(n,v.x,v.y,v.z)
   }
   for(const [k,d] of [['R',1],['L',-1]]){const r=bones['skirt'+k].rotation;r.z+=.008*Math.sin(t*.8+d);r.x*=.6}
   for(const q of loose){
    const [f,z,v]=q.w,p=q.at[0]*.05
    turn(q.name,f*(Math.sin(t*v+p)*.5+Math.abs(s)*go),0,z*(Math.sin(t*v*.93+p)*.45-sway*.3+s*go*.9))
    if(q.bob)bones[q.name].position.y=rest[q.name].y+q.bob*K*Math.sin(t*1.1)
   }
  }
 }
}
