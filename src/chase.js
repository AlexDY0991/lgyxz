/** What the reasons of hunts.js do to a scene: the golden visitor's chase, the
 * chest under the map's cross, a wanted name struck off. */
import {step,dst} from './core.js'
import {live} from './combat.js'
import {level,give,haulText,touch,gearName,gearIcon,receiveItem,record,MAX_LEVEL} from './loot.js'
import {makeItem} from './gear.js'
import {huntSites,siteOf,dayOf} from './quests.js'
import {givePrint} from './livery.js'
import {GEM_LV,rawGem} from './gems.js'
import {TUNE} from './tune.js'
import {guestAt,guestSite,guestZones,restLeft,wantedOf,wantedList,wantedPay,WANTED_LV} from './hunts.js'
const GOLD='#ffd27a',REST_GAP=12

/** One kill under it: takes the seconds since the last, returns true when it
 * was still running. */
export function useRest(q,g){
 const p=q.data,now=g.world.now(),left=restLeft(p,now)
 if(!left)return false
 const gap=Math.min(REST_GAP,Math.max(1,g.world.time-(q.restAt??-99)))
 q.restAt=g.world.time;p.rest=[dayOf(now),Math.max(0,Math.round(left-gap))]
 return true
}

const crowdOf=(g,e)=>g.players.filter(p=>!p.bot&&(g.t-(e.tags.get(p.id)??-99)<30||dst(p,e)<200)).length
export function tickGuest(g){
 if(!g.world.roads||g.world.frame%15||!guestZones.includes(g.z.id))return
 const now=g.world.now(),v=guestAt(now),w=g.guest
 if(w&&now>=w.until){
  const e=g.mobs.find(m=>m.group==='guest'&&live(m))
  if(e){g.fx('smoke',e,{c:GOLD,r:36});g.cancel(e);e.gone=true;g.announce('金色来客跑远了 · 下次再追','','info')}
  g.guest=null;return
 }
 if(!v.on||g.guestId===v.id)return w&&chase(g,w)
 const s=guestSite(g.z.id,v.id);if(!s)return
 const o=siteOf(s.id),at=g.grid.nearest(o.x,o.y)
 g.guestId=v.id
 g.guest={id:v.id,until:v.until,lv:Math.min(MAX_LEVEL,s.lv+1),name:s.name,x:at.x,y:at.y,hops:0}
 g.spawnPack({id:'guest',...at,held:true,enemies:['fennec'],chief:{name:'金色来客',hp:14,skill:'sand',rest:0}})
 const e=g.mobs.find(m=>m.group==='guest'&&live(m));if(!e)return
 e.scale*=1.7;e.affix='gold';g.guest.mob=e.id;g.guest.base=e.mhp
 g.fx('nova',e,{c:GOLD,r:80,flash:.4})
 for(const p of g.players)if(!p.bot)g.note(p,'金色来客出现在'+s.name+' · 打倒它必有宝石','g58','title')
}
function chase(g,w){
 const e=g.mobs.find(m=>m.id===w.mob&&live(m))
 if(!e){g.guest=null;return}
 w.x=e.x;w.y=e.y
 // More hands, a longer chase; what was already hurt stays hurt.
 const n=Math.max(1,crowdOf(g,e)),full=w.base*(1+.7*(n-1));if(full>e.mhp){e.hp=Math.round(e.hp/e.mhp*full);e.mhp=Math.round(full)}
 if(w.hops>1||e.hp/e.mhp>[.66,.33][w.hops])return
 for(let i=0;i<24;i++){
  const a=g.rng()*6.283,q=g.grid.nearest(...Object.values(step(e,a,260+g.rng()*170))),way=g.grid.path(e,q)
  if(!way?.length||dst(q,e)<220||g.mobs.some(v=>v!==e&&live(v)&&v.chief&&dst(v,q)<230))continue
  w.hops++;g.fx('burst',e,{c:GOLD,r:34});g.fx('smoke',e,{c:GOLD,r:40})
  for(const p of g.players)if(!p.bot&&dst(p,e)<300){give(p.data,{gold:20+2*w.lv});g.fx('loot',e,{to:{x:p.x,y:p.y},c:GOLD,r:12});g.note(p,'它化成一把金粉溜走了 · 追！','g13','title')}
  g.cancel(e);Object.assign(e,{x:q.x,y:q.y,home:{x:q.x,y:q.y},aggro:0});w.x=q.x;w.y=q.y
  g.fx('nova',e,{c:GOLD,r:60,flash:.3});return
 }
}
/** It is down: everybody who had a hand in it is paid, once a visit. */
export function guestFell(g,e){
 const w=g.guest,now=g.world.time,id=w?.id;g.guest=null;if(!id)return
 for(const q of g.players){
  if(q.bot||q.data.trial||!(g.t-(e.tags.get(q.id)??-99)<40)&&!(now-(q.hand??-99)<40&&dst(q,e)<200))continue
  const p=q.data,lv=level(p);if(p.guest===id)continue
  p.guest=id
  if(lv-w.lv>TUNE.gapLoot){give(p,{gold:100});g.note(q,'金色来客 · 等级高出太多，只有 100 金','g13','loot');continue}
  const r={gold:120+12*w.lv,bless:lv<20?6:5,...lv<20?{}:{soul:1}}
  const t=receiveItem(p,makeItem(g.rng()<.12?4:3,Math.floor(g.rng()*7),Math.min(w.lv,lv),g.rng,-1,q.hero)),gems=g.world.gems&&lv>=GEM_LV?2:0
  give(p,r);for(let i=0;i<gems;i++)p.gems[rawGem(g.rng)-1]++
  const line=haulText(r)+(gems?' · 宝石 ×'+gems:'')+' · '+gearName(t)
  record(p,'金色来客',line,gearIcon(t));touch(p);g.fx('chest',e,{source:q.id})
  g.note(q,'追上了金色来客','g58','loot');g.note(q,line,gearIcon(t),'loot')
 }
}
export const guestView=(g,p)=>g.guest&&!p.duel?{name:g.guest.name,x:g.guest.x,y:g.guest.y,lv:g.guest.lv,left:Math.max(0,Math.ceil((g.guest.until-g.world.now())/1e3))}:undefined

