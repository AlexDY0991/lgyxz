import {cap,legal,createProfile,slotNames,migrateXp,MAX_UP,MAX_LEVEL,tallies} from './loot.js'
import {heroes,items,learned,skills,clamp} from './core.js'
import {layers} from './world.js'
const root='longge.chimes.v3.'
export const defaults=()=>({quality:'high',motion:true,map:true,hints:true,numbers:true,ring:false,zoom:352,control:'wasd',sound:false})
const valid=(x,min=0,max=1e9)=>Number.isSafeInteger(x)&&x>=min&&x<=max
const all=(list,len,ok)=>Array.isArray(list)&&list.length===len&&list.every(ok)
const copyArray=(a,n,check)=>{if(!Array.isArray(a)||a.length>n||!a.every(check))throw Error('存档格式损坏');return a}
const small=x=>typeof x==='string'&&x.length<150
const vector=(a,n,max)=>all(a,n,x=>valid(x,0,max))
export function readProfile(data){
 const check=b=>{if(!b)throw Error('无法读取这份存档，请选择游戏导出的原始 JSON 文件。')}
 check(data?.version===3&&typeof data.trial==='boolean'&&valid(data.hero,1,7))
 const p=createProfile(data.hero,data.trial)
 for(let k of ['v','xp','gold','dust','hero','trial','quest','duration','serial','dye','lastWhale']){
  if(k!=='trial')check(valid(data[k],0,Number.MAX_SAFE_INTEGER))
  p[k]=data[k]
 }
 // Saves from before the hunting curve keep their level.
 if(data.curve!==2)p.xp=p.trial?cap:migrateXp(p.xp)
 check(p.xp<=cap&&p.quest<=127&&p.dye<=3)
 p.learn=copyArray(data.learn,8,v=>learned.some(s=>s.id===v))
 p.dyes=copyArray(data.dyes,4,v=>valid(v,0,3))
 for(let k of ['tasks','chests','seen'])p[k]=copyArray(data[k],1024,v=>small(v)||valid(v))
 for(let [key,n,m] of [['fix',4,4],['wins',4,1e7],['pity',2,7],['relicPity',2,11],['up',6,MAX_UP]]){
  check(vector(data[key],n,m));p[key]=data[key]
 }
 check(all(data.wish,2,(k,i)=>items.slice(i*6,i*6+6).some(s=>s.id===k)))
 p.wish=data.wish
 for(const k of tallies)if(valid(data.counts?.[k]))p.counts[k]=data.counts[k]
 let uids=new Set()
 p.bag=copyArray(data.bag,50000,t=>{
  if(!t||t.lv!==undefined&&!valid(t.lv,1,MAX_LEVEL)||!valid(t.uid,1,p.serial)||uids.has(t.uid)||!valid(t.slot,0,6)||!valid(t.rank,0,4)||!valid(t.page,0,2))return false
  if([2,3].includes(t.rank)?!valid(t.aff,0,3):t.aff!==-1)return false
  if(t.rank>=3){let it=items.find(s=>s.id===t.key);if(!it||it.slot!==slotNames[t.slot]||(t.rank===4)!==(t.slot===6))return false}
  else if(t.key!==null||t.slot===6)return false
  if(typeof t.lock!=='boolean')return false
  uids.add(t.uid);return true
 })
 const gear=a=>all(a,7,(v,i)=>v===0||p.bag.some(t=>t.uid===v&&t.slot===i))
 check(gear(data.equip))
 p.equip=data.equip
 check(all(data.books,7,(a,i)=>legal(p,i+1,a)))
 p.books=data.books
 check(all(data.sets,7,(a,i)=>all(a,2,t=>t===null||t&&gear(t.equip)&&legal(p,i+1,t.ids))))
 p.sets=data.sets
 p.journal=copyArray(data.journal,48,m=>m&&small(m.title)&&small(m.line)&&/^(sk|g|fr|pa)\d{1,2}$/.test(m.icon))
 for(let id of ['M1','M2','S1','S2'])if(valid(data.best?.[id]))p.best[id]=data.best[id]
 const pos=data.pos
 if([1,2,5,8,16,17,18,19,...layers].includes(pos?.zone)&&Number.isFinite(pos.x)&&Number.isFinite(pos.y))p.pos={zone:pos.zone,x:clamp(pos.x,0,900),y:clamp(pos.y,0,600)}
 return p
}
export class Vault{
 constructor(){
  this.failed=false;this.unreadable=[]
  const s=this.get('config')||{}
  this.settings=defaults()
  for(const [k,v] of Object.entries(this.settings))if(typeof s[k]===typeof v&&typeof v==='boolean'&&k!=='sound')this.settings[k]=s[k]
  if(['normal','high','low'].includes(s.quality))this.settings.quality=s.quality
  if(s.control==='mouse')this.settings.control='mouse'
  if(Number.isFinite(s.zoom))this.settings.zoom=clamp(s.zoom,245,580)
  this.profiles=[false,true].map(t=>{
   const key=t?'trial':'adventure'
   try{
    let item=localStorage.getItem(root+key)
    if(!item)return null
    const p=readProfile(JSON.parse(item))
    if(p.trial!==t)throw Error('mode')
    return p
   }catch{this.unreadable.push(t);return null}
  })
 }
 get(k){try{return JSON.parse(localStorage.getItem(root+k))}catch{return null}}
 put(k,d){try{localStorage.setItem(root+k,JSON.stringify(d));return true}catch{this.failed=true;return false}}
 save(p,override=false){
  if(this.unreadable.includes(p.trial)&&!override)return false
  const i=Number(p.trial),key=p.trial?'trial':'adventure'
  this.profiles[i]=p
  if(override)this.unreadable=this.unreadable.filter(t=>t!==p.trial)
  return this.put(key,p)
 }
 settingsChanged(){this.put('config',{...this.settings,sound:false})}
}
export const codeRE=/^[0123456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/
export const secretRE=/^LG-[A-Za-z0-9_-]{32}$/
export const createSecret=()=> 'LG-'+btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replaceAll('+','-').replaceAll('/','_')
export const saveName=t=>t?'满级试炼':'冒险'
