/** Crowded numbers may be suppressed but must never overwrite protected bars. */
import assert from 'node:assert/strict'
import {FightLabels} from '../src/fight-labels.js'
for(const [w,h] of [[667,375],[852,393],[932,430],[1024,768]]){
 const labels=new FightLabels(w,h)
 labels.hold(w/2,h*.09,w*.47,h*.18)
 labels.hold(w/2,h*.38,154,112)
 const overlap=([l,t,r,b],[x,y,u,v])=>l<u&&r>x&&t<v&&b>y
 for(let n=0;n<60;n++){
  const at=labels.place(w/2,h*.36,64,22,n%2?1:-1,6)
  if(!at)continue
  const box=labels.boxes.at(-1)
  assert.ok(box[0]>=4&&box[2]<=w-4&&box[1]>=h*.14&&box[3]<=h*.88)
  for(const other of labels.boxes.slice(0,-1))assert.ok(!overlap(other,box))
 }
 assert.ok(labels.boxes.length>3&&labels.boxes.length<62)
 assert.equal(labels.place(0,0,w,34),undefined)
 console.log('PASS',w,h,labels.boxes.length-2,'placed')
}
