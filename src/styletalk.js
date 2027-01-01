/** 流派 in words, and the page that shows both. Comes with the 3D view, not
 * with the first screen. What a kit does is in kits.js, skill by skill in
 * design.json; here stands what it is for and what it wants from gear. */
import {heroes,kitOf,MASTERY_LV} from './core.js'
import {STYLES,STYLE_LV,OWN_LV,styleOfSave} from './styles.js'
import {level,suitOf,waiting,slots} from './loot.js'
import {suits} from './gear.js'
import {either,english,tr} from './tongue.js'
import {trim,vert,horiz,mark,ivory,antique,gold,jade,pale,dim,serif,ui} from './ui/base.js'
import {shade} from './ink.js'
/** job: what it is for a party. use: when to pick it. play: the habit of it.
 * good, bad: what it does well and badly. want: [line on gear, what it does here]. */
export const TALK={1:[{job:'纯坦克',use:'站在最前面，替全队把伤害吃下来。',play:'看准大招举盾，挡完反震；谁残血就冲过去站到他前面。',good:['全游戏最硬','拉住一群怪','给自己和队友套盾'],bad:['伤害低','几乎没有控制'],want:[['护甲','反震、盾击按护甲加伤害；护甲本身也减伤'],['生命','护盾、回血都按生命比例算']]},
  {job:'半坦半输出',use:'没有专职坦克时顶上去，同时打出像样的伤害。',play:'把盾扔出去，进入“离手”状态空手猛攻；快撑不住就扑回去捡盾。',good:['单体群体都不差','打得越狠回血越多','削韧不错'],bad:['盾离手时更脆','没有嘲讽和护队友'],want:[['吸血','每 1% 吸血，伤害再 +1.5%'],['致命','暴击比别人更疼']]}],
 7:[{job:'团队增益',use:'自己打得少，但让每个队友都变强。',play:'旅歌别断，终章等队友爆发时再收。',good:['全队伤害约 +24%','一圈打断 + 削韧','补一点血'],bad:['自己伤害很低','两个人时不划算'],want:[['致命','一半直接变成全队的致命'],['急速','分给全队，旅歌也更勤']]},
  {job:'爆发连招',use:'攒几个音，一口气全弹出去，再滑开。',play:'拨弦攒音，四个音以上再回弦；滑音躲招顺便多一个音。',good:['8 秒爆发第二','走着打不掉伤害','最灵活'],bad:['攒音时平平','断了要重来'],want:[['致命伤害','四音以上全是必暴'],['闪避','每 1% 闪避，伤害 +1.5%']]}],
 8:[{job:'法师群攻 + 控制',use:'怪一多就找她：冻住、打碎，再冻下一批。',play:'把怪聚在一起放冰，让霜自己攒起来，冻住就碎。',good:['全游戏群体伤害第一','控制最强','护盾保命'],bad:['单体很弱','大招要站着引导'],want:[['破韧','每 1%，结霜快 2%'],['急速','每 1%，结霜也快 2%']]},
  {job:'法师单体：持续燃烧 → 爆发',use:'盯住一个硬目标，先点着慢慢烧，再一次全化开。',play:'不断飞火叠燃烧，攒够了按“化开”。早按伤害小，晚按怕它死了。',good:['单体第一档','8 秒爆发最高','躲招时燃烧照样烧'],bad:['很脆，没有护盾也没有控制','换目标、一直走动都亏'],want:[['致命伤害','化开必暴，这条全吃满'],['致命','燃烧能暴击，也让化开放得更多']]}],
 9:[{job:'远程单体狙击',use:'队里打首领最疼的人，离得越远越稳。',play:'找好位置站定，钉住要害，别浪费后跳后的那一箭。',good:['对首领伤害第一','远处安全','能打断'],bad:['被追着跑就少两成','群体最弱的输出'],want:[['首领克制','效果随致命率放大'],['致命','暴击更疼，还放大首领克制']]},
  {job:'移动群攻',use:'一边跑一边清场，走位难的地方她最舒服。',play:'不停地走，沿路插桩，插满三根再一次收网。',good:['跑动完全不掉伤害','清场快','不容易被打到'],bad:['单体一般','没有爆发'],want:[['移速','每 1% 移速，伤害 +1.5%'],['急速','普攻也变快，每 1% 快 1.5%']]}],
 10:[{job:'群体治疗',use:'五个人一起掉血也能稳稳拉回来。',play:'站在队伍中间，潮水自己会涨；泉放在大家要站的地方。',good:['全队治疗第一','越多人越强','不怕持续掉血'],bad:['救一个快死的人不如引灯','伤害很低'],want:[['生命回复','原本只回自己，这里分给全队'],['治疗加成','所有回血和护盾']]},
  {job:'位移控制 + 群攻',use:'把怪推到墙上、拉成一堆，让它们没法好好打。',play:'先拉后推，推向墙角或别的怪，撞得越狠越疼。',good:['能挪动整片怪','群体伤害高','削韧不错'],bad:['单体偏低','首领推不动，只能削韧'],want:[['破韧','撞击伤害每 1% 加 4%'],['致命','撞击伤害再随致命涨']]}],
 11:[{job:'护队坦克',use:'自己不是最硬的，但她在，全队都更难死。',play:'挨打攒花瓣，盯着队友血条分盾、跳过去挡。',good:['给全队护盾最多','带一点团队治疗','适合没有治疗的小队'],bad:['自己比守阵脆','伤害低'],want:[['生命','所有护盾和回血按她的生命算'],['治疗加成','护盾和回血一起变多']]},
  {job:'反伤群攻坦克',use:'一次拉一大群，让它们打着打着自己倒下。',play:'把怪缠过来，敞开怀让它们打，越多越好。',good:['怪越多越强','群体伤害接近专职群攻','靠反伤回血'],bad:['怪少时很弱','护不了队友'],want:[['护甲','反伤按护甲涨'],['吸血','反伤也回血，挨打就是回血']]}],
 12:[{job:'近战持续单体',use:'贴住一个目标一直砍，越打越快，还能自己回血。',play:'别断刀。刀热了就别离开，躲招用掠火穿过去。',good:['单体稳定','暴击回血，能独自扛一会儿','好上手'],bad:['离开目标层数就掉','没有削韧和控制'],want:[['致命','多攒层、多回血、暴击更疼'],['急速','普攻也跟着变快，每 1% 快 2%']]},
  {job:'近战爆发 + 破韧',use:'首领韧性条就靠他砸；蓄满一刀劈开半条血。',play:'按一下开始蓄，再按一下出刀；蓄满自动出手。看准破绽再蓄。',good:['全游戏削韧最高','刀刀顺劈，群体也强','蓄力时少受伤害'],bad:['目标乱跑就砍空','出手慢，会被打断节奏'],want:[['致命伤害','蓄满必暴，这条全吃满'],['破韧','削韧更快，伤害也每 1% 加 0.5%']]}],
 13:[{job:'召唤 + 削弱',use:'人可以一直躲，蛾子一直咬；被咬的目标打人更轻。',play:'给目标打上蛾印，然后专心走位。',good:['走着打不掉伤害','让首领伤害 -8%','能打断、能护身'],bad:['换目标时蛾子要重新飞过去','群体只算中等'],want:[['技能等级','装备上每 1 级技能等级，多一只蛾，最多多 4 只'],['急速','蛾子咬得更快']]},
  {job:'单点急救治疗',use:'盯住快死的那个人，把他拉回来。',play:'把灯放在坦克旁边，铃留给残血的人。',good:['救一个人最快','小队和双人最稳','治疗不用站桩'],bad:['全队一起掉血时吃力','伤害很低'],want:[['治疗加成','所有回血和护盾'],['急速','灯更勤，铃更快']]}]}
