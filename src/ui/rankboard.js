/** 排行榜 (L): level, gear score, single stats and dungeon times, top 50,
 * rebuilt by the host on a fixed clock. Click a character to see their gear. */
import {ivory,antique,gold,dim,faint,pale,jade,serif,ui,number,vert,horiz,trim,mark} from './base.js'
import {line,dot,glowAt,shade} from '../ink.js'
import {tabs,room} from './armory.js'
import {heroes,clamp} from '../core.js'
import {BOARDS,boardOf,roleOf,TOP} from '../ranks.js'

const PER=15
const MEDAL=['#f3cd72','#d3d7de','#d79a68']
const hhmm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
const day=t=>{if(!t)return '早前记录';const d=new Date(t);return (d.getMonth()+1)+'月'+d.getDate()+'日'}

export const RankBoard=Base=>class extends Base {
 openRanks(){
  this.rankTab=this.rankTab||'lv';this.rankPage=0;this.rankWheel=0
  this.askRanks(true)
 }
 askRanks(force=false){
  const r=this.app.ranks,now=Date.now()
  if(!this.app.online)return
  if(force&&(!r||now-r.got>60000)||r&&now>r.next+3000&&now-(this.rankAsked||0)>10000){this.rankAsked=now;this.app.send({op:'ranks'})}
 }
 rankScroll(dy){
  this.rankWheel=(this.rankWheel||0)+dy
  if(Math.abs(this.rankWheel)<60)return
  const pages=Math.max(1,Math.ceil((this.app.ranks?.boards?.[this.rankTab]?.length||0)/PER))
  this.rankPage=Math.max(0,Math.min(pages-1,this.rankPage+(this.rankWheel>0?1:-1)));this.rankWheel=0
 }
 rankPanel(){
  if(this.app.pad)return handheldRanks(this)
  const r=this.app.ranks,net=this.app.online
  const sub=!net?'联机时开放':r?.at?'前 '+TOP+' 名  ·  每 '+Math.round(r.every/60000)+' 分钟刷新  ·  '+hhmm(r.at)+' 更新，下次 '+hhmm(r.next):'正在读取…'
  const {x,y,w,h}=this.shell('排行榜',sub,1144,690),g=this.g
  this.askRanks()
  // Categories on the left.
  const ax=x+33,lw=196
  let yy=y+104,group='';const step=Math.min(28,(h-209)/BOARDS.length)
  for(const b of BOARDS){
   if(b.group!==group){
    group=b.group
    this.text(group,ax,yy+8,13.4,dim,'left',ui,500,2)
    line(g,[ax+40,yy+8,ax+lw,yy+8],horiz(g,ax+40,lw-40,'#5a4a36','#2a2520'),.8)
    yy+=27
   }
   const on=this.action('rank-'+b.id,b.label,ax,yy-2,lw,27,()=>{this.rankTab=b.id;this.rankPage=0}),at=this.rankTab===b.id
   if(at||on)this.rect(ax,yy-2,lw,27,horiz(g,ax,lw,at?'#b9905244':'#b990521e','#b9905200'))
   if(at)this.rect(ax,yy-2,2.4,27,gold)
   this.text(b.label,ax+16,yy+11.5,15.2,at?gold:on?ivory:pale,'left',serif,600,.5,lw-60)
   const mine=r?.mine?.[b.id]
   if(mine&&mine.rank<=TOP)this.text('第 '+mine.rank,ax+lw-6,yy+11.5,12.2,at?gold:dim,'right',number,500)
   yy+=step
  }
  this.divider(ax+lw+22,y+103,560)
  // The table.
  const bx=ax+lw+46,tw=x+w-33-bx,b=boardOf(this.rankTab)
  const rows=r?.boards?.[b.id]||[]
  const pages=Math.max(1,Math.ceil(rows.length/PER))
  this.rankPage=Math.min(this.rankPage||0,pages-1)
  this.text(b.label+(b.dungeon!==undefined?(b.party?'  ·  团队副本':'  ·  单人副本'):''),bx,y+118,22,ivory,'left',serif,600,2)
  this.text(b.dungeon!==undefined?'按通关用时，从进入到击败尾王；同一队伍只记最好成绩':b.least?'竞技场三对三的胜场，对面三人都是真人时计入':b.id==='score'?'已穿戴装备的评分之和（含强化）· 只看数值大小':b.id==='lv'?'同级按经验':'角色面板上的数值，同值按装备评分',bx+tw,y+120,13,dim,'right',ui,400,0,tw-260)
  const hy=y+160,party=b.dungeon!==undefined
  const cols=party?[['名次',0],['队伍',70],['用时',tw-200],['日期',tw-90]]:[['名次',0],['角色',70],['职业',330],['等级',480],[b.id==='lv'?'装备评分':b.label,tw-10,'right']]
  for(const [t,cx,al] of cols)this.text(t,bx+cx,hy,13.2,dim,al||'left',ui,500,1)
  line(g,[bx,hy+14,bx+tw,hy+14],horiz(g,bx,tw,'#735f44','#433a30'),.98)
  const me=this.profile?.name
  if(!net)this.text('排行榜只在联机世界里统计。',bx,hy+60,16,pale)
  else if(!r)this.text('正在读取排行榜…',bx,hy+60,16,pale)
  else if(!rows.length)this.text(party?'还没有人通关这个副本。':'还没有角色上榜。',bx,hy+60,16,pale)
  const RH=29
  rows.slice(this.rankPage*PER,this.rankPage*PER+PER).forEach((row,i)=>{
   const ry=hy+24+i*RH,mine=party?row.team.some(m=>m.name===me):row.name===me
   const tip=party?{title:'第 '+row.rank+' 名  ·  '+b.show(row),line:row.at?day(row.at)+' 通关':'榜单上线前的个人最好成绩',detail:row.team.map(m=>m.name+'  ·  '+(heroes[m.hero-1]?.name||'')+' '+m.lv+' 级').join('\n')}
    :{title:row.name,line:(heroes[row.hero-1]?.name||'')+' · '+roleOf(row.hero)+' · '+row.lv+' 级',detail:'装备评分 '+row.score,note:'点击查看装备'}
   const on=this.action('rrow'+i,party?'队伍':row.name,bx,ry,tw,RH-2,party?null:()=>this.app.send({op:'rankPeek',name:row.name}),tip,!party)||party&&this.hot(bx,ry,tw,RH-2)
   if(party&&on)this.tip={...tip,x:Math.min(bx+tw,this.W-26),y:ry+RH/2}
   if(mine)this.rect(bx,ry,tw,RH-2,horiz(g,bx,tw,'#c99d5c38','#c99d5c10'))
   else if(on)this.rect(bx,ry,tw,RH-2,horiz(g,bx,tw,'#68513340','#16151200'))
   else if(i%2)this.rect(bx,ry,tw,RH-2,'#ffffff05')
   const mid=ry+RH/2-1
   if(row.rank<=3){g.beginPath();g.arc(bx+16,mid,11,0,Math.PI*2);g.fillStyle=MEDAL[row.rank-1];g.fill();g.lineWidth=1.2;g.strokeStyle='#00000066';g.stroke();this.text(row.rank,bx+16,mid+.5,13.5,'#22180f','center',number,700)}
   else this.text(row.rank,bx+16,mid,14.5,pale,'center',number,500)
   if(party){
    let tx=bx+70
    for(const m of row.team){
     this.image('face'+m.hero,tx,mid-10,20,20)
     trim(g,tx,mid-10,20,20,'#6d5a40',null,2,.8)
     this.text(m.name,tx+25,mid,14.2,m.name===me?gold:ivory,'left',serif,600,.2,92);tx+=Math.min(130,(tw-290)/Math.max(1,row.team.length))
    }
    this.text(b.show(row),bx+tw-200,mid,15.5,mine?gold:ivory,'left',number,600)
    this.text(day(row.at),bx+tw-90,mid,13.4,dim)
   }else{
    this.image('face'+row.hero,bx+70,mid-11,22,22)
    trim(g,bx+70,mid-11,22,22,'#6d5a40',null,2,.8)
    this.text(row.name,bx+101,mid,15.2,mine?gold:ivory,'left',serif,600,.3,210)
    this.text((heroes[row.hero-1]?.name||'')+' · '+roleOf(row.hero),bx+330,mid,13.4,antique,'left',ui,400,0,140)
    this.text(row.lv+' 级',bx+480,mid,14,pale,'left',number,500)
    this.text(b.id==='lv'?String(row.score):b.show(row),bx+tw-10,mid,15.5,mine?gold:ivory,'right',number,600)
   }
  })
  // My rank and paging.
  const fy=y+h-48
  line(g,[bx,fy-20,bx+tw,fy-20],horiz(g,bx,tw,'#5a4a36','#2a2520'),.8)
  if(net&&r){
   const m=r.mine?.[b.id]
   this.text('我的排名',bx,fy,14.2,dim)
   const val=m?(party?b.show({v:m.v}):b.id==='lv'?Math.floor(m.v/1e9)+' 级':b.show({v:m.v})):''
   this.text((party?'':'「'+(me||'')+'」  ')+(m?'第 '+m.rank+' 名   ·   '+val+(m.rank>TOP?'   ·   未进前 '+TOP:''):party?'还没有通关记录':b.least?'还没有胜场':'下次刷新后上榜'),bx+74,fy,15,m&&m.rank<=TOP?gold:pale,'left',ui,500,0,tw-300)
  }
  if(pages>1){
   const px=bx+tw-196
   this.button('rprev','上一页',px,fy-17,72,32,()=>this.rankPage=Math.max(0,this.rankPage-1),false,false,this.rankPage>0)
   this.center((this.rankPage+1)+' / '+pages,px+98,fy,14.5,pale,.5,number,500)
   this.button('rnext','下一页',px+124,fy-17,72,32,()=>this.rankPage=Math.min(pages-1,this.rankPage+1),false,false,this.rankPage<pages-1)
  }
 }
}

