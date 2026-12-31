/** The 共鸣 stepper on a dungeon's page, drawn the same on phone and desktop. */
import {serif} from './base.js'
import {dungeons} from '../core.js'
import {level} from '../loot.js'
import {WEEKLY,decreeFor,decreeNow} from '../decree.js'
import {echoTop,echoStep,echoText,echoGain} from '../echo.js'
/** Step picked for dungeon i; a call that is out decides for everybody. */
export function echoOf(v,p,i,group=null){
 const id=dungeons[i].id
 const at=v.echoAt?.[id]
 return group?group.echo||0:at===WEEKLY&&decreeFor(id,level(p),Date.now())?WEEKLY:echoStep(p,i,id,level(p),at)
}
export function echoPick(v,p,i,group,x,y,w,h,size,color){
 const id=dungeons[i].id,top=echoTop(p,i,id,level(p)),n=echoOf(v,p,i,group),low=decreeFor(id,level(p),Date.now())?WEEKLY:0
 if(!top&&!n&&!low)return
 const set=k=>{(v.echoAt??={})[id]=k}
 v.button('echoLess','−',x,y,h,h,()=>set(n-1),false,false,!group&&n>low)
 v.button('echoMore','+',x+w-h,y,h,h,()=>set(n+1),false,false,!group&&n<top)
 v.text(n===WEEKLY?'本周钟令':n?'共鸣 '+n:top?'共鸣 关':'平常',x+w/2,y+h/2+size*.36,size,color,'center',serif,500,0,w-2*h-10)
}
export const echoLines=n=>n===WEEKLY?[lawLine(),'每周第一次通过有奖励']:n?[echoText(n),echoGain(n)]:null
/** This week's rule in one line. */
const lawLine=()=>{const {law}=decreeNow(Date.now());return '钟令「'+law.name+'」 · '+law.text}
/** A row of names to choose from; more than `per` of them turn into pages,
 * which follow the chosen one until the arrows are used. */
export function picker(v,id,names,at,x,y,w,h,choose,enabled=true,per=5){
 const n=names.length,gap=8
 // Names of five letters need the room of four.
 if(n>per)per=4
 if(n<=per){const each=(w+gap)/n;names.forEach((name,i)=>v.button(id+i,name,x+i*each,y,each-gap,h,()=>choose(i),false,i===at,enabled));return}
 const size=per-1,last=Math.ceil(n/size)-1,mem=(v.leaf??={}),key=id+at
 if(mem[id]?.key!==key)mem[id]={key,page:Math.floor(Math.max(0,at)/size)}
 const m=mem[id],from=Math.min(m.page*size,Math.max(0,n-size)),side=Math.min(56,h),X=x+side+gap,each=(w-2*side-gap)/size
 v.button(id+'Prev','‹',x,y,side,h,()=>{m.page--},false,false,m.page>0)
 v.button(id+'Next','›',x+w-side,y,side,h,()=>{m.page++},false,false,m.page<last)
 for(let i=from;i<Math.min(n,from+size);i++)v.button(id+i,names[i],X+(i-from)*each,y,each-gap,h,()=>choose(i),false,i===at,enabled)
}