/** The hole is dug and its keeper beaten. */
export function chartPaid(g,q){
 const p=q.data,lv=level(p),site=siteOf(p.chart),s=huntSites.find(s=>s.id===p.chart),foe=Math.min(lv,(s?.lv||lv)+1)
 p.chart='';if(q.focus==='c')q.focus=''
 const r={gold:200+20*foe,bless:4,stone:2,...foe<20?{}:{soul:g.rng()<.5?1:0}};if(!r.soul)delete r.soul
 const t=receiveItem(p,makeItem(g.rng()<.3?4:3,Math.floor(g.rng()*7),foe,g.rng,-1,q.hero))
 give(p,r);const line=haulText(r)+' · '+gearName(t);record(p,'寻宝图 · '+site.name,line,gearIcon(t));touch(p)
 g.fx('chest',q,{source:q.id});g.note(q,'挖到了地图上的箱子','g63','loot');g.note(q,line,gearIcon(t),'loot')
}

/** A lord fell with this hero's help. */
export function wantedDown(g,q,ref){
 const p=q.data;if(q.bot||p.trial||level(p)<WANTED_LV)return
 const w=wantedOf(p,g.world.now()),list=wantedList(w[0],w[1]),i=list.findIndex(b=>b.id===ref)
 if(i<0||w[2]&1<<i)return
 const mask=w[2]|1<<i,all=mask===(1<<list.length)-1;p.wanted=[w[0],w[1],mask];if(q.focus==='w')q.focus=''
 g.pay(q,'本周通缉 '+list.filter((_,k)=>mask>>k&1).length+' / '+list.length+' · '+list[i].name,{xp:0,...wantedPay(w[1])},w[1])
 if(!all)return
 const look=givePrint(p,g.rng);if(!look)give(p,{gold:300})
 record(p,'本周通缉全部完成',look?'外观 · '+look:'300 金','g15')
 g.note(q,'本周通缉全部完成 · '+(look?'新外观 · '+look:'300 金'),'g15','loot');touch(p)
}