/** Phone: categories on the left, a podium for the first three, my own line
 * always in sight at the bottom. */
const GROUPS=[...new Set(BOARDS.map(b=>b.group))],SHOW=6
function handheldRanks(v){
 const W0=1280+room(v),{x,y}=v.shell('排行榜','',W0,748),g=v.g,a=x+30,L=348,b=a+L+34,w=W0-L-94
 const r=v.app.ranks,board=boardOf(v.rankTab),rows=r?.boards?.[board.id]||[],party=board.dungeon!==undefined
 const pages=Math.max(1,Math.ceil(rows.length/SHOW)),me=v.profile?.name
 v.rankPage=clamp(v.rankPage,0,pages-1)
 v.askRanks()
 if(r?.at)v.text(hhmm(r.at)+' 更新',x+W0-84,y+41,21,dim,'right')
 const pick=id=>{v.rankTab=id;v.rankPage=0}
 tabs(v,'rankGroup',GROUPS,GROUPS.indexOf(board.group),a,y+88,L,i=>pick(BOARDS.find(q=>q.group===GROUPS[i]).id),58)
 const list=BOARDS.filter(q=>q.group===board.group),two=list.length>6,cw=two?(L-10)/2:L,ch=two?80:Math.min(86,Math.floor(552/list.length)-10)
 list.forEach((q,i)=>{
  const X=a+(two?i%2*(cw+10):0),Y=y+162+(two?i>>1:i)*(ch+10),on=q===board,mine=r?.mine?.[q.id]
  v.action('rank-'+q.id,q.label,X,Y,cw,ch,()=>pick(q.id))
  trim(g,X,Y,cw,ch,on?gold:'#4d4233',on?horiz(g,X,cw,'#5b422b','#2b211a'):'#0d0f1399',5,on?1.8:1.1)
  v.text(q.label,X+16,Y+(two?28:ch/2+1),two?23:26,on?gold:ivory,'left',serif,600,.5,cw-28)
  const s=mine&&mine.rank<=TOP?'第 '+mine.rank+' 名':'未上榜'
  if(two)v.text(s,X+16,Y+57,20,mine&&mine.rank<=TOP?jade:dim);else v.text(s,X+cw-16,Y+ch/2+1,21,mine&&mine.rank<=TOP?jade:dim,'right')
 })
 v.divider(b-18,y+98,616)
 if(!rows.length){mark(g,'trophy',b+w/2,y+320,90,'#6d5a40',1);v.center(!v.app.online?'联机后可以查看排行榜':!r?'正在读取榜单':party?'还没有人通关这个副本':'还没有角色上榜',b+w/2,y+412,25,dim,1)}
 const look=name=>()=>v.app.send({op:'rankPeek',name})
 let from=v.rankPage*SHOW,Y=y+98
 if(!party&&!v.rankPage&&rows.length>=3){
  // Second, first, third, the winner standing higher.
  const pw=(w-24)/3
  ;[1,0,2].forEach((k,i)=>{
   const row=rows[k],first=!k,h=first?272:236,X=b+i*(pw+12),T=y+98+272-h,c=MEDAL[k],n=first?116:92,mid=X+pw/2
   v.action('rrow'+k,row.name,X,T,pw,h,look(row.name))
   trim(g,X,T,pw,h,row.name===me?jade:shade(c,.7),vert(g,T,h,shade(c,.27),'#0e1014'),7,first?2.2:1.5)
   glowAt(g,c,mid,T+20+n/2,n,.28)
   v.artIcon('face'+row.hero,mid-n/2,T+20,n,c)
   dot(g,mid-n/2+4,T+26,19,'#15100b');dot(g,mid-n/2+4,T+26,16,c);v.text(row.rank,mid-n/2+4,T+27,21,'#22180f','center',number,700)
   v.center(row.name,mid,T+n+44,first?28:25,row.name===me?jade:ivory,0,serif,600,pw-20)
   v.center(heroes[row.hero-1]?.name+(board.id==='lv'?'':'  ·  '+row.lv+' 级'),mid,T+n+76,21,antique,0,ui,500,pw-20)
   v.center(board.show(row),mid,T+n+110,first?30:26,c,0,number,700,pw-20)
  })
  from=3;Y=y+386
 }
 rows.slice(from,(v.rankPage+1)*SHOW).forEach((row,j)=>{
  const h=party?86:from===3?70:80,T=Y+j*(h+6),mid=T+h/2,i=from+j,team=party?row.team:[row],mine=team.some(m=>m.name===me)
  v.rect(b,T,w,h,mine?horiz(g,b,w,'#3f6b5766','#3f6b571a'):j%2?'#ffffff06':'#ffffff0e')
  if(row.rank<=3){dot(g,b+34,mid,19,MEDAL[row.rank-1]);v.text(row.rank,b+34,mid+1,23,'#22180f','center',number,700)}
  else v.text(row.rank,b+34,mid+1,25,pale,'center',number,600)
  const n=h-16
  team.forEach((m,k)=>{
   const X=b+72+k*(n+8)
   v.artIcon('face'+m.hero,X,T+8,n,m.name===me?jade:antique)
   if(party)v.action('member'+i+'-'+k,m.name,X-3,T,n+6,h,look(m.name))
  })
  if(!party){
   v.action('rrow'+i,row.name,b,T,w,h,look(row.name))
   v.text(row.name,b+86+n,mid+1,25,mine?jade:ivory,'left',serif,600,.5,w*.27)
   v.text(heroes[row.hero-1]?.name+'  ·  '+roleOf(row.hero),b+w*.45,mid+1,21,antique,'left',ui,500,0,w*.32)
  }else if(team.length===1)v.text(team[0].name,b+86+n,mid+1,25,mine?jade:ivory,'left',serif,600,.5,w*.4)
  if(party)v.text(day(row.at),b+w-150,mid+1,21,dim,'right')
  v.text(board.show(row),b+w-18,mid+1,26,mine?jade:gold,'right',number,600)
 })
 const T=y+650,mine=r?.mine?.[board.id]
 trim(g,b,T,pages>1?w-316:w,66,'#6d8f7c','#1a2a2499',5,1.2)
 v.text('我的排名',b+20,T+34,23,antique)
 v.text(mine?mine.rank<=TOP?'第 '+mine.rank+' 名':'前 '+TOP+' 名以外':party?'还没有通关':board.least?'还没有胜场':'下次刷新后上榜',b+136,T+34,25,mine?jade:dim,'left',ui,600)
 if(mine)v.text(board.id==='lv'?Math.floor(mine.v/1e9)+' 级':board.show({v:mine.v}),b+(pages>1?w-316:w)-18,T+34,25,ivory,'right',number,600)
 if(pages>1){
  v.button('rankPrev','‹',b+w-300,T,92,66,()=>v.rankPage--,false,false,v.rankPage>0)
  v.center((v.rankPage+1)+' / '+pages,b+w-150,T+34,25,ivory,0,number)
  v.button('rankNext','›',b+w-92,T,92,66,()=>v.rankPage++,false,false,v.rankPage+1<pages)
 }
}
