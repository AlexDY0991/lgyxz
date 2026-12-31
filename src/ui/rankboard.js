import {either} from '../tongue.js'
/** 排行榜 (L): level, gear score, single stats and dungeon times, top 50,
 * rebuilt by the host on a fixed clock. Click a character to see their gear.
 * A part of its own that arrives when first opened (see build.mjs); what the
 * first screen already carries comes in as `kit` from rankdoor.js. */
const MEDAL=['#f3cd72','#d3d7de','#d79a68']
const hhmm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}

/** Categories on the left, a podium for the first three, my own line always in
 * sight at the bottom. A dungeon has one entry; whom one went with is chosen on
 * the right. */
const WITH=[['d','组队'],['solo','单人'],['ai','AI 队友']]
export function rankPage(v,kit){
 const {PER:SHOW,ivory,antique,gold,dim,pale,jade,serif,ui,number,vert,horiz,trim,mark,dot,glowAt,shade,tabs,room,heroes,clamp,BOARDS,boardOf,roleOf,TOP}=kit,GROUPS=[...new Set(BOARDS.map(b=>b.group))]
 const W0=1280+room(v),{x,y}=v.shell('排行榜','',W0,748),g=v.g,a=x+30,L=392,b=a+L+34,w=W0-L-94
 const r=v.app.ranks,board=boardOf(v.rankTab),rows=r?.boards?.[board.id]||[],party=board.dungeon!==undefined,ways=party?WITH.map(([k,s])=>[boardOf(k+board.dungeon),s]).filter(q=>q[0]):[]
 const pages=Math.max(1,Math.ceil(rows.length/SHOW)),me=v.profile?.name
 v.rankPage=clamp(v.rankPage,0,pages-1)
 v.askRanks()
 if(r?.at)v.text(hhmm(r.at)+' 更新',x+W0-84,y+41,21,dim,'right')
 const pick=id=>{v.rankTab=id;v.rankPage=0}
 tabs(v,'rankGroup',GROUPS.map((q,i)=>either(q,['Overall','Stats','Runs'][i])),GROUPS.indexOf(board.group),a,y+88,L,i=>pick(BOARDS.find(q=>q.group===GROUPS[i]).id),58)
 const list=BOARDS.filter(q=>q.group===board.group&&!q.solo&&!q.ai),two=list.length>6,cw=two?(L-10)/2:L,ch=two?80:86,best=q=>Math.min(...(q.dungeon===undefined?[q.id]:WITH.map(k=>k[0]+q.dungeon)).map(id=>r?.mine?.[id]?.rank||1e9))
 list.forEach((q,i)=>{
  const X=a+(two?i%2*(cw+10):0),Y=y+162+(two?i>>1:i)*(ch+10),on=q===board||party&&q.dungeon===board.dungeon,rank=best(q),up=rank<=TOP
  v.action('rank-'+q.id,q.label,X,Y,cw,ch,()=>pick(q.id))
  trim(g,X,Y,cw,ch,on?gold:'#4d4233',on?horiz(g,X,cw,'#5b422b','#2b211a'):'#0d0f1399',5,on?1.8:1.1)
  v.text(q.label,X+(two?12:16),Y+(two&&up?28:ch/2+1),two?23:26,on?gold:ivory,'left',two?either(serif,ui):serif,600,.5,cw-(two?20:up?128:28))
  if(up)v.text('第 '+rank+' 名',two?X+12:X+cw-16,Y+(two?57:ch/2+1),21,jade,two?'left':'right')
 })
 v.divider(b-18,y+98,616)
 if(!rows.length){mark(g,'trophy',b+w/2,y+320,90,'#6d5a40',1);v.center(!v.app.online?'联机后可以查看排行榜':!r?'正在读取榜单':party?'还没有人通关这个副本':'还没有角色上榜',b+w/2,y+412,25,dim,1)}
 const look=name=>()=>v.app.send({op:'rankPeek',name})
 let from=v.rankPage*SHOW,Y=y+98
 if(ways.length>1){tabs(v,'rankWay',ways.map(q=>q[1]),ways.findIndex(q=>q[0]===board),b,y+88,Math.min(w,ways.length*190),i=>pick(ways[i][0].id),58);Y=y+162}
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
  const h=ways.length>1?74:party?84:from===3?70:80,T=Y+j*(h+6),mid=T+h/2,i=from+j,team=party?row.team:[row],mine=team.some(m=>m.name===me)
  v.rect(b,T,w,h,mine?horiz(g,b,w,'#3f6b5766','#3f6b571a'):j%2?'#ffffff06':'#ffffff0e')
  if(row.rank<=3){dot(g,b+34,mid,19,MEDAL[row.rank-1]);v.text(row.rank,b+34,mid+1,23,'#22180f','center',number,700)}
  else v.text(row.rank,b+34,mid+1,25,pale,'center',number,600)
  const n=h-16
  team.forEach((m,k)=>{
   const X=b+72+k*(n+8)
   v.artIcon('face'+m.hero,X,T+8,n,m.name===me?jade:antique)
   if(party)v.action('member'+i+'-'+k,m.name,X-3,T,n+6,h,look(m.name),{title:m.name,line:heroes[m.hero-1]?.name+' · '+m.lv+' 级'})
  })
  if(!party){
   v.action('rrow'+i,row.name,b,T,w,h,look(row.name))
   v.text(row.name,b+86+n,mid+1,25,mine?jade:ivory,'left',serif,600,.5,w*.27)
   v.text(heroes[row.hero-1]?.name+'  ·  '+roleOf(row.hero),b+w*.48,mid+1,21,antique,'left',ui,500,0,w*.3)
  }else{const X=b+80+team.length*(n+8);v.text(team[0].name,X,mid+1,25,mine?jade:ivory,'left',serif,600,.5,b+w-130-X)}
  v.text(board.show(row),b+w-18,mid+1,26,mine?jade:gold,'right',number,600)
 })
 const T=y+650,mine=r?.mine?.[board.id]
 trim(g,b,T,pages>1?w-316:w,66,'#6d8f7c','#1a2a2499',5,1.2)
 v.text('我的排名',b+20,T+34,23,antique)
 v.text(mine?mine.rank<=TOP?'第 '+mine.rank+' 名':'前 '+TOP+' 名以外':party?'还没有通关':board.none?board.none:'下次刷新后上榜',b+136,T+34,25,mine?jade:dim,'left',ui,600)
 if(mine)v.text(board.id==='lv'?Math.floor(mine.v/1e9)+' 级':board.show({v:mine.v}),b+(pages>1?w-316:w)-18,T+34,25,ivory,'right',number,600)
 if(pages>1){
  v.button('rankPrev','‹',b+w-300,T,92,66,()=>v.rankPage--,false,false,v.rankPage>0)
  v.center((v.rankPage+1)+' / '+pages,b+w-150,T+34,25,ivory,0,number)
  v.button('rankNext','›',b+w-92,T,92,66,()=>v.rankPage++,false,false,v.rankPage+1<pages)
 }
}
