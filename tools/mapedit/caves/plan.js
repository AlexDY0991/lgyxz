/** The ground of a natural cave, for the block model and for the footing alike.
 * blobs: {K:[u,v,a,b,level,rough=.09]}  chambers, a wavering oval each
 * paths: [[halfwidth,[u,v,level],[u,v,level],…],…]  passages cut in the rock
 * pits:  [[u,v,a,b,level],…]  where the ground falls away; water may stand there
 * North is up on the picture. Rock never stands so high that it hides a floor
 * behind it, so what is planned can be walked on. */
const h1=n=>{const a=Math.sin(n*127.1+31.7)*43758.5453;return a-Math.floor(a)}
const wave=(id,t)=>{let s=0;for(let k=2;k<8;k++)s+=Math.sin(k*t+h1(id*17+k)*6.283)*(.5+.5*h1(id*5+k))/k;return s}
export const seedOf=k=>typeof k==='string'?k.charCodeAt(0)+(k.charCodeAt(1)||0)*3:k
export const reach=(k,b,t)=>1+(b[5]??.09)*wave(seedOf(k),t)*1.6
export const rimAt=(P,k,deg,f=1)=>{const b=P.blobs[k],t=deg*Math.PI/180,r=reach(k,b,t)*f;return [b[0]+Math.cos(t)*b[2]*r,b[1]+Math.sin(t)*b[3]*r]}
function blobD(k,b,u,v){const x=(u-b[0])/b[2],y=(v-b[1])/b[3],r=Math.hypot(x,y),R=reach(k,b,Math.atan2(y,x));return (r-R)*Math.min(b[2],b[3])}
function pathD(p,u,v){let best=1e9,lv=0
 for(let i=1;i<p.length-1;i++){const [a,b,l]=p[i],[c,d,m]=p[i+1],x=c-a,y=d-b,t=Math.max(0,Math.min(1,((u-a)*x+(v-b)*y)/(x*x+y*y||1))),q=Math.hypot(u-a-t*x,v-b-t*y)-p[0];if(q<best){best=q;lv=l+(m-l)*t}}
 return [best,lv]}
/** [distance to the nearest floor, negative on it; its height] */
export function ground(P,u,v){let d=1e9,s=0,w=0
 for(const k in P.blobs){const b=P.blobs[k];if(Math.abs(u-b[0])>b[2]*1.4+260||Math.abs(v-b[1])>b[3]*1.4+260)continue;const q=blobD(k,b,u,v),z=1/(1+Math.exp(Math.max(-30,Math.min(30,q/9))))+1e-9;d=Math.min(d,q);s+=z*b[4];w+=z}
 for(const p of P.paths||[]){const [q,l]=pathD(p,u,v),z=1/(1+Math.exp(Math.max(-30,Math.min(30,q/9))))+1e-9;d=Math.min(d,q+4*Math.sin(u*.05+v*.043));s+=z*l*1.4;w+=z*1.4}
 return [d,s/w]}
export const pitAt=(P,u,v)=>{let d=1e9,l=0;(P.pits||[]).forEach((b,i)=>{const q=blobD(50+i,b,u,v);if(q<d){d=q;l=b[4]}})
 // A bridge always has the drop under it.
 for(const [a,b,c,e,w,y] of P.spans||[]){const q=pathD([w+46,[a,b,0],[c,e,0]],u,v)[0]+9*Math.sin(u*.03+v*.05);if(q<d){d=q;l=Math.min(l||0,y-150)}}
 return [d,l]}
export const spanAt=(P,u,v)=>{for(const [a,b,c,e,w,y,z=y] of P.spans||[]){const x=c-a,k=e-b,t=((u-a)*x+(v-b)*k)/(x*x+k*k);if(t>-.04&&t<1.04&&Math.hypot(u-a-t*x,v-b-t*k)<w+4)return y+(z-y)*t}}
