/** 流派 in words, and the page that shows both. Comes with the 3D view, not
 * with the first screen. Percentages are what the blow is worth after POWER in
 * stylecast.js, to the nearest five. */
import {heroes,skills} from './core.js'
import {STYLES,STYLE_LV,OWN_LV,styleOfSave} from './styles.js'
import {MASTERY_LV} from './core.js'
import {level} from './loot.js'
import {either,tr} from './tongue.js'
import {trim,vert,horiz,score,mark,ivory,antique,gold,jade,pale,dim,serif,ui,number} from './ui/base.js'
import {shade} from './ink.js'
/** use: when to pick it. ease: how it handles. on: what it does by itself. */
// Keep targeting tips separate from the actual numbers in design.json.
const hints={
 "1": [
  [
   "护住前排",
   "护甲与生命"
  ],
  [
   "掷盾抢攻",
   "吸血与致命"
  ]
 ],
 "11": [
  [
   "堵住缺口",
   "生命与治疗"
  ],
  [
   "聚怪反伤",
   "护甲与吸血"
  ]
 ],
 "12": [
  [
   "贴身连斩",
   "致命与急速"
  ],
  [
   "蓄力破韧",
   "暴伤与破韧"
  ]
 ],
 "9": [
  [
   "站定狙击",
   "首领克制与致命"
  ],
  [
   "边跑边射",
   "移速与急速"
  ]
 ],
 "8": [
  [
   "冻结一群",
   "破韧与急速"
  ],
  [
   "集火首领",
   "暴伤与致命"
  ]
 ],
 "13": [
  [
   "标记集火",
   "技能等级与急速"
  ],
  [
   "抢救一人",
   "治疗与急速"
  ]
 ],
 "7": [
  [
   "全队增益",
   "致命与急速"
  ],
  [
   "四音爆发",
   "暴伤与闪避"
  ]
 ],
 "10": [
  [
   "持续群疗",
   "生命回复与治疗"
  ],
  [
   "推怪撞墙",
   "破韧与致命"
  ]
 ]
}
export const TALK=Object.fromEntries(Object.entries(hints).map(([id,ways])=>{
 const hero=heroes[id-1]
 return [id,ways.map(([use,ease],i)=>{
  const kit=i?hero.second:hero
  const on=kit.passiveSkill.detail
  return {use,ease,on:on.length>20?on:use+'。'+on}
 })]
}))
export function styleText(hero,style,id){
 const h=heroes[hero-1],t=TALK[hero]?.[style?1:0]
 if(!t||!id)return null
 const kit=style?h.second:h
 if(id===h.passiveSkill.id||id===kit.passiveSkill.id)return t.on
 const key=style?id.replace(/^H/,'K'):id
 return [...kit.skills,kit.mastery].find(s=>s?.id===key)?.detail||null
}
export function stylePage(v){
 const p=v.profile,h=heroes[p.hero-1],two=STYLES[p.hero],{x,y}=v.shell('流派','',1240,724),g=v.g
 if(!two){v.center('这位朋友还没有流派。',x+620,y+350,26,antique);return}
 const lv=level(p),now=styleOfSave(p),pick=v.styleAt?.hero===p.hero?v.styleAt.i:now,a=x+34,w=1172,half=(w-18)/2
 v.text('同样四个键，两种打法。不在战斗中，随时能换。',x+190,y+41,22,antique,'left',ui,500)
 two.forEach((s,i)=>{
  const t=TALK[p.hero][i],X=a+i*(half+18),Y=y+92,sel=i===pick,shut=i&&lv<STYLE_LV
  const on=v.action('style'+i,s.name,X,Y,half,118,()=>{v.styleAt={hero:p.hero,i}})
  trim(g,X,Y,half,118,sel||on?gold:'#4d4233',vert(g,Y,118,sel?shade(h.color,.24):'#1c1d20','#111317'),7,sel?2.4:1.3)
  v.text(s.name,X+24,Y+38,34,sel?gold:ivory,'left',serif,600,3)
  v.text(s.job,X+half-24,Y+36,24,s.job==='坦克'?'#f0b36c':s.job==='治疗'?jade:s.job==='增益'?'#cdb0ff':'#ff9a7a','right',ui,600)
  v.text(t.use,X+24,Y+84,24,pale,'left',ui,500,0,half-220)
  v.text(shut?STYLE_LV+' 级学会':i===now?'正在使用':t.ease,X+half-24,Y+84,21,shut?dim:i===now?jade:antique,'right',ui,500,0,170)
 })
 const kit=pick?h.second:h
 const list=[{...kit.passiveSkill,lv:1,passive:true},...kit.skills.map((s,i)=>({...s,lv:pick?STYLE_LV:OWN_LV[i]})),...(kit.mastery?[{...kit.mastery,lv:MASTERY_LV}]:[])]
 list.forEach((s,i)=>{
  const X=a+i%2*(half+18),Y=y+226+(i>>1)*130,known=lv>=(pick?Math.max(STYLE_LV,s.lv):s.lv)
  v.rect(X,Y,half,122,horiz(g,X,half,shade(h.color,.10),'#ffffff05'))
  v.artIcon(s.icon,X+12,Y+14,66,known?gold:dim)
  if(!known)mark(g,'lock',X+45,Y+47,24,ivory)
  v.center(s.passive?'被动':s.lv+' 级',X+45,Y+100,18,known?antique:dim,0,ui,500)
  v.text(s.name,X+96,Y+20,23,known?ivory:dim,'left',serif,600,1,half-240)
  if(!s.passive)v.text('冷却 '+s.cd+' 秒',X+half-14,Y+20,18,dim,'right',ui,400)
  const say=styleText(p.hero,pick,s.passive?h.passiveSkill.id:s.id)||s.detail,rows=v.lines(say,half-112,19,ui,500),tight=rows.length>3
  v.para(say,X+96,Y+48,half-112,tight?17:19,pale,tight?20:26,ui,tight?4:3)
 })
 const why=pick&&lv<STYLE_LV?STYLE_LV+' 级学会':pick===now?'正在使用':''
 v.button('styleGo',why||either('换成「'+two[pick].name+'」','Switch to '+tr(two[pick].name)),a,y+632,w-300,74,()=>v.gear({op:'style',i:pick}),true,false,!why)
 v.button('toBook','招式与等级',a+w-286,y+632,286,74,()=>{v.panel='skills';v.refresh()})
}