const tint=job=>/坦/.test(job)?'#f0b36c':/治疗/.test(job)?jade:/增益/.test(job)?'#cdb0ff':'#ff9a7a'
export function stylePage(v){
 const p=v.profile,h=heroes[p.hero-1],two=STYLES[p.hero],wide=Math.min(1560,Math.max(1100,v.W-48)),{x,y}=v.shell('流派','',wide,724),g=v.g
 if(!two){v.center('这位朋友还没有流派。',x+wide/2,y+350,26,antique);return}
 const lv=level(p),now=styleOfSave(p),pick=v.styleAt?.hero===p.hero?v.styleAt.i:now,a=x+34,w=wide-68,half=(w-18)/2
 v.text('不在战斗中随时能换，不花钱',x+150,y+41,20,antique,'left',ui,500,0,330)
 // 换派试算: how the gear at hand would serve the kit looked at.
 const fit=slots(p).filter(t=>t&&suits(p.hero,t)===pick).length,more=waiting(p,pick).length
 v.text(['身上 '+fit+' 件更适合这一派',more?'背包里有 '+more+' 件换上更好':''].filter(Boolean).join('  ·  '),x+wide-110,y+41,20,more?jade:antique,'right',ui,500,0,wide-620)
 two.forEach((s,i)=>{
  const t=TALK[p.hero][i],X=a+i*(half+18),Y=y+92,sel=i===pick,shut=i&&lv<STYLE_LV
  const on=v.action('style'+i,s.name,X,Y,half,100,()=>{v.styleAt={hero:p.hero,i}})
  trim(g,X,Y,half,100,sel||on?gold:'#4d4233',vert(g,Y,100,sel?shade(h.color,.24):'#1c1d20','#111317'),7,sel?2.4:1.3)
  v.text(s.name,X+24,Y+32,31,sel?gold:ivory,'left',serif,600,3)
  v.text(t.job,X+half-24,Y+31,22,tint(t.job),'right',ui,600,0,half-either(170,210))
  v.text(t.use,X+24,Y+73,20,pale,'left',ui,500,0,half-180)
  v.text(shut?STYLE_LV+' 级学会':i===now?'正在使用':'',X+half-24,Y+73,20,shut?dim:jade,'right',ui,500,0,140)
 })
 // Left: what it is good for. Right: the six things it does.
 const t=TALK[p.hero][pick],kit=kitOf(h,pick),L=Math.round(w*.325),top=y+208
 let Y=top+16
 const head=(text,c=gold)=>{v.text(text,a,Y,20,c,'left',serif,600,1);Y+=26}
 head('怎么打');Y+=v.para(t.play,a,Y,L,18,ivory,24,ui,3)+14
 head('擅长',jade);t.good.slice(0,3).forEach(s=>{v.text('·  '+tr(s),a,Y,18,pale,'left',ui,400,0,L);Y+=24});Y+=9
 head('吃亏','#ff9a7a');t.bad.slice(0,2).forEach(s=>{v.text('·  '+tr(s),a,Y,18,pale,'left',ui,400,0,L);Y+=24});Y+=9
 head('装备先看');t.want.forEach(([k,why])=>{v.text(k,a,Y,19,gold,'left',ui,600,0,110);Y+=v.para(why,a+118,Y,L-118,17,pale,22,ui,3)+8})
 const X0=a+L+28,W=w-L-28,cw=(W-14)/2
 const list=[{...kit.passiveSkill,lv:1,passive:true},...kit.skills.map((s,i)=>({...s,lv:pick?Math.max(STYLE_LV,OWN_LV[i]):OWN_LV[i]})),...(kit.mastery?[{...kit.mastery,lv:MASTERY_LV}]:[])]
 list.forEach((s,i)=>{
  const X=X0+i%2*(cw+14),T=top+(i>>1)*138,known=lv>=s.lv
  v.rect(X,T,cw,130,horiz(g,X,cw,shade(h.color,.10),'#ffffff05'))
  v.artIcon(s.icon,X+10,T+12,54,known?gold:dim)
  if(!known)mark(g,'lock',X+37,T+39,22,ivory)
  v.center(s.passive?'被动':s.lv+' 级',X+37,T+84,16,known?antique:dim,0,ui,500,64)
  v.text(s.name,X+76,T+20,20,known?ivory:dim,'left',serif,600,1,cw-either(180,90))
  // English names run long: the cooldown sits under the icon there.
  if(!s.passive)english()?v.center(s.cd+'s',X+37,T+108,16,dim,0,ui,400):v.text('冷却 '+s.cd+' 秒',X+cw-10,T+20,16,dim,'right',ui,400)
  const tight=v.lines(tr(s.detail),cw-88,17,ui,500).length>4
  v.para(s.detail,X+76,T+45,cw-88,tight?15:17,pale,tight?17.5:22,ui,tight?5:4)
 })
 const why=pick&&lv<STYLE_LV?STYLE_LV+' 级学会':pick===now?'正在使用':''
 const suit=!why&&suitOf(p,pick),both=suit&&suit.some((t,i)=>t&&t.uid!==p.equip[i]),room=w-300
 if(both)v.button('styleSuit',either('换派，连同它那套装备','Switch, gear and all'),a,y+638,room*.62,70,()=>v.gear({op:'style',i:pick,gear:true}),true)
 if(both)v.button('styleGo','只换招式',a+room*.62+14,y+638,room*.38-14,70,()=>v.gear({op:'style',i:pick}))
 else v.button('styleGo',why||either('换成「'+two[pick].name+'」','Switch to '+tr(two[pick].name)),a,y+638,w-300,70,()=>v.gear({op:'style',i:pick}),true,false,!why)
 v.button('toBook','招式与等级',a+w-286,y+638,286,70,()=>v.open('skills'))
}
