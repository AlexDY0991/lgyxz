/**
 * Compact navigation field, built from hand-traced boundaries. All coordinates
 * use the same projected floor as the renderer. Heights are divided by S when
 * measuring distance. A* is only needed for long routes behind obstacles.
 */
import { S, clamp, dst, sizeOf } from './core.js'
const N=3
const turns=[Math.PI/6,Math.PI/4,Math.PI/3,Math.PI*7/18]
const costs=[1,1,1/S,1/S,...Array(4).fill(Math.hypot(1,1/S))]

export function polygon(x,y,pts){
 let inside=false
 for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
  const x1=pts[i],y1=pts[i+1],x2=pts[j],y2=pts[j+1]
  if((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)inside=!inside
 }
 return inside
}

export class Grid {
 constructor(zone){
  // Each map has its own size (zone.w × zone.h, 900 × 600 unless it says).
  const [MW,MH]=sizeOf(zone),W=this.W=Math.ceil(MW/N),H=this.H=Math.ceil(MH/N),LEN=this.LEN=W*H
  this.MW=MW;this.MH=MH
  this.dirs=[1,-1,W,-W,W+1,W-1,-W+1,-W-1]
  const key=(x,y)=>this.key(x,y)
  const cells=this.cells=new Uint8Array(LEN)
  this.limit=zone.id
  const paint=(x0,y0,x1,y1,fn,value=1)=>{
   const endX=Math.min(W-2,Math.ceil(x1/N)),endY=Math.min(H-2,Math.ceil(y1/N))
   for(let iy=Math.max(1,Math.floor(y0/N));iy<=endY;iy++){
    for(let ix=Math.max(1,Math.floor(x0/N));ix<=endX;ix++){
     if(fn((ix+.5)*N,(iy+.5)*N))cells[iy*W+ix]=value
    }
   }
  }
  const fill=(pts,val)=>{
   let xx=pts.filter((_,i)=>i%2===0),yy=pts.filter((_,i)=>i%2===1)
   paint(Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy),(x,y)=>polygon(x,y,pts),val)
  }
  for(const pts of zone.floors||[])fill(pts,1)
  for(const [x,y,rx,ry] of zone.rooms||[])paint(x-rx,y-ry,x+rx,y+ry,(a,b)=>((x-a)/rx)**2+((y-b)/ry)**2<1)
  for(const [r,x0,y0,...coords] of zone.ways||[]){
   let a=x0,b=y0
   for(let i=0;i<coords.length;i+=2){
    let c=coords[i],d=coords[i+1],u=c-a,v=d-b,h=u*u+v*v||1
    paint(Math.min(a,c)-r,Math.min(b,d)-r,Math.max(a,c)+r,Math.max(b,d)+r,(x,y)=>{
     const t=clamp(((x-a)*u+(y-b)*v)/h,0,1)
     return (x-a-t*u)**2+(y-b-t*v)**2<r*r
    })
    a=c;b=d
   }
  }
  for(const pts of zone.block||[])fill(pts,0)
  for(const [x,y,rx,ry=rx*S] of zone.holes||[]){
   paint(x-rx,y-ry,x+rx,y+ry,(a,b)=>((x-a)/rx)**2+((y-b)/ry)**2<1,0)
  }
  // Walkways span otherwise solid rock. Inset the walkable deck to the
  // inside of the rails, using the same projected coordinates as Fixtures.
  for(const [x,y,u,v,width] of zone.walkways||[]){
   const dx=u-x,dy=(v-y)/S,k=width*.4/Math.hypot(dx,dy)
   const a=-dy*k,b=dx*k*S
   fill([x+a,y+b,u+a,v+b,u-a,v-b,x-a,y-b],1)
  }
  // Discard thin islands and exterior fragments disconnected from spawn.
  const first=key(...zone.spawn)
  if(!cells[first])throw new Error('入口不在步道上 '+zone.id)
  let queue=[first];cells[first]=2
  for(let p=0;p<queue.length;p++){
   const i=queue[p]
   for(let j of [i-1,i+1,i-W,i+W])if(cells[j]===1){cells[j]=2;queue.push(j)}
  }
  this.count=queue.length
  for(let i=0;i<LEN;i++)cells[i]=cells[i]===2?1:0
  if(LEN>60000)this.coarse=coarseOf(cells,W,H)
 }
 key(x,y){return Math.floor(y/N)*this.W+Math.floor(x/N)}
 center(j){return {x:(j%this.W+.5)*N,y:((j/this.W|0)+.5)*N}}
 open(x,y){return x>=0&&y>=0&&x<this.MW&&y<this.MH&&!!this.cells[this.key(x,y)]}
 /** Find closest walkable point even if a click lands just outside the bridge. */
 nearest(x,y){
  if(this.open(x,y))return {x,y}
  const W=this.W,H=this.H
  let ix=clamp(Math.floor(x/N),1,W-2),iy=clamp(Math.floor(y/N),1,H-2)
  let best=-1,d=Infinity
  const see=(p,q)=>{
   if(p<0||p>=W||q<0||q>=H||!this.cells[p+q*W])return
   const r=((p+.5)*N-x)**2+((q+.5)*N-y)**2
   if(r<d){d=r;best=p+q*W}
  }
  for(let r=0;r<Math.max(W,H);r++){
   for(let n=-r;n<=r;n++){see(ix+n,iy-r);see(ix+n,iy+r)}
   for(let n=-r+1;n<r;n++){see(ix-r,iy+n);see(ix+r,iy+n)}
   if(best>=0&&d<=(r*N)**2)break
  }
  return this.center(best)
 }
 clear(a,b){return this.segment(a.x,a.y,b.x,b.y)}
 /** Visit every cell crossed, even if the line only clips a corner between
  * samples. At an exact corner require both side cells, just like A*. */
 segment(x,y,u,v){
  if(!this.open(x,y)||!this.open(u,v))return false
  let i=Math.floor(x/N),j=Math.floor(y/N)
  const endX=Math.floor(u/N),endY=Math.floor(v/N)
  const sx=u>x?1:-1,sy=v>y?1:-1,dx=Math.abs(u-x),dy=Math.abs(v-y)
  // Compare distances to the next grid lines as fractions of the segment.
  // Cross-multiplication avoids division by zero on axis-aligned moves.
  while(i!==endX||j!==endY){
   const tx=i===endX?Infinity:Math.abs((sx>0?i+1:i)*N-x)*dy
   const ty=j===endY?Infinity:Math.abs((sy>0?j+1:j)*N-y)*dx
   if(tx===ty&&(!this.cells[j*this.W+i+sx]||!this.cells[(j+sy)*this.W+i]))return false
   if(tx<=ty)i+=sx
   if(ty<=tx)j+=sy
   if(!this.cells[j*this.W+i])return false
  }
  return true
 }
 /** Move in small increments, sliding along exposed edges. Returns actual distance. */
 move(pos,dx,dy,slide=true){
  const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/(N*.65))
  if(!n||!Number.isFinite(n))return 0
  const x=pos.x,y=pos.y
  dx/=n;dy/=n
  for(let i=0;i<n;i++){
   const x2=pos.x+dx,y2=pos.y+dy
   if(this.segment(pos.x,pos.y,x2,y2)){pos.x=x2;pos.y=y2}
   else if(slide&&Math.abs(dx)>1e-6&&this.open(x2,pos.y))pos.x=x2
   else if(slide&&Math.abs(dy)>1e-6&&this.open(pos.x,y2))pos.y=y2
   else if(!slide||!this.glance(pos,dx,dy))break
  }
  return Math.hypot(pos.x-x,(pos.y-y)/S)
 }
 /** Against a slanted edge, carry on along it (turned up to 70 degrees,
  * shortened by how far it turns) instead of stopping dead. */
 glance(pos,dx,dy){
  const gy=dy/S
  for(const t of turns){
   const c=Math.cos(t),s=Math.sin(t),ways=[]
   for(const side of [1,-1]){
    const ux=(dx*c-gy*s*side)*c,uy=(dx*s*side+gy*c)*c*S
    // Prefer the side that stays open further on, so a corner is not a dither.
    if(this.segment(pos.x,pos.y,pos.x+ux,pos.y+uy))ways.push([ux,uy,this.open(pos.x+ux*6,pos.y+uy*6)?2:1])
   }
   if(!ways.length)continue
   const [ux,uy]=ways.sort((a,b)=>b[2]-a[2])[0]
   pos.x+=ux;pos.y+=uy;return true
  }
  // Flush against a jagged edge: step sideways if the way on opens up within
  // a few cells to that side (a flat wall dead ahead still stops you).
  const L=Math.hypot(dx,gy)||1,lx=-gy/L,ly=dx/L,fx=dx/L*1.5,fy=gy/L*1.5
  for(const k of [1.5,3,4.5])for(const side of [1,-1]){
   const sx=lx*side,sy=ly*side
   if(!this.open(pos.x+sx*k+fx,pos.y+(sy*k+fy)*S))continue
   const ux=sx*L*.5,uy=sy*L*.5*S
   if(this.segment(pos.x,pos.y,pos.x+ux,pos.y+uy)){pos.x+=ux;pos.y+=uy;return true}
  }
  return false
 }
 /** A* route. budget caps the cells searched, so a far, walled-off goal on
  * a large map cannot stall the server; past it the route is empty. On a
  * large map a long route is first found on the coarse grid, then refined
  * inside that lane only. */
 path(a,b,budget=this.LEN){
  const start=this.nearest(a.x,a.y),goal=this.nearest(b.x,b.y)
  if(this.clear(start,goal))return [goal]
  const source=this.key(start.x,start.y),dest=this.key(goal.x,goal.y)
  const fine=this.fine??=buffers(this.LEN)
  // On a large map the estimate is weighted: routes may run a little long
  // (they are straightened afterwards) but search a small part of the map.
  const greed=this.LEN>60000?1.6:1
  let found=false
  if(this.coarse&&dst(start,goal)>LANE_FROM){
   const lane=this.lane(source,dest)
   if(lane)found=search(this.cells,this.W,this.dirs,fine,source,dest,budget,greed,lane)
  }
  if(!found&&!search(this.cells,this.W,this.dirs,fine,source,dest,budget,greed,null))return []
  const prev=fine.prev
  let rev=[goal]
  for(let i=dest;i!==source;i=prev[i])rev.push(this.center(i))
  rev.push(this.center(source))
  let out=[],o=start
  for(let i=rev.length-1;i>=0;){
   let j=0
   while(j<i&&!this.clear(o,rev[j]))j++
   out.push(rev[j]);o=rev[j];i=j-1
  }
  return out
 }
 /** Coarse cells along a coarse route from cell to cell, and their
  * neighbours, as a test on fine cells; null if there is no coarse route. */
 lane(source,dest){
  const c=this.coarse,W=this.W
  const up=j=>((j/W|0)/C|0)*c.W+((j%W)/C|0)
  const buf=c.buf??=buffers(c.LEN)
  if(!search(c.cells,c.W,c.dirs,buf,up(source),up(dest),c.LEN,1,null))return null
  const mark=c.mark??=new Uint32Array(c.LEN),stamp=c.stamp=(c.stamp||0)+1
  for(let i=up(dest);;i=buf.prev[i]){
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const k=i+dy*c.W+dx
    if(k>=0&&k<c.LEN)mark[k]=stamp
   }
   if(i===up(source))break
  }
  return j=>mark[up(j)]===stamp
 }
}
/** A large map also keeps a coarse grid: a coarse cell is open if at least
 * half its C × C fine cells are, so a thin wall stays a wall. Only used to
 * pick the lane a long route searches; if the lane holds no route (a narrow
 * pass the coarse grid missed) the whole map is searched as before. */
