/** 排行榜 (L): level, gear score, single stats and dungeon times, top 50,
 * rebuilt by the host on a fixed clock. Click a character to see their gear. */
import {ivory,antique,gold,dim,faint,pale,jade,serif,ui,number,vert,horiz,trim} from './base.js'
import {line} from '../ink.js'
import {heroes} from '../core.js'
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
  let yy=y+104,group=''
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
   yy+=28
  }
  this.divider(ax+lw+22,y+103,560)
  // The table.
  const bx=ax+lw+46,tw=x+w-33-bx,b=boardOf(this.rankTab)
  const rows=r?.boards?.[b.id]||[]
  const pages=Math.max(1,Math.ceil(rows.length/PER))
  this.rankPage=Math.min(this.rankPage||0,pages-1)
  this.text(b.label+(b.dungeon!==undefined?(b.party?'  ·  团队副本':'  ·  单人副本'):''),bx,y+118,22,ivory,'left',serif,600,2)
  this.text(b.dungeon!==undefined?'按通关用时，从进入到击败尾王；同一队伍只记最好成绩':b.id==='score'?'已穿戴装备的评分之和（含强化）· 只看数值大小':b.id==='lv'?'同级按经验':'角色面板上的数值，同值按装备评分',bx+tw,y+120,13,dim,'right',ui,400,0,tw-260)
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
   this.text((party?'':'「'+(me||'')+'」  ')+(m?'第 '+m.rank+' 名   ·   '+val+(m.rank>TOP?'   ·   未进前 '+TOP:''):party?'还没有通关记录':'下次刷新后上榜'),bx+74,fy,15,m&&m.rank<=TOP?gold:pale,'left',ui,500,0,tw-300)
  }
  if(pages>1){
   const px=bx+tw-196
   this.button('rprev','上一页',px,fy-17,72,32,()=>this.rankPage=Math.max(0,this.rankPage-1),false,false,this.rankPage>0)
   this.center((this.rankPage+1)+' / '+pages,px+98,fy,14.5,pale,.5,number,500)
   this.button('rnext','下一页',px+124,fy-17,72,32,()=>this.rankPage=Math.min(pages-1,this.rankPage+1),false,false,this.rankPage<pages-1)
  }
 }
}

function handheldRanks(v){
 const {x,y}=v.shell('排行榜','',1280,748),a=x+36,b=x+494
 const r=v.app.ranks,board=boardOf(v.rankTab),rows=r?.boards?.[board.id]||[]
 const pages=Math.max(1,Math.ceil(rows.length/7)),party=board.dungeon!==undefined
 v.rankPage=Math.max(0,Math.min(pages-1,v.rankPage))
 v.askRanks()
 if(r?.at)v.text('更新于  '+hhmm(r.at),x+278,y+42,22,antique)
 v.divider(b-27,y+106,601)
 BOARDS.forEach((item,i)=>{
  const X=a+(i%2)*210,Y=y+106+Math.floor(i/2)*68
  v.button('rank-'+item.id,item.label,X,Y,197,59,()=>{v.rankTab=item.id;v.rankPage=0},false,item===board)
 })
 v.text(board.label,b,y+131,27,gold,'left',serif,600)
 const mine=r?.mine?.[board.id]
 v.text(mine?'我的排名   '+mine.rank:'未上榜',b+746,y+131,22,antique,'right')
 if(!rows.length)v.center(!r?'正在读取榜单':'暂无上榜记录',b+360,y+390,25,dim)
 rows.slice(v.rankPage*7,v.rankPage*7+7).forEach((row,i)=>{
  const Y=y+174+i*64
  v.rect(b,Y,746,60,i%2?'#090a0e99':'#362f2661')
  v.text(row.rank,b+29,Y+30,25,MEDAL[row.rank-1]||pale,'center',number,600)
  const members=party?row.team:[row]
  members.forEach((m,j)=>{
   const X=b+70+j*68
   v.artIcon('face'+m.hero,X,Y+2,56)
   if(party)v.action('member'+i+'-'+j,m.name,X-3,Y,64,60,()=>v.app.send({op:'rankPeek',name:m.name}))
  })
  if(!party){
   v.action('rrow'+i,row.name,b,Y,746,60,()=>v.app.send({op:'rankPeek',name:row.name}))
   v.text(row.name,b+143,Y+30,23,ivory,'left',ui,600,0,219)
   v.text(heroes[row.hero-1]?.name+'  ·  '+roleOf(row.hero),b+385,Y+30,21,antique,'left',ui,500,0,195)
  }
  v.text(board.show(row),b+732,Y+31,24,jade,'right',number,600)
 })
 v.button('rankPrev','上一页',b,y+648,201,66,()=>v.rankPage--,false,false,v.rankPage>0)
 v.center((v.rankPage+1)+' / '+pages,b+372,y+680,26,ivory,0,number)
 v.button('rankNext','下一页',b+545,y+648,201,66,()=>v.rankPage++,false,false,v.rankPage+1<pages)
}
