/** node tools/hero-lean.mjs in.glb out.mesh 13000 — welds a dense body by place and thins it, keeping the detail for the face and the hands. Needs: npm i --no-save meshoptimizer */
import {MeshoptSimplifier as M} from 'meshoptimizer'
import fs from 'node:fs'
const [src,out,total='13000']=process.argv.slice(2);await M.ready
const raw=fs.readFileSync(src),n=raw.readUInt32LE(12),d=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(28+n),p=d.meshes[0].primitives[0]
const read=(i,w,T)=>{const a=d.accessors[i],v=d.bufferViews[a.bufferView],o=(v.byteOffset||0)+(a.byteOffset||0),s=v.byteStride||w*T.BYTES_PER_ELEMENT;if(s!==w*T.BYTES_PER_ELEMENT)throw Error('stride');return new T(new Uint8Array(bin.subarray(o,o+a.count*s)).buffer)}
const P=read(p.attributes.POSITION,3,Float32Array),I=d.accessors[p.indices].componentType===5125?read(p.indices,1,Uint32Array):Uint32Array.from(read(p.indices,1,Uint16Array))
// Weld by place: the paint is baked again afterwards, so its seams do not matter.
const seen=new Map(),to=new Uint32Array(P.length/3),W=[]
for(let i=0;i<to.length;i++){const k=Math.round(P[i*3]*2e4)+','+Math.round(P[i*3+1]*2e4)+','+Math.round(P[i*3+2]*2e4);let j=seen.get(k);if(j===undefined){j=W.length/3;seen.set(k,j);W.push(P[i*3],P[i*3+1],P[i*3+2])}to[i]=j}
const V=new Float32Array(W),nv=V.length/3;let ix=[];for(let i=0;i<I.length;i+=3){const a=to[I[i]],b=to[I[i+1]],c=to[I[i+2]];if(a!==b&&b!==c&&a!==c)ix.push(a,b,c)}
ix=new Uint32Array(ix)
// Vertex normals, so that a crease costs something to lose.
const N=new Float32Array(nv*3);for(let i=0;i<ix.length;i+=3){const [a,b,c]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],u=[0,1,2].map(k=>V[b+k]-V[a+k]),v=[0,1,2].map(k=>V[c+k]-V[a+k]),m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const q of [a,b,c])for(let k=0;k<3;k++)N[q+k]+=m[k]}
for(let i=0;i<nv;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;for(let k=0;k<3;k++)N[i*3+k]/=l}
let H=0;for(let i=1;i<V.length;i+=3)H=Math.max(H,V[i])
let far=0;for(let i=0;i<nv;i++)far=Math.max(far,Math.abs(V[i*3]))
// A creature without a face and hands where people have them: WHOLE=1.
const zone=i=>{if(process.env.WHOLE)return 0;const x=V[i*3],y=V[i*3+1]/H,z=V[i*3+2]
 if(y>.835&&y<.985&&z>-.01&&Math.abs(x)<.085*H)return 1 // face and the hair round it
 if(Math.abs(x)>far-.085*H&&y>.38&&y<.62)return 2 // hands
 return 0}
const Z=Uint8Array.from({length:nv},(_,i)=>zone(i)),count=t=>{let c=0;for(let i=0;i<ix.length;i+=3)if(Z[ix[i]]===t&&Z[ix[i+1]]===t&&Z[ix[i+2]]===t)c++;return c}
const thin=(free,goal,w)=>{const lock=Uint8Array.from(Z,z=>z===free?0:1);const have=count(free);if(have<=goal)return;const [r,e]=M.simplifyWithAttributes(ix,V,3,N,3,[w,w,w],lock,Math.max(3,(ix.length/3-have+goal)*3),1,['Prune']);ix=r;console.log('zone',free,have,'->',count(free),'err',e.toFixed(4))}
const all=+total,face=process.env.WHOLE?0:+(process.env.FACE||2600),hand=process.env.WHOLE?0:+(process.env.HAND||1300)
thin(1,face,.25);thin(2,hand,.15);thin(0,all-face-hand,.12)
console.log('in',I.length/3,'welded',nv,'out',ix.length/3)
const used=new Map(),vo=[],no=[],io=new Uint32Array(ix.length);ix.forEach((v,i)=>{let j=used.get(v);if(j===undefined){j=vo.length/3;used.set(v,j);vo.push(V[v*3],V[v*3+1],V[v*3+2]);no.push(N[v*3],N[v*3+1],N[v*3+2])}io[i]=j})
fs.writeFileSync(out,JSON.stringify({v:vo,n:no,i:[...io]}))