const C=8,LANE_FROM=150
function coarseOf(cells,W,H){
 const cw=Math.ceil(W/C),ch=Math.ceil(H/C),count=new Uint8Array(cw*ch),out=new Uint8Array(cw*ch)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(cells[y*W+x])count[(y/C|0)*cw+(x/C|0)]++
 for(let i=0;i<out.length;i++)out[i]=count[i]>=C*C/2?1:0
 return {cells:out,W:cw,H:ch,LEN:cw*ch,dirs:[1,-1,cw,-cw,cw+1,cw-1,-cw+1,-cw-1]}
}
const buffers=n=>({scores:new Float32Array(n),prev:new Int32Array(n),seen:new Uint32Array(n),done:new Uint32Array(n),run:0})
/** A* over one grid. Stamps instead of clearing every cell per search: a
 * cell's score counts only if seen this run, closed only if done this run.
 * allow, if given, limits the cells it may enter. Fills buf.prev. */
function search(cells,W,dirs,buf,source,dest,budget,greed,allow){
 const {scores,prev,seen,done}=buf,run=++buf.run
 const score=n=>seen[n]===run?scores[n]:Infinity
 seen[source]=run;scores[source]=0
 const heap=[]
 const push=(n,f)=>{
  let i=heap.length
  while(i>0){
   const parent=(i-1)>>1
   if(heap[parent][1]<=f)break
   heap[i]=heap[parent];i=parent
  }
  heap[i]=[n,f]
 }
 const pop=()=>{
  const top=heap[0][0],last=heap.pop()
  if(heap.length){
   let i=0
   while(true){
    let child=2*i+1
    if(child>=heap.length)break
    if(child+1<heap.length&&heap[child+1][1]<heap[child][1])child++
    if(heap[child][1]>=last[1])break
    heap[i]=heap[child];i=child
   }
   heap[i]=last
  }
  return top
 }
 push(source,0)
 const tx=dest%W,ty=dest/W|0
 let searched=0
 while(heap.length){
  let n=pop()
  if(done[n]===run)continue
  if(n===dest){buf.searched=searched;return true}
  if(++searched>budget){buf.searched=searched;return false}
  done[n]=run
  for(let j=0;j<8;j++){
   const next=n+dirs[j]
   if(!cells[next]||done[next]===run||allow&&!allow(next))continue
   if(j>=4&&(!cells[n+dirs[j%2]]||!cells[n+dirs[j<6?2:3]]))continue
   const cost=scores[n]+costs[j]
   if(cost>=score(next)-.00001)continue
   prev[next]=n;scores[next]=cost;seen[next]=run
   const x=Math.abs(tx-next%W),y=Math.abs(ty-(next/W|0))
   const small=Math.min(x,y)
   push(next,cost+((x-small)+(y-small)/S+small*costs[4])*greed)
  }
 }
 buf.searched=searched
 return false
}
export function follow(grid,unit,path,d){
 let travelled=0
 while(path?.length&&d>0){
  const p=path[0],dist=dst(unit,p)
  if(dist<.05){path.shift();continue}
  const t=Math.min(1,d/dist)
  unit.a=Math.atan2(p.x-unit.x,(p.y-unit.y)/S)
  const result=grid.move(unit,t*(p.x-unit.x),t*(p.y-unit.y))
  travelled+=result
  if(t<1)break
  d-=dist
  if(dst(unit,p)<.8)path.shift()
  else break
 }
 return travelled
}
