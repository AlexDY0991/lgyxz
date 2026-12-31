/** Doors to the level 20 rift and level 31 activities: 天赋, 守夜战 and 回响之塔, 归还小钟. The
 * pages, and what the two modes draw over the world, are a part of their own
 * (beyond.js, see build.mjs) that comes in when first needed. */
import {later} from './later.js'
import {level,toll} from '../loot.js'
import {talentsWait as open,TALENT_LV} from '../talents.js'
import {FORK_LV,forked,forksWait} from '../forks.js'
import {closed,zones} from '../world.js'
import {waiting,shut,told,CARD_SHUT} from '../tales/list.js'
import {heroes} from '../core.js'
import {span,either,tr} from '../tongue.js'
import {timer} from './base.js'

/** Whether level 31 content shows for this player: open, or a look round offline. */
export const beyondOn=v=>!closed.has('P4')||!!v.app.scout&&!v.app.online
/** 招式与天赋: from the first level that opens anything; how many wait to be chosen. */
export const talentsOn=(v,p=v.profile)=>level(p)>=(forked(p.hero)?FORK_LV:TALENT_LV)[0]||!!v.app.scout
export const talentsWait=(v,p)=>forksWait(p,level(p))+open(p.talent,level(p))
const load=()=>import('./beyond.js')
const door=(v,title,page)=>later(v,'beyond',title,1240,724,load)?.[page](v)
export const talentDoor=v=>door(v,'招式与天赋','talentPage')
export const trialPanel=id=>zones[id]?.region==='rift'?'rift':'night'
export const riftDoor=v=>door(v,'时间裂隙','riftPage')
export const nightDoor=v=>door(v,'守夜人的火堆','nightPage')
export const bellDoor=v=>door(v,'归还小钟','bellPage')
export const weekDoor=v=>door(v,'本周钟令','weekPage')
export const todayDoor=v=>door(v,'今日活动','todayPage')
export const feudDoor=v=>door(v,'野外 PK','feudPage')
/** 故事 is a part of its own as well. */
export const taleDoor=v=>{seenTale(v);later(v,'tales','故事',1240,724,()=>import('./tales.js'))?.talePage(v)}
/** 月卡, and what a place shows in its stead when only the card is missing. */
export const cardDoor=v=>later(v,'card','月卡',1240,724,()=>import('./cardpage.js'))?.cardPage(v)
export function cardGate(v,need,x,y,w,h){
 if(!toll(v.profile,need))return false
 v.button('toCard','月卡开放 · 去看看',x,y,w,h,()=>v.open('card'),true);return true
}
/** 套装二选一 and 拍卖行. */
const shop=(v,title,w,page)=>later(v,'market',title,w,724,()=>import('./market.js'))?.[page](v)
export const pickDoor=v=>shop(v,'套装二选一',1180,'pickPage')
export const auctionDoor=v=>shop(v,'拍卖行',1240,'auctionPage')
/** A set still to be chosen from, once the dungeon is behind. */
export function pickPill(v,f,x,y){
 const n=v.profile.picks?.length
 if(!n||f.surge||f.guest||f.way||f.boss||f.duel||f.pk?.red||v.app.episode||zones[f.zone].dungeon||zones[f.zone].arena)return false
 const s='套装二选一 · 还没选',w=Math.min(span(s)*(v.app.pad?24:15)+56,360)
 v.button('pickPill',s,x-w/2,y,w,v.app.pad?58:34,()=>v.open('picks'),true);return true
}
/** 见闻录: who was met on the road, and the sentences heard to their end. */
export const wayDoor=v=>later(v,'ways','见闻录',1240,724,()=>import('./waypage.js'))?.wayPage(v)
/** The chapter that has opened and was not looked at yet, for the screen. */
const fresh=v=>v.app.online||v.app.world?waiting(v.profile,level(v.profile))[0]:null
/** Asks before a chapter begins; `say` is what the one who sends you says. */
export function offerTale(v,t,say=''){
 const p=v.profile,why=!t?'':shut(p,t,level(p)),done=t&&told(p,t.id)
 if(!t)return
 if(why===CARD_SHUT)return v.open('card')
 if(why)return v.notice(why)
 v.ask(t.name,[say&&either('阿芯：','Wick: ')+tr(say),...[t.line,t.hero&&'这一章，你就是'+heroes[t.hero-1].name+'。',done?'已经看过，可以重看。':t.part?'大约 5 分钟。第一次看完有奖励。':'大约 3 分钟。第一次看完有奖励。'].filter(Boolean).map(s=>tr(s))].filter(Boolean).join(either('',' ')),()=>v.app.playTale(t.id),done?'重看':'开始')
}
const seenTale=v=>{const t=fresh(v);if(t&&v.taleSeen!==t.id){v.taleSeen=t.id;v.app.vault.put('taleSeen',t.id)}}
export function talePill(v,f,x,y){
 if(pickPill(v,f,x,y))return
 if(f.surge||f.guest||f.way||f.boss||f.duel||f.pk?.red||v.app.episode||zones[f.zone].dungeon||zones[f.zone].arena)return
 const t=fresh(v);if(!t||(v.taleSeen??=v.app.vault.get('taleSeen')||'')===t.id)return
 const w=Math.min(span('故事 · '+t.name.split(' · ').at(-1))*(v.app.pad?24:15)+56,360)
 v.button('talePill','故事 · '+t.name.split(' · ').at(-1),x-w/2,y,w,v.app.pad?58:34,()=>v.open('tales'),true)
}
/** 委托, 今日活动, 故事 and 见闻录 share one place in the menu. */
export function questTabs(v,x,y,at){
 for(const [i,[id,label]] of [['quests','委托'],['today','今日活动'],['tales','故事'],['ways','见闻录']].entries())v.button('tab-'+id,label,x+458+i*156,y+13,148,58,()=>{if(i===at)return;v.panel=id;v.refresh()},i===at)
}
/** 野外 PK, under the small map: the switch, and red time still to run. */
export function feudPill(v,f,x,y){
 const k=f.pk
 if(!k||!k.wild&&!k.red||f.boss)return
 const pad=v.app.pad,w=pad?172:132,h=pad?60:28
 v.button('feud',k.red?'红名 '+timer(k.red):k.orange?'橙名 '+k.orange+' 秒':k.on?'攻击 开':k.safe?'安全区':'攻击 关',x-w/2,y,w,h,()=>v.open('feud'),k.on)
 const c=k.red?'#ff4f45':k.orange?'#ffae42':k.on?'#ff8a5c':''
 if(c)v.rect(x-w/2+4,y+h-5,w-8,3,c)
}
let part
/** Bell, floor, blessings and the result while one of the two modes runs. */
export function trialBar(v,f){
 if(!f.trial)return
 if(!part){part={};load().then(m=>{part=m},()=>{part=null})}
 part?.trialHud?.(v,f)
}
/** 委托 and 悬赏, a part of its own too. */
export const questDoor=v=>later(v,'quests','委托',1240,724,()=>import('./quests.js'))?.questPage(v)
/** A tide on this map: where, how long, and a tap to go there. */
export function surgePill(v,f,x,y,w=300){
 const s=f.surge
 if(f.marks?.offer)return
 if(f.guest&&!f.boss&&!f.duel){v.button('guest','金色来客 · '+f.guest.name+'  '+timer(f.guest.left),x-w/2,y,w,v.app.pad?58:34,()=>v.app.follow('guest'),true);return}
 if(!s||f.boss||f.duel)return
 v.button('surge','兽潮 · '+s.name+'  '+(s.wave?s.wave+'/3 波 ':'')+timer(s.left),x-w/2,y,w,v.app.pad?58:34,()=>v.app.follow('surge'),true)
}
