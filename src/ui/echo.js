/** The 共鸣 stepper on a dungeon's page, drawn the same on phone and desktop. */
import {dungeons} from '../core.js'
import {either} from '../tongue.js'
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
/** A row of names to choose from; more than `per` of them turn into pages,
 * which follow the chosen one until the arrows are used. */
export function picker(v,id,names,at,x,y,w,h,choose,enabled=true,per=5){
 const n=names.length,gap=8
 if(n>per)per=either(per,4)
 if(n<=per){const each=(w+gap)/n;names.forEach((name,i)=>v.button(id+i,name,x+i*each,y,each-gap,h,()=>choose(i),false,i===at,enabled));return}
 const size=per-1,last=Math.ceil(n/size)-1,mem=(v.leaf??={}),key=id+at
 if(mem[id]?.key!==key)mem[id]={key,page:Math.floor(Math.max(0,at)/size)}
 const m=mem[id],from=Math.min(m.page*size,Math.max(0,n-size)),side=Math.min(54,h),X=x+side+gap,each=(w-2*side-gap)/size
 v.button(id+'Prev','‹',x,y,side,h,()=>{m.page--},false,false,m.page>0)
 v.button(id+'Next','›',x+w-side,y,side,h,()=>{m.page++},false,false,m.page<last)
 for(let i=from;i<Math.min(n,from+size);i++)v.button(id+i,names[i],X+(i-from)*each,y,each-gap,h,()=>choose(i),false,i===at,enabled)
}
