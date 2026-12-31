/** 月卡 (a part of its own, see build.mjs): what it opens, what it costs and how
 * it renews. Only the iPhone shell can sell it; the web shows its state. */
import {trim,vert,ivory,antique,gold,jade,pale,dim,serif,ui,number} from './base.js'
import {LEVEL_CAP} from '../core.js'
import {canBuy,ask,hand} from '../shop.js'
import {either} from '../tongue.js'
const state={price:'',say:'',busy:false,asked:-9}
const day=t=>{const d=new Date(t);return either(d.getFullYear()+' 年 '+(d.getMonth()+1)+' 月 '+d.getDate()+' 日',d.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'}))}
/** What the card opens follows the level cap (core.js). */
const GIFTS=LEVEL_CAP<40?[
 ['主线第二卷，第六到第十章','昨天开始丢失。云海那头，有人一直在数钟'],
 ['等级上限 30，新地图坠星群岛','四个野外首领，新的悬赏和委托'],
 ['三座新副本','失钟镇、第八座钟楼、七人庭'],
 ['每个人的第五招，25 级解锁','新的装备、特效和套装']
]:[
 ['主线第二、三卷，第六到第十五章','昨天开始丢失。云海那头，有人一直在数钟'],
 ['等级上限 40，三张新地图','坠星群岛、霜钟雪岭、沉日沙海'],
 ['七座新副本','失钟镇、雪下驿站、沙漏集市，和四座团队副本'],
 ['第五招 25 级解锁，改法和天赋陆续开放','新的装备、特效和套装']
]
async function act(v,op,value){
 if(state.busy)return
 state.busy=true;state.say=op==='buy'?'正在打开 App Store…':'正在查询…'
 try{
  const r=await ask(op,value)
  if(r.cancelled)state.say=''
  else if(r.pending)state.say='这笔购买在等待批准，批准后会自动生效。'
  else if(r.error)state.say='App Store 暂时没有回应，请稍后再试。'
  else{const got=await hand(v.app,r.list);state.say=got.ok?got.until?'月卡已生效，祝你一路顺风。':'这张月卡已经到期。':got.error}
 }finally{state.busy=false}
}
export function cardPage(v){
 const {x,y}=v.shell('月卡','',1240,724),g=v.g,p=v.profile,until=p.card||0,sell=canBuy()&&!!v.app.cardTag,l=x+34,W=440,r=l+W+34,w=1240-68-W-34
 if(sell&&!state.price&&v.time-state.asked>8){state.asked=v.time;ask('price').then(q=>{state.price=q.price||''})}
 trim(g,l,y+98,W,594,'#766041','#0d1117',7)
 v.image('tale10',l+3,y+101,W-6,588,'cover',.5,.5);v.rect(l+3,y+380,W-6,309,vert(g,y+380,309,'#0a0c1200','#080c13e6','#080c13fc'))
 v.text('第二卷',l+26,y+532,22,antique,'left',serif,600,3)
 v.text('不肯放手的人',l+26,y+572,34,gold,'left',serif,700,2,W-52)
 v.para('1–20 级一直免费。月卡开放后面的旅程。',l+26,y+622,W-52,21,pale,30,ui,2)
 GIFTS.forEach(([name,line],i)=>{
  const Y=y+98+i*63;v.rect(r,Y,w,57,i%2?'#ffffff06':'#ffffff0c');v.rect(r,Y,3,57,gold)
  v.text(name,r+20,Y+19,22,ivory,'left',serif,600,.5,w-40);v.text(line,r+20,Y+42,18,pale,'left',ui,400,0,w-40)
 })
 v.text('同一个账号，手机和网页通用。到期后等级和装备都保留。',r,y+368,19,jade,'left',ui,500,0,w)
 const half=(w-12)/2
 if(until){v.text('月卡生效中',r,y+410,28,gold,'left',serif,700,2);v.text(either('本期到 '+day(until),'Paid until '+day(until)),r+w,y+410,22,ivory,'right',ui,500,0,w*.6)}
 else if(sell){v.text('月卡 · 1 个月',r,y+410,26,ivory,'left',serif,700,1);v.text(state.price?either(state.price+' / 月',state.price+' / month'):'…',r+w,y+410,28,gold,'right',number,700)}
 else v.para(canBuy()?'登录账号进入联网世界，就能在这里开通月卡。':'月卡在 iPhone 版里开通。开通后用同一个账号登录，这里马上就能用。',r,y+412,w,22,ivory,32,ui,2)
 v.button('cardRules','隐私政策',r,y+640,half,48,()=>v.app.guard('rules'))
 if(!sell)return
 if(!until)v.button('cardBuy',state.busy?'请稍候…':'开通月卡',r,y+432,w,58,()=>act(v,'buy',v.app.cardTag),true,false,!state.busy&&!!state.price)
 v.button('cardBack','恢复购买',r,y+500,half,50,()=>act(v,'restore'),false,false,!state.busy);v.button('cardManage','管理订阅',r+half+12,y+500,half,50,()=>ask('open','manage'))
 v.para(either('自动续订：确认购买时从你的 Apple 账户扣款，到期前 24 小时内自动续订一个月。不想续订，请至少提前 24 小时在“管理订阅”里取消。','Renews automatically. Your Apple Account is charged at confirmation, then every month within 24 hours before the period ends. To stop, cancel in Manage subscription at least 24 hours before.'),r,y+572,w,17,pale,either(23,21),ui,3)
 v.button('cardTerms','使用条款',r+half+12,y+640,half,48,()=>ask('open','terms'))
 if(state.say)v.text(state.say,l+26,y+668,19,gold,'left',ui,500,0,W-52)
}
