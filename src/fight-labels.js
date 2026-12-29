/** Small screen collision map. Body, cast and health bars get first choice,
 * then names, local numbers and words. Never move a warning or a health bar. */
export class FightLabels{
 constructor(w,h){
  this.w=w;this.h=h;this.boxes=[]
 }
 hold(x,y,w,h){this.boxes.push([x-w/2,y-h/2,x+w/2,y+h/2])}
 place(x,y,w,h,side=1,limit=3){
  const lo=4+w/2,hi=this.w-lo
  if(hi<=lo)return
  for(let i=0;i<limit;i++){
   const row=y-(i%2?1:-1)*Math.ceil(i/2)*(h+2)
   if(row-h/2<this.h*.14||row+h/2>this.h*.88)continue
   for(const j of [0,1,-1,2,-2]){
    const cx=Math.min(hi,Math.max(lo,x+j*side*(w*.65+17)))
    const left=cx-w/2,right=cx+w/2,top=row-h/2,bottom=row+h/2
    if(!this.boxes.some(b=>left<b[2]&&right>b[0]&&top<b[3]&&bottom>b[1])){
     this.hold(cx,row,w,h)
     return [cx,row]
    }
   }
  }
 }
}
