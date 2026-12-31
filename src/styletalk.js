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
export const TALK={
 1:[{use:'当坦克，护住全队',ease:'好上手',on:'格挡或护盾挡下伤害后，下一次普攻多打 80% 范围伤害，并回复 5% 生命。6 秒一次。敌人打到的一瞬间举盾，不受伤，还会反击。',
   H01Q:'盾击前方，造成 170% 伤害，减速 30%，持续 2 秒。',H01W:'举盾 2 秒，正面少受 65% 伤害，并让附近的小怪都来打自己。放下时震伤周围 150%。'},
  {use:'队里有别的坦克时，当输出',ease:'要练举盾的时机',on:'不再吸引敌人。挡下伤害后，下一次普攻多打 140% 范围伤害。每第 3 次普攻，连带砍伤旁边的敌人。',
   H01Q:'一盾砸在面前的敌人身上，造成 230% 伤害，旁边的敌人受到 125%。',H01W:'举盾 1 秒，正面少受 65% 伤害，放下时震伤周围 195%。敌人打到的一瞬间举盾，不受伤，并反击 175%。',
   H01E:'向前冲 6 米，造成 195% 伤害，对首领削韧 20。',H01R:'展开龙翼，6 秒内自己的伤害提高 20%。5 秒后收翼，放出一条龙，造成 395% 伤害。',H01X:'塔盾砸向面前 5 米，造成 265% 伤害，削韧 15。'}],
 11:[{use:'打副本，让全队少受伤',ease:'好上手',on:'6 码内的队友少受 10% 伤害。招式打中敌人或自己挨打，都会积一瓣花。满 5 瓣，下一次普攻砸开周围敌人，并给自己和队友回血。'},
  {use:'一个人拉一大群怪来刷',ease:'好上手',on:'谁打她，谁受 30% 反伤，旁边的敌人也会被刺到，有护盾时反伤更重。满 5 瓣，下一次普攻伤到 4 码内所有敌人，并回复 6% 生命。',
   H11Q:'举盾冲撞 4 码，造成 105% 伤害并眩晕，再把 6 码内的小怪拉到身边。',H11W:'自己获得 20% 生命的护盾，持续 5 秒，并让 8 码内的敌人都来打自己。',
   H11E:'挥盾转两圈，每圈对 3.6 码内的敌人造成 90% 伤害并减速。2 秒内少受 40% 伤害。',H11R:'立刻造成 125% 伤害并嘲讽，之后 5 秒花刺不断弹出，每秒 70%。这段时间少受 40% 伤害。'}],
 12:[{use:'一个人打首领，边打边回血',ease:'好上手',on:'普攻越砍越快，最多快 24%，停手就慢下来。每第 3 刀多打 100%，并回复 4% 生命。',
   H12Q:'连砍两刀，每刀对前方敌人造成 110% 伤害。',H12W:'连转三圈，每圈对周围造成 80% 伤害并减速，打中就回血。',H12E:'向前突进 4.5 码，造成 140% 伤害。落地后普攻立刻达到最快。',
   H12R:'盯住一个敌人连砍六刀，一共约 590% 伤害。它的生命低于 35% 时，再多三成。'},
  {use:'有队友时，趁首领破韧一刀爆发',ease:'要等时机',on:'出刀慢，每刀更重。每第 3 刀多打 135%，并削韧 6。打破韧的敌人，伤害提高 20%。',
   H12Q:'蓄力 0.3 秒，重劈一个敌人，造成 240% 伤害，旁边的敌人受到 95%。',H12W:'抡刀一圈，主要目标受到 210% 伤害，其他敌人 95%，都削韧 12。',H12E:'向前突进 4.5 码，造成 120% 伤害。4 秒内的下一招，伤害提高 35%。',
   H12R:'蓄力半秒，一刀劈下，造成 510% 伤害。目标破韧，或生命低于 35%，再多三成。',H12X:'收刀 0.9 秒，挡下一次攻击并立刻反斩，约 315% 伤害，冷却缩短 4 秒。没等到攻击也会斩出 145%。'}],
 9:[{use:'站远处打首领',ease:'站得越远越疼',on:'普攻更重，离得越远越疼，8 码处多 40%。打中首领或精英，削韧 4，并让它多受她 10% 伤害。',
   H09Q:'射出一支重箭，第一个敌人受到 250% 伤害，后面的敌人 120%，都会减速。',H09R:'6 秒内射程增加 3 码，出手快 40%，每支箭再多打 60%。',H09X:'蓄力 1.5 秒，再按一次可以提前放箭。贯穿 12 米，造成 140% 到 390% 伤害。蓄满时打断并削韧 30。'},
  {use:'刷小怪，一次射一片',ease:'好上手',on:'每次普攻，另外两支箭射向旁边的敌人，各 50% 伤害。',
   H09Q:'向前散开射出五支箭，每个敌人受到 135% 伤害，被多支射中还会再加。',H09W:'落下光阵，造成 110% 伤害并眩晕小怪，接着下三轮箭雨，每轮 45%。',H09R:'6 秒内射程增加 3 码，出手快 40%，每支箭弹向附近 4 个敌人，各 55%。',H09X:'蓄力 1.5 秒，再按一次可以提前放箭。三支箭散开，造成 120% 到 340% 伤害。蓄满时打断并削韧 30。'}],
 8:[{use:'刷小怪，成片冻碎',ease:'好上手',on:'小怪挨 3 下就冻住，再打一下碎开，伤到旁边的敌人 115%。精英和首领要 8 下。脱离受击 4 秒后，凝成冰盾。'},
  {use:'打首领，冻住一个往死里打',ease:'盯住一个目标',on:'每打中一次，目标多一层寒，她对它的伤害多 3%。满 10 层炸开，造成 185% 伤害并削韧 15。脱离受击 4 秒后，凝成冰盾。',
   H08Q:'一支冰枪刺向一个敌人，造成 230% 伤害，旁边的敌人受到 65%。',H08W:'锁住一个敌人，造成 185% 伤害。小怪和精英冻住 2.5 秒，首领削韧 35。6 秒内全队打它多 8%。',
   H08R:'对一个敌人连续施放 4 秒寒流，一共 700% 伤害。施放时不能移动，少受 40% 伤害。'}],
 13:[{use:'刷小怪，月蛾自己会打',ease:'好上手',on:'三只月蛾跟着她。一只打她的目标，两只打附近的敌人，每 1.5 秒各 22% 伤害。',
   H13Q:'种下蝶印，造成 110% 伤害，再放 6 只飞蛾扑上去，每只 20%。5 秒内月蛾对它们的伤害翻倍。'},
  {use:'队里缺治疗时，当治疗',ease:'留意队友的血',on:'月蛾每 1.5 秒咬一口，造成 35% 伤害，并为附近最虚弱的队友回复 35% 法强的生命。',
   H13Q:'种下蝶印，造成 110% 伤害，并为最虚弱的两名队友各回复 70% 法强的生命。',H13E:'为自己和选中的队友各回复 140% 法强的生命，再加 110% 法强的护盾，持续 4 秒。',
   H13R:'召来蝶群，5 次各造成 50% 伤害，每次为 10 码内的队友回复 75% 法强的生命。'}],
 7:[{use:'有队友时，让大家更强',ease:'好上手',on:'10 码内的队友伤害提高 6%。走动会拾到音符，最多 2 枚，伤害招式用掉 1 枚，多打 90%。',
   H07Q:'音符弹向敌人，首击 145%，再弹两次，各 75%。',H07W:'全队移动快 25%，持续 3 秒；普攻快 10%，持续 5 秒。',H07R:'音浪爆发，造成 290% 伤害。附近全队伤害提高 10%，持续 8 秒。'},
  {use:'一个人练级、打怪',ease:'好上手',on:'加成都留给自己，换成更高的伤害。走动会拾到音符，最多 2 枚，伤害招式用掉 1 枚，多打 75%。',
   H07Q:'音符连弹五次，首击 125%，之后每次 65%。只有一个敌人时，全打在它身上。',H07W:'自己移动快 25%，持续 4 秒。7 秒内每次普攻多飞出两枚音符，各 40%。',H07E:'一声短促的音爆，造成 175% 伤害，打断并削韧 30。',
   H07R:'连响两道音浪，先 250%，再 170%。自己伤害提高 10%，持续 8 秒。',H07X:'换一支曲子，只对自己有效。快板普攻快 15%，并震伤 4 米内敌人 170%；慢板少受 12% 伤害，并获得护盾。'}],
 10:[{use:'当治疗，全队靠她',ease:'留意队友的血',on:'8 码内的队友移动快 10%。战斗中每 5 秒，为最虚弱的队友回复 60% 法强的生命。',
   H10Q:'唱出一道音浪，敌人受到 150% 伤害，经过的队友回复 65% 法强的生命。',H10E:'唤出珊瑚泉 4 秒，每秒为范围内队友回复 45% 法强的生命，对敌人造成 40% 伤害并减速。'},
  {use:'一个人打，或队里已有治疗',ease:'好上手',on:'8 码内的队友移动快 10%。战斗中每 5 秒，打中最近的敌人 100%，并为最虚弱的队友回复少量生命。',
   H10Q:'唱出一道重浪，敌人受到 235% 伤害，经过的队友回复少量生命。',H10W:'给自己套上水泡。1 秒后水泡炸开，对周围造成 170% 伤害。',H10E:'唤出珊瑚泉 4 秒，每秒对敌人造成 85% 伤害并减速，队友回复少量生命。',
   H10R:'唱响安可，造成 380% 伤害，全队回复 60% 法强的生命。前三招冷却缩短 4 秒，自己伤害提高 10%。'}]
}
/** What a skill says in this hero's present way; null where the book's own words hold. */
export const styleText=(hero,style,id)=>{const t=TALK[hero]?.[style?1:0];return t?(id==='H'+String(hero).padStart(2,'0')+'P'?t.on:t[id])||null:null}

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
 const list=[{...h.passiveSkill,lv:1,passive:true},...h.skills.map((s,i)=>({...s,lv:pick?STYLE_LV:OWN_LV[i]})),...(h.mastery?[{...h.mastery,lv:MASTERY_LV}]:[])]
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
