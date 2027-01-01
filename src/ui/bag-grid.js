/** Layout only. Inventory ownership, capacity and material counts belong to the room. */
export const COLS=10, ROWS=6
const sizes=[[2,3],[2,2],[2,3],[1,2],[2,2],[1,1],[1,1]]
export const footprint=t=>t.kind==='战盾'?[2,2]:t.kind==='法杖'?[1,3]:sizes[t.slot]
export function entries(p,keys){
 const list=keys.filter(k=>p[k]>0).map(key=>({key,w:1,h:1}))
 for(const t of p.bag){
  if(t.page!==0||p.equip.includes(t.uid))continue
  const [w,h]=footprint(t)
  list.push({key:t.uid,w,h})
 }
 return list
}
export function fits(list,item,x,y,page){
 if(x<0||y<0||x+item.w>COLS||y+item.h>ROWS||page<0)return false
 return !list.some(b=>b.page===page&&item.key!==b.key&&x<b.x+b.w&&x+item.w>b.x&&y<b.y+b.h&&y+item.h>b.y)
}
/** Keep stable positions between pickups. New pages, never discarded items, on overflow. */
export function pack(items,previous=[]){
 const placed=[],rest=[]
 for(const a of items){
  const b=previous.find(t=>t.key===a.key)
  if(b&&fits(placed,a,b.x,b.y,b.page))placed.push({...a,x:b.x,y:b.y,page:b.page})
  else rest.push(a)
 }
 for(const a of rest){
  outer:for(let page=0;;page++)for(let y=0;y<=ROWS-a.h;y++)for(let x=0;x<=COLS-a.w;x++){
   if(!fits(placed,a,x,y,page))continue
   placed.push({...a,x,y,page})
   break outer
  }
 }
 const pages=[...new Set(placed.map(t=>t.page))].sort((a,b)=>a-b)
 for(const t of placed)t.page=pages.indexOf(t.page)
 return placed
}
