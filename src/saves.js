import {keepsOf} from './tales/list.js'
import {readGather} from './gather.js'
import {readPrints} from './livery.js'
import {skyOk} from './sky.js'
import {MAX_POTIONS,cap,legal,createProfile,slotNames,migrateXp,slowXp,touch,MAX_UP,MAX_LEVEL,tallies,level} from './loot.js'
import {soloRaid,successor,heroes,dungeons,dungeonIds,learned,skills,clamp,sizeOf,nameRE,cleanHeroName} from './core.js'
import {ARMOR,TIERS,MATS,reforge,armored,fitLegacy,wearError,STATS,SETS,KINDS,POWERS,migrateGear,migrateBankItems} from './gear.js'
import {holesOk} from './gems.js'
import {layers,zones} from './world.js'
import {readDaily,readBounty,siteOf} from './quests.js'
import {weekOk,climbOk} from './decree.js'
import {talentsOk} from './talents.js'
import {STYLES,STYLE_LV} from './styles.js'
import {readForks} from './forks.js'
const root='longge.chimes.v3.'
export const defaults=()=>({quality:'high',motion:true,map:true,hints:true,numbers:true,ring:false,names:true,zoom:352,control:'wasd',sound:true,music:true,saver:false,haptic:true})
const valid=(x,min=0,max=1e9)=>Number.isSafeInteger(x)&&x>=min&&x<=max
const all=(list,len,ok)=>Array.isArray(list)&&list.length===len&&list.every(ok)
const copyArray=(a,n,check)=>{if(!Array.isArray(a)||a.length>n||!a.every(check))throw Error('存档格式损坏');return a}
const small=x=>typeof x==='string'&&x.length<150
const vector=(a,n,max)=>all(a,n,x=>valid(x,0,max))
/** One piece of gear, wherever it is kept. */
export function itemOk(t){
 if(!valid(t.lv,1,MAX_LEVEL)||!valid(t.slot,0,6)||!valid(t.rank,0,4)||typeof t.lock!=='boolean')return false
 if(t.up!=null&&!valid(t.up,0,MAX_UP)||t.bind!=null&&typeof t.bind!=='boolean')return false
 if(t.armor!=null&&(!armored(t.slot)||!ARMOR.includes(t.armor)))return false
 if(t.required!=null&&(!TIERS.includes(t.required)||t.required>t.lv))return false
 if(!Number.isInteger(t.set)||t.set<-1||t.set>=SETS.length||t.set>=0&&(t.rank!==4||!SETS[t.set].pieces[t.slot]))return false
 if(t.kind!=null&&(t.slot!==0||!KINDS.includes(t.kind))||t.alt!=null&&t.alt!==0&&t.alt!==1)return false
 if(t.power!=null&&(t.rank!==4||t.set>=0||POWERS[t.power]?.slot!==t.slot))return false
 const line=a=>Array.isArray(a)&&a.length===2&&STATS[a[0]]&&Number.isFinite(a[1])&&a[1]>0&&a[1]<1000
 return all(t.fx,t.fx?.length,line)&&t.fx.length<=4&&all(t.ex,t.ex?.length,line)&&t.ex.length<=3
}
export function readProfile(data){
 const check=b=>{if(!b)throw Error('无法读取这份存档，请选择游戏导出的原始 JSON 文件。')}
 check(data?.version===4&&typeof data.trial==='boolean'&&valid(data.hero,1,heroes.length)&&(data.trial||nameRE.test(data.name||'')))
 data=reforge(migrateGear(data))
 if(!Array.isArray(data.sets))data.sets=heroes.map(()=>[null,null])
 const p=createProfile(data.hero,data.trial,data.name||'')
 if(data.potions!==undefined){check(valid(data.potions,0,MAX_POTIONS));p.potions=data.potions}
 for(const k of MATS)if(data[k]===undefined)data={...data,[k]:0}
 for(let k of ['v','xp','gold',...MATS,'hero','trial','quest','duration','serial','lastWhale']){
  if(k!=='trial')check(valid(data[k],0,Number.MAX_SAFE_INTEGER))
  p[k]=data[k]
 }
 // Saves from before the hunting curve keep their level.
 if(data.curve!==3)p.xp=p.trial?cap:data.curve===2?slowXp(p.xp):migrateXp(p.xp)
 check(p.xp<=cap&&p.quest<=127)
 p.learn=copyArray(data.learn,8,v=>learned.some(s=>s.id===v))
 const gather=readGather(data.gather)
 if(gather)p.gather=gather
 readPrints(p,data)
 // Cape colours are retired: each one bought is paid back in full. dye and
 // dyes stay in the save at their first value for clients not yet updated.
 const cloth=new Set(Array.isArray(data.dyes)?data.dyes.filter(v=>valid(v,1,3)):[]).size
 const owed=valid(data.refund?.[0],0,1e6)?data.refund[0]:0
 p.gold+=600*cloth
 if(cloth||owed)p.refund=[owed+600*cloth]
 for(let k of ['tasks','chests','seen'])p[k]=copyArray(data[k],1024,v=>small(v)||valid(v))
 if(keepsOf(p).includes(data.keep))p.keep=data.keep
 // Dungeons are added at the end, so older saves have fewer win counts.
 const won=data.wins
 if(Array.isArray(won)&&won.length>=4)data={...data,wins:dungeons.map((_,i)=>won[i]??0)}
 for(let [key,n,m] of [['fix',4,4],['wins',dungeons.length,1e7]]){
  check(vector(data[key],n,m));p[key]=data[key]
 }
 // Saves from before gems keep the empty settings of a new character.
 if(data.gems!==undefined){check(vector(data.gems,30,1e6)&&holesOk(data.inlay));p.gems=data.gems.slice();p.inlay=data.inlay.slice()}
 // Skill points are gone: levels do that now. Old talents are chosen anew.
 if(talentsOk(data.talent))p.talent=data.talent.slice()
 p.forks=readForks(data.forks)
 for(const id of dungeonIds)if(valid(data.echo?.[id],1,10))p.echo[id]=data.echo[id]
 if(valid(data.evil,0,5400))p.evil=data.evil
 for(const k of ['tower','vigil'])if(all(data[k],4,v=>valid(v)))p[k]=data[k].slice()
 if(weekOk(data.week))p.week=data.week.slice()
 if(climbOk(data.climb))p.climb=data.climb.slice()
 for(const k of ['runs','shop','rest'])if(all(data[k],2,v=>valid(v)))p[k]=data[k].slice()
 if(all(data.haul,3,v=>valid(v)))p.haul=data.haul.slice()
 if(Array.isArray(data.picks))p.picks=data.picks.filter(o=>dungeonIds.includes(o?.place)&&all(o.items,2,t=>t&&t.set>=0&&itemOk(t))).slice(-6)
 if(data.vaults&&typeof data.vaults==='object')for(const [k,v] of Object.entries(data.vaults).slice(0,20))if(/^\d{1,3}$/.test(k)&&valid(v))(p.vaults??={})[k]=v
 if(valid(data.guest))p.guest=data.guest
 if(all(data.wanted,3,v=>valid(v))&&data.wanted[2]<8)p.wanted=data.wanted.slice()
 if(siteOf(data.chart))p.chart=data.chart
 if(skyOk(data.sky))p.sky=data.sky.slice()
 p.daily=readDaily(data.daily);p.bounty=readBounty(data.bounty)
 for(const k of tallies)if(valid(data.counts?.[k]))p.counts[k]=data.counts[k]
 let uids=new Set()
 p.bag=copyArray(data.bag,50000,t=>{
  if(!t||!valid(t.uid,1,p.serial)||uids.has(t.uid)||![0,1,2].includes(t.page)||!itemOk(t))return false
  if(t.page===1)t.page=2
  fitLegacy(t,p.hero)
  uids.add(t.uid);return true
 })
 const gear=a=>all(a,7,(v,i)=>v===0||p.bag.some(t=>t.uid===v&&t.slot===i&&!wearError(p.hero,level(p),t)))
 check(gear(data.equip))
 p.equip=data.equip
 // Saves from before a new class was added keep fewer entries: fill them in.
 const books=Array.isArray(data.books)?data.books.slice():null,sets=Array.isArray(data.sets)?data.sets.slice():null
 while(books&&books.length<heroes.length)books.push(p.books[books.length])
 while(sets&&sets.length<heroes.length)sets.push([null,null])
 check(all(books,heroes.length,(a,i)=>legal(p,i+1,a)))
 p.books=books
 check(all(sets,heroes.length,(a,i)=>all(a,2,t=>t===null||t&&gear(t.equip)&&legal(p,i+1,t.ids)&&[undefined,0,1].includes(t.style))))
 p.sets=sets
 if(Array.isArray(data.styles))p.styles=heroes.map((_,i)=>data.styles[i]===1&&STYLES[i+1]&&level(p)>=STYLE_LV?1:0)
 // What each kit wore when it was put down. A piece that is gone is simply not there.
 p.suits=[0,1].map(i=>{const a=data.suits?.[i];return Array.isArray(a)&&a.length===7&&a.every(n=>Number.isSafeInteger(n)&&n>=0)?a.slice():null})
 // Retired classes were both cloth casters. Keep inventory and slot upgrades,
 // remap their skill slots and preserve unlocked electives in both presets.
 const old=p.hero,next=successor(old)
 if(next!==old){
  const convert=ids=>ids.map(k=>{
   const slot=heroes[old-1].skills.findIndex(s=>s.id===k)
   if(slot>=0)return heroes[next-1].skills[slot].id
   if(!p.learn.includes(k))p.learn.push(k)
   return k
  })
  p.books[next-1]=convert(p.books[old-1])
  p.sets[next-1]=p.sets[old-1].map(a=>a&&{ids:convert(a.ids),equip:a.equip.slice()})
  p.sets[old-1]=[null,null]
  p.hero=next
 }
 p.journal=copyArray(data.journal,48,m=>m&&small(m.title)&&small(m.line)&&/^(sk|g|fr|pa)\d{1,2}$/.test(m.icon))
 for(const id of dungeonIds){
  if(valid(data.best?.[id]))p.best[id]=data.best[id]
  for(const key of [soloRaid(id)&&id+'Solo',id[0]==='M'&&id+'AI'])if(key&&valid(data.best?.[key]))p.best[key]=data.best[key]
 }
 const pos=data.pos
 // Open maps remember where you stood; large maps (zone.big) included.
 // A spot on a large map counts only if it was saved on that map (m:1): the
 // first field replaced the old high road under the same id in v-big1.
 const z=zones[pos?.zone]
 if(z&&!z.dungeon&&(!z.big||pos.m===1)&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)){
  const [w,h]=sizeOf(z)
  p.pos={zone:pos.zone,x:clamp(pos.x,0,w),y:clamp(pos.y,0,h),...z.big?{m:1}:{}}
 }
 touch(p);p.v=data.v
 return p
}
/** Character names: 2-8 letters, digits or CJK characters. */
export {nameRE,cleanHeroName}
export const MAX_HEROES=5,BANK_SIZE=90
/** The account's shared warehouse. Items keep the bag's shape. */
export function readBank(data){
 const b={gold:0,serial:0,items:[]}
 if(!data)return b
 if(!valid(data.gold)||!valid(data.serial)||!Array.isArray(data.items)||data.items.length>BANK_SIZE)throw Error('仓库数据损坏')
 b.gold=data.gold;b.serial=data.serial
 const uids=new Set()
 b.items=migrateBankItems(data.items).filter(t=>t&&valid(t.uid,1,b.serial)&&!uids.has(t.uid)&&uids.add(t.uid)&&itemOk(t))
 return b
}
export class Vault{
 constructor(){
  this.failed=false;this.unreadable=[]
  const s=this.get('config')||{}
  this.settings=defaults()
  for(const [k,v] of Object.entries(this.settings))if(typeof s[k]===typeof v&&typeof v==='boolean'&&k!=='sound')this.settings[k]=s[k]
  // Old saves always wrote sound:false, even when sound was enabled.
  if(typeof s.muted==='boolean')this.settings.sound=!s.muted
  if(['normal','high','low'].includes(s.quality))this.settings.quality=s.quality
  if(s.control==='mouse')this.settings.control='mouse'
  if(Number.isFinite(s.zoom))this.settings.zoom=clamp(s.zoom,245,580)
  // Offline play keeps up to five characters and one shared warehouse here.
  this.heroes=[]
  for(let i=0;i<MAX_HEROES;i++){
   try{const d=this.get('hero'+i);this.heroes[i]=d?readProfile(d):null}
   catch{this.heroes[i]=null;this.unreadable.push(i)}
  }
  try{this.bank=readBank(this.get('bank'))}catch{this.bank=readBank(null)}
 }
 roster(){return this.heroes.map((p,slot)=>p&&{slot,name:p.name,hero:p.hero,lv:level(p),zone:p.pos?.zone||1}).filter(Boolean)}
 saveHero(slot,p){this.heroes[slot]=p;return this.put('hero'+slot,p)}
 dropHero(slot){this.heroes[slot]=null;try{localStorage.removeItem(root+'hero'+slot)}catch{}}
 saveBank(){return this.put('bank',this.bank)}
 get(k){try{return JSON.parse(localStorage.getItem(root+k))}catch{return null}}
 put(k,d){try{localStorage.setItem(root+k,JSON.stringify(d));return true}catch{this.failed=true;return false}}

 settingsChanged(){
  const {sound,...rest}=this.settings
  this.put('config',{...rest,muted:!sound})
 }
}
export const codeRE=/^[0123456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/
export const secretRE=/^LG-[A-Za-z0-9_-]{32}$/
export const createSecret=()=> 'LG-'+btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replaceAll('+','-').replaceAll('/','_')
