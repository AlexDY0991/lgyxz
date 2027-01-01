/** 钱掌柜 · 无人认领. Hundreds of stolen yesterdays are stacked in the port's
 * warehouse and they talk in their sleep. Three go home, by ear: the nearer
 * the owner, the faster the bell. Then somebody comes at night and steals
 * nothing. Who he is, nobody here knows, and nothing here may say. */
import {port,wave,reach} from './kit.js'
import {dst,S} from '../core.js'
const NIGHT=[.44,.52,.84]
/** The bells of the yard, small to large, as they stand once he has been. */
const ROWS=[];for(let r=0;r<3;r++)for(let i=0;i<6;i++)ROWS.push([346+i*17+r*5,330+r*15])
const yard=e=>ROWS.map(([x,y],i)=>e.hang(x,y,{h:0,size:.62+i*.02,lit:.25,swing:0}))
/** Every bell for itself, now this one, now that one. */
const mutter=(e,bells,rate=.5)=>{let next=e.time;return ()=>{if(e.time<next)return;next=e.time+rate;const i=Math.floor(e.rng()*bells.length),b=bells[i];bells.forEach(q=>{q.swing=0;q.lit=.25});b.swing=1;b.lit=.9;e.toll({x:b.x,y:b.y-6},8+i%6,16)}}
function* awake(e){
 port(e,{x:352,y:382,a:3.6},12,NIGHT);e.extra('npc4',{x:318,y:318,name:'钱掌柜',c:'#d9c39a'});const bells=yard(e);e.each=mutter(e,bells)
 e.look(356,346,1.45,0);e.fade(0,1.5);yield .8;e.title('无人认领','港口的人 · 钱掌柜',3);yield 3.1
 yield e.say(['banker','几百口小钟，往我这儿一放，你们倒是痛快。'],['banker','它们夜里说梦话！三天了，我一眼没合！'],['me','说什么了？'],['banker','这口哎哟哎哟。这口一直吐。这口，笑了一晚上。'],['me','这三口我送。'],['banker','送！少一口，是一口。'])
 e.look(undefined,.8);e.quiet=false
}
const HOMES=[
 {who:['npc1',206,396,'老铁','#e0a070'],at:[224,408],hint:'哎哟哎哟的那口',foes:[[300,392,['hawker',-50,0],['buyer',20,34]]],
  say:[['smith','谁喊哎哟？……大点声，我左耳聋。'],['note','（钟里有人挨了一巴掌。很响。）'],['smith','……我师父。'],['smith','他就打过我那一回。我把手伸炉子里去了。'],['me','疼不疼？'],['smith','不记得了。光记得他的手，抖得比我厉害。']]},
 {who:['npc6',598,362,'云帆船长','#ff9b7a'],at:[586,372],hint:'一直吐的那口',foes:[[420,384,['hawker',-44,-20],['buyer',50,10],['hawker',10,30]]],
  say:[['captain','谁晕船？我船上没人晕船。'],['note','（钟里的人吐得更厉害了。）'],['captain','……小点声！船员还没睡呢。'],['me','头一回出海？'],['captain','吐了三天。第四天早上一抬头，一条鲸，从帆上头过去。'],['captain','就为那一眼。三十年了。']]},
 {who:['npc8',470,268,'陈九','#a9c99a'],at:[462,290],hint:'笑了一晚上的那口',foes:[[452,352,['buyer',-50,0],['hawker',40,-12],['buyer',24,34]]]}
]
const TOLL=[9,10,12]
function* deliver(e){
 const g=e.g,p=e.actor
 for(const [n,h] of HOMES.entries()){
  const [art,x,y,name,c]=h.who,man=e.extra(art,{x,y,name:'',c}),[tx,ty]=h.at,far=dst(p,{x:tx,y:ty}),mine=e.hang(p.x,p.y-30,{h:0,size:.8,lit:.5,swing:1});let next=0,near=0
  e.title(h.hint,n?'':'离主人越近，它响得越急',n?2.4:4,true);e.goal('听着钟，找它的主人',(n+1)+' / 3')
  // No marker on the map: the bell itself is the way.
  e.each=()=>{
   mine.x=p.x+11;mine.y=p.y-20;near=Math.max(0,1-dst(p,{x:tx,y:ty})/Math.max(200,far));mine.lit=.25+.75*near;e.meter('它认得路',near,'#ffcf73')
   if(e.time>next&&!e.lines){next=e.time+1.5-1.2*near;e.toll({x:p.x,y:p.y-12},TOLL[n],14+30*near)}
  }
  for(const [fx,fy,...list] of h.foes){
   e.way={x:fx,y:fy};yield ()=>e.near(fx,fy,86)||e.near(tx,ty,40);e.way=null;e.goal('抢钟的影子','它们想把钟要回去');yield* wave(e,list.map(([k,dx,dy])=>[k,dx,dy,{name:'收昨天的影子',hits:3}]),{x:fx,y:fy})
  }
  e.goal('听着钟，找它的主人',(n+1)+' / 3');yield reach(e,tx,ty,32);e.each=null;e.meter('它认得路');e.goal();man.name=name;e.quiet=true;g.fx('nova',man,{c:'#ffcf73',r:54,flash:.4});e.toll(man,TOLL[n],60);e.look(man.x+8,man.y+6,1.6,.7);yield .8
  e.bells=e.bells.filter(b=>b!==mine)
  if(h.say)yield e.say(...h.say)
  else{
   yield e.say(['watch','嘘！别让我媳妇听见！'],['watch','成亲那天的事，我一点都想不起来。她一问，我就说我值班。'],['note','（钟里好多人在笑。雨下得很大。）'],['watch','……下雨。那天下雨！'])
   const wife=e.extra('npcaunt',{x:500,y:300,name:'周嫂',c:'#8fb0e0'});e.go(wife,[[486,282]],40);yield .9
   yield e.say(['aunt','大半夜的，你跟谁嚷呢？'],['watch','咱们成亲那天，下雨。'],['note','（周嫂愣住了。）'],['aunt','……你鞋还穿反了。'])
  }
  if(n<2){e.look(undefined,.6);e.quiet=false}
 }
 e.fade(1,1);yield 1.1
}
const LAST={x:452,y:392}
function* guest(e){
 port(e,{x:352,y:382,a:3.6},12,NIGHT);const keeper=e.extra('npc4',{x:318,y:318,name:'钱掌柜',c:'#d9c39a'}),bells=yard(e),g=e.g,p=e.actor
 const empty=e.hang(LAST.x,LAST.y,{h:0,size:1.05,lit:0,swing:0})
 e.look(356,346,1.45,0);e.fade(0,1);yield 1
 yield e.say(['banker','昨晚进贼了。'],['me','丢什么了？'],['banker','一口没丢！全擦亮了！还从小到大给我排好了！'],['banker','……这算什么贼？'],['me','今晚我陪您等。'])
 e.look(undefined,.6);e.quiet=false;e.goal('躲到墙根底下','灯一灭，他就来',366,402);yield reach(e,366,402,26);e.goal();e.quiet=true
 for(const b of e.lamps)b.lit=false;e.tone(.3,.37,.66);keeper.x=-900;e.look(452,346,1.15,1.4);yield 1.8
 // He comes in from the sea side and goes from bell to bell.
 const v=e.still('hood',560,404,{name:'',scale:1});v.goal={x:446,y:352};const walk=()=>{const d=dst(v,v.goal);v.speed=d>3?40:0;if(d>3){const a=Math.atan2(v.goal.x-v.x,(v.goal.y-v.y)/S);v.a=a;v.x+=Math.sin(a)*1.25;v.y+=Math.cos(a)*1.25*S}}
 e.each=walk;yield ()=>dst(v,v.goal)<5
 for(const i of [5,11]){const b=bells[i];b.lit=1;b.swing=.4;e.toll({x:b.x,y:b.y-6},9+i%4,22);yield 1}
 yield e.say(['note','（他拿起一口钟，贴着耳朵听。）'],['note','（听完，他说了一个名字。太轻了，没听清。）'],['note','（他把钟擦干净，放回原处，拿起下一口。）'])
 v.goal={x:LAST.x+12,y:LAST.y-8};yield ()=>dst(v,v.goal)<5;v.a=Math.PI*1.2;yield .8
 yield e.say(['note','（最后一口是空的。里头什么都没有。）'],['note','（这一口，他听得最久。）'])
 e.look(undefined,.8);e.quiet=false;e.goal('他还没发现你','');yield e.choose([[{x:392,y:404},'“您找谁？”'],[{x:360,y:420},'不出声'],[{x:424,y:412},'轻轻敲一下钟']]);e.goal();e.quiet=true;e.look(474,372,1.3,.7)
 if(e.picked===2)e.toll(p,12,60)
 yield .9;yield e.say(...[[['note','（他没有回头。）'],['none','……不是这个。']],[['none','……不是这个。'],['note','（不知道他是不是在跟你说话。）']],[['note','（他一下子转过来。等那一声响完，他又低下头。）'],['none','……也不是这个。']]][e.picked])
 const went=e.tread([[460,392],[500,396],[544,400],[580,378],[606,360]],{gap:12,size:1,lit:.8,c:'#9fc4ff',wander:3});e.each=null
 g.fx('smoke',v,{c:'#35405f',r:46});g.mobs=g.mobs.filter(q=>q!==v);yield .8
 // The market's own people have followed the sound of so many bells.
 for(const b of e.lamps)b.lit=true;e.tone(...NIGHT);Object.assign(keeper,{x:330,y:318});e.look(undefined,.7);e.quiet=false
 let left=1;const from=e.time,LONG=24;let next=0,n=0;e.goal('守住这些钟','别让影子碰到',392,352);e.bark('banker','我的仓库！按口赔！',2.6)
 const mid={x:392,y:352}
 yield ()=>{
  const t=e.time-from;e.meter('剩下的钟',left,'#ffcf73');e.meter('天快亮了',t/LONG,'#8fd0d8')
  if(e.time>next&&t<LONG-5){next=e.time+4;for(const [x,y] of [[[520,404],[300,404]],[[430,436],[250,372]],[[590,366],[360,430]]][n++%3])e.runner(n%2?'hawker':'buyer',x,y,mid,{pace:42,hits:2.3,name:'收昨天的影子',reached:q=>{q.grabs=true}})}
  for(const q of g.mobs)if(q.grabs&&!q.dead&&dst(q,mid)<44)left=Math.max(.1,left-.0011)
  return t>=LONG
 }
 e.meter('剩下的钟');e.meter('天快亮了');for(const q of [...g.mobs])g.fx('smoke',q,{c:'#35203a',r:30});g.mobs=[];g.threats=[];e.goal();yield .8
 e.goal('跟着湿脚印走','',606,362);yield reach(e,602,364,32);e.goal();e.quiet=true;e.look(610,352,1.5,.8);yield .9
 yield e.say(['note','（湿脚印一直走到栈桥尽头，就没有了。）'],['note','（外面是海。）']);e.fade(1,1);yield 1.1;went.length=0
}
function* ledger(e){
 port(e,{x:352,y:366,a:3.8},12,[.84,.8,.9]);e.extra('npc4',{x:322,y:322,name:'钱掌柜',c:'#d9c39a'});yard(e);e.look(344,346,1.6,0);e.fade(0,1);yield 1;const pic='talkBells'
 yield e.say(['banker','这贼，擦得比我干净。',{pic}],['me','那口空的呢？',{pic}],['banker','没法记账。里头没东西，写谁的？',{pic}],['note','（他写下“无人认领”。想了想，划掉了。）',{pic}],['note','（他改成：有人来找过。）',{pic}])
 e.fade(.72,2);yield 1.2;yield e.end('无人认领','他要找的那一天，没有人卖过。')
}
export const unclaimed={art:['npc4','npc1','npc6','npc8','npcaunt','talkBells'],*play(e){yield* awake(e);yield* deliver(e);yield* guest(e);yield* ledger(e)}}
