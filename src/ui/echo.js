/** The 共鸣 stepper on a dungeon's page, drawn the same on phone and desktop. */
import {dungeons} from '../core.js'
import {level} from '../loot.js'
import {echoTop,echoStep,echoText,echoGain} from '../echo.js'
/** Step picked for dungeon i; a call that is out decides for everybody. */
export function echoOf(v,p,i,group=null){
 const id=dungeons[i].id
 return group?group.echo||0:echoStep(p,i,id,level(p),v.echoAt?.[id])
}
export function echoPick(v,p,i,group,x,y,w,h,size,color){
 const id=dungeons[i].id,top=echoTop(p,i,id,level(p)),n=echoOf(v,p,i,group)
 if(!top&&!n)return
 const set=k=>{(v.echoAt??={})[id]=k}
 v.button('echoLess','−',x,y,h,h,()=>set(n-1),false,false,!group&&n>0)
 v.button('echoMore','+',x+w-h,y,h,h,()=>set(n+1),false,false,!group&&n<top)
 v.text(n?'共鸣 '+n:'共鸣 关',x+w/2,y+h/2+size*.36,size,color,'center')
}
export const echoLines=n=>n?[echoText(n),echoGain(n)]:null
