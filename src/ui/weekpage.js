/** 本周钟令: this week's rule, its two dungeons and the tower, with the boards
 * of the week. Reached from 今日活动; a part of beyond.js. */
import {level} from '../loot.js'
import {dungeons,dungeonIds,isRaid,code} from '../core.js'
import {levels,routes} from '../world.js'
import {TOWER,TRIAL_LV} from '../trial-calendar.js'
import {decreeNow,decreeOf,decreePay,weekDone,climbOf,DECREE_LV,WEEKLY} from '../decree.js'
import {clock} from '../ranks.js'
import {cardGate} from './nightdoor.js'
import {glowAt,arc,line,shade} from '../ink.js'
import {trim,vert,horiz,score,mark,ivory,antique,gold,jade,danger,pale,dim,serif,ui,number} from './base.js'

const MEDAL=['#f3cd72','#d3d7de','#d79a68']
const rest=ms=>{const h=Math.max(1,Math.ceil(ms/36e5));return h>=24?Math.floor(h/24)+' 天 '+h%24+' 小时':h+' 小时'}
const names=t=>t.map(m=>m.name).join('、')+(t[0]?.ai?' + AI':'')
export function weekPage(v){
 const {x,y}=v.shell('本周钟令','',1240,724),g=v.g,p=v.profile,lv=level(p),now=Date.now(),d=decreeNow(now),{law}=d
 const mine=weekDone(p,d.week),climb=climbOf(p,d.week),pay=decreePay(lv),all=v.app.ranks?.week?.week===d.week?v.app.ranks.week:null
 v.askRanks()
 v.text('还有 '+rest(d.ends-now)+'换下一条   ·   下周「'+decreeOf(d.week+1).law.name+'」',x+1112,y+41,21,dim,'right',ui,500,0,620)
 // The rule itself.
 const X=x+34,W=1172
 trim(g,X,y+92,W,120,shade(law.c,.55),horiz(g,X,W,shade(law.c,.2),'#12141a'),7,1.4)
 glowAt(g,law.c,X+66,y+152,74,.34,60)
 g.save();g.translate(X+66,y+152)
 for(const [r,w] of [[42,1.6],[34,.8]])arc(g,r,shade(law.c,.8),w)
 for(let i=0;i<12;i++){line(g,[0,-42,0,i%3?-37:-31],shade(law.c,.75),i%3?1.4:2.6);g.rotate(Math.PI/6)}
 g.restore();mark(g,'bell',X+66,y+152,40,ivory,1.6)
 v.text(law.name,X+134,y+130,38,ivory,'left',serif,600,3,180)
 v.text(law.text,X+134,y+177,23,pale,'left',ui,500,0,W-160)
 v.text('在这两座副本和回响之塔里生效，所有人都一样',X+W-22,y+128,21,antique,'right',ui,500,0,W-370)
 const card=(i,id,title,sub,need,mineText,note,rows,last,show,go)=>{
  const w=380,cx=X+i*(w+16),Y=y+226,h=458,ok=lv>=need
  trim(g,cx,Y,w,h,'#6e5838','#0d1117',6,1.3)
  v.image('map'+code(id===TOWER?TOWER:routes[id].at(-1)),cx+3,Y+3,w-6,108,'cover',.5,.42);v.rect(cx+3,Y+30,w-6,81,vert(g,Y+30,81,'#0a0c1100','#0a0c11f4'))
  v.text(title,cx+16,Y+88,28,ivory,'left',serif,600,1,w-130);v.text(sub,cx+w-16,Y+88,20,ok?gold:danger,'right',ui,500,0,120)
  v.text(mineText,cx+16,Y+134,22,mineText.includes('还没')?dim:gold,'left',ui,600,0,w-32)
  v.text(note,cx+16,Y+164,20,note.startsWith('本周')?jade:pale,'left',ui,500,0,w-32)
  score(g,cx+16,Y+184,w-32)
  const list=rows?.slice(0,5)||[]
  if(!list.length)v.text(v.app.online?'榜上还空着，第一名等你来写':'联机后可以看到本周排行',cx+w/2,Y+278,21,dim,'center',ui,500,0,w-32)
  list.forEach((r,j)=>{
   const ry=Y+208+j*31,me=r.team.some(m=>m.name===p.name)
   if(me)v.rect(cx+10,ry-15,w-20,30,'#c99d5c2e')
   v.text(r.rank,cx+28,ry,20,MEDAL[r.rank-1]||pale,'center',number,700)
   v.text(names(r.team),cx+50,ry,20,me?gold:ivory,'left',ui,500,0,w-150,true);v.text(show(r),cx+w-16,ry,20,me?gold:pale,'right',number,600)
  })
  v.text(last?'上周第一   '+names(last.team)+'   '+clock(last.v):'',cx+16,Y+367,19,antique,'left',ui,500,0,w-32)
  if(!cardGate(v,need,cx+14,Y+384,w-28,62))v.button('week'+i,ok?'前往':need+' 级开启',cx+14,Y+384,w-28,62,go,ok,false,ok)
 }
 const dun=(i,id,bit)=>{
  const raid=isRaid(dungeonIds.indexOf(id)),need=Math.max(DECREE_LV,levels[id]),t=mine[bit],r=all?.mine?.[raid?'raid':'solo'],got=mine[3]&bit
  card(i,id,dungeons[dungeonIds.indexOf(id)].name,(raid?'团队':'单人')+' · '+need+' 级',need,t?'我的本周最快   '+clock(t)+(r?'   ·   第 '+r.rank+' 名':''):'还没有本周成绩',
   got?'本周首通奖励已领':'首通   '+pay.gold+' 金 · '+pay.dust+' 星尘 · 强化石 ×'+pay.forge,all?.[raid?'raid':'solo'],all?.last?.[raid?'raid':'solo'],r=>clock(r.v),
   ()=>{v.partyAt=id;(v.echoAt??={})[id]=WEEKLY;v.open('party')})
 }
 dun(0,d.solo,1);dun(1,d.raid,2)
 card(2,TOWER,'回响之塔',TRIAL_LV+' 级',TRIAL_LV,climb[1]?'我的本周最高   第 '+climb[1]+' 层'+(all?.mine?.tower?'   ·   第 '+all.mine.tower.rank+' 名':''):'还没有本周成绩',
  '层数相同，用时少的在前',all?.tower,null,r=>'第 '+r.v+' 层',()=>v.open('night'))
 v.text(mine[3]&4?'两座副本都走完了，本周的装备已经领过。':'两座副本都走完一次，再得一件史诗或传说装备。单人榜只算独自进去的成绩，团队榜带 AI 队友也算。',X+W/2,y+701,20,mine[3]&4?jade:antique,'center',ui,500,0,W)
}
