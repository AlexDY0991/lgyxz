/** 第二章 · 叫醒三口钟. Three small bells, three ways to wake one: ring it at the
 * right moment, run after its echo, let something heavy run into it. The last
 * one is the lesson for the stag that comes after. */
import {DRAKE,LARK,WINTER,DAWN,MELODY,CAMELLIA,BLAZE,LUNA,port,other,reach} from './kit.js'
import {charge,topple,slam,sweep,halo} from './moves.js'
import {dst} from '../core.js'
import {live} from '../combat.js'
const called={
 [DRAKE]:'……它喊的是“龙骁”。这声音，我听过。',
 [LARK]:'调子是乱的，名字没唱错。是在叫我。',
 [WINTER]:'它在喊我。喊得很冷，像在水底下。',
 [DAWN]:'它叫了我的名字。可我从来没有告诉过它。',
 [MELODY]:'嗓子都哑了，还在喊我的名字。',
 [CAMELLIA]:'它在喊我。喊了很久，久到快没力气了。',
 [BLAZE]:'谁？谁在叫我？……钟？',
 [LUNA]:'它会叫我的名字了！以前它只会学我摇铃。'
}
/** A bell that can be rung again and again; `rung` runs each time. */
function rope(e,at,name,wait,rung){
 const id='bell'+e.alloc(),b={id,kind:'mechanism',lit:true,marked:true,touch:true,name,...at};e.g.points.push(b)
 let next=0
 const tick=()=>{
  const left=next-e.time;b.touch=left<=0;b.lit=left<=0
  if(e.touched===id){e.touched=null;if(left<=0){next=e.time+wait;rung()}}
  return left
 }
 tick.id=id;tick.ready=()=>next<=e.time;tick.off=()=>{e.g.points=e.g.points.filter(q=>q!==b)}
 return tick
}
const answered=function*(e,at,n){
 e.goal();e.meters.clear();e.g.fx('nova',at,{c:'#ffe2a0',r:170,flash:.4});e.toll(at,2+n,150);yield 1.2
 e.look(at.x,at.y-30,1.1,1);yield .8;e.toll({x:at.x,y:at.y-40},13,220);e.title(['第一口，应了','第二口，应了','第三口，应了'][n],'',2.2,true);yield 1.9
}
function* start(e,fire,ice){
 port(e,{x:424,y:470,a:2.6},12,[.42,.5,.82])
 e.cast('wick',{x:398,y:440});e.extra('npc8',{x:372,y:452,name:'钟楼巡守',c:'#a9c99a'})
 e.cast(other(e,DRAKE,CAMELLIA),{x:440,y:492})
 e.friend(fire,{x:452,y:470,a:4.4});e.friend(ice,{x:404,y:492,a:3.4})
 e.look(412,462,1.42,0);e.fade(0,1.6);yield .8
 e.title('第二章 · 叫醒三口钟','天亮，是钟敲出来的',3);yield 3.1
 yield e.say(['wick','第五天了。'],['watch','你们以为，是天亮了才敲钟？'],['watch','反了。钟敲了，天才亮。'],['me','所以天不亮，是因为钟停了。'],['watch','停在第十三下。原野上还有三口小钟，是给它领唱的。'],['watch','三口都应一声，大钟才想得起来怎么走。'],[fire,'三口。天亮之前赶得回来。'],[ice,'天不会亮。'],[fire,'……那就更不急了。走！'])
 e.fade(1,.8);yield .9
}
/** West: they cannot hear, so nothing hurts them. */
function* west(e,fire,ice){
 const at={x:1668,y:812},g=e.stage(1,{x:1706,y:884,a:3.6});e.tone(.54,.6,.9,true)
 e.friend(fire,{x:1728,y:872},'follow');e.friend(ice,{x:1690,y:900},'follow')
 e.fade(0,1);e.title('西铃 · 溪谷','三口钟里最老的一口',2.8,true);yield 1.4;e.quiet=false
 const deaf=(x,y,more)=>{const v=e.foe('soldier',x,y,{hits:2.6,name:'捂着耳朵的巡守',...more});v.deaf=true;v.shell=1e9;return v}
 e.goal('到铃亭去','',at.x,at.y);yield reach(e,at.x,at.y,64)
 deaf(at.x-70,at.y+44);deaf(at.x+66,at.y+50);deaf(at.x+10,at.y+74)
 yield 1.6;e.bark(fire,'砍不动！它们一点反应都没有！',2.8);yield 2.6
 e.bark(ice,'它们听不见。听不见，就不觉得疼。',3);yield 1.2
 // Ring it when they stand close.
 const bell=rope(e,at,'敲钟',4.2,()=>{
  e.toll(at,3,130);g.fx('nova',at,{c:'#ffe2a0',r:128,flash:.3,shake:.4});e.flare(at.x,at.y,3,90,.8)
  for(const v of g.mobs)if(live(v)&&dst(v,at)<128){
   if(v.deaf){v.shell=0;v.wakes=g.t+7;g.fx('number',v,{text:'听见了',style:'word',c:'#ffe2a0'})}
   g.cancel(v);v.stagger=g.t+1.8;v.attackAt=g.t+2.8
  }
 })
 e.hint('use','走进光圈，点“互动”敲钟','走进光圈，按 F 敲钟')
 e.goal('把它们引过来，再敲钟','听见钟声，它们才会醒',at.x,at.y)
 e.tip=()=>bell.ready()&&g.mobs.some(v=>live(v)&&v.shell&&dst(v,at)<120)?{use:bell.id}:null
 const loop=()=>{const left=bell();if(left>0)e.hint();e.meter('钟声',1-Math.max(0,left)/4.2,'#ffe2a0');for(const v of g.mobs)if(v.deaf&&!v.shell&&v.wakes<g.t)v.shell=1e9;return e.clear()}
 yield loop
 for(const [x,y] of [[-86,30],[84,24],[-30,82],[40,84]])deaf(at.x+x,at.y+y)
 e.foe('bee',at.x-60,at.y+70,{hits:3});e.foe('hound',at.x+70,at.y+70,{hits:3})
 e.bark('me','别急着敲。等它们都过来。',2.8);yield loop
 deaf(at.x+20,at.y+90,{hits:9,name:'捂得最紧的队长',scale:1.25});deaf(at.x-60,at.y+80);deaf(at.x+80,at.y+70);yield loop
 bell.off();e.tip=null;e.hint();yield* answered(e,at,0)
 e.fade(1,.7);yield .8
}
/** North: the wind has run off with its voice. */
function* north(e,fire,ice){
 const at={x:2214,y:392},g=e.stage(1,{x:2150,y:440,a:1});e.tone(.54,.6,.9,true)
 const f=e.friend(fire,{x:2126,y:452},''),i=e.friend(ice,{x:2166,y:462},'')
 e.fade(0,1);e.title('北铃 · 风车','这里的风，从来没有停过',2.8,true);yield 1.6
 e.goal('敲一下试试','',at.x,at.y);e.quiet=false
 yield e.press(at,'敲钟',{hint:false,as:'bell'})
 e.toll(at,4,90);const mote=[{x:2206,y:300},{x:2100,y:420},{x:2196,y:458},{x:2316,y:408},{x:2214,y:392}]
 const run={x:at.x,y:at.y};let i0=0
 g.star={...run,name:''};e.goal();yield .5
 e.bark(fire,'响了！……声音跑了！追！',2.6);f.act='follow';i.act='follow'
 const total=7.5
 for(;;){
  let until=e.time+total,lost=false
  e.tip=()=>({go:[mote[i0].x,mote[i0].y]})
  e.goal('追上回声','被风吹散之前，碰到它')
  yield ()=>{
   const s=g.star,m=mote[i0],d=dst(s,m),k=Math.min(1,260/30/Math.max(d,.01));s.x+=(m.x-s.x)*k;s.y+=(m.y-s.y)*k
   e.meter('回声',(until-e.time)/total,'#a8e8ff')
   if(d<4&&e.near(m.x,m.y,30)){
    g.fx('nova',m,{c:'#a8e8ff',r:54,flash:.25,toll:4+i0});until=e.time+total;i0++
    if(i0===2)for(const [x,y] of [[2130,440],[2170,470]])e.foe('bee',x,y,{hits:2.6})
    if(i0===3)for(const [x,y] of [[2280,430],[2250,440]])e.foe('moth',x,y,{hits:2.6})
    return i0>=mote.length
   }
   return lost=e.time>until
  }
  if(!lost)break
  e.meters.clear();e.bark('me','散了。再敲一下。',2);g.star=null;i0=0;e.tip=null
  yield e.press(at,'再敲一下',{hint:false,as:'bell'});e.toll(at,4,90);g.star={...at,name:''};yield .4
 }
 g.star=null;e.tip=null;e.meters.clear();yield ()=>e.clear();yield* answered(e,at,1)
 e.look(undefined,.5);e.quiet=true;yield e.say([ice,'刚才那一声，你们听清了吗？'],[fire,'听清了，咚。'],[ice,'“咚”前面，还有一点别的。'],[ice,'……像有人吸了一口气。'])
 e.fade(1,.7);yield .8
}
/** East: cracked, and the rope is gone. Something heavy will have to do it. */
function* east(e,fire,ice){
 const at={x:2110,y:872},g=e.stage(1,{x:2066,y:902,a:1});e.tone(.54,.6,.9,true)
 const f=e.friend(fire,{x:2044,y:912},''),i=e.friend(ice,{x:2064,y:924},'')
 e.fade(0,1);e.title('东铃 · 断钟','绳子断了，钟身裂了一道口',2.8,true);yield 1.6
 yield e.say([fire,'没绳子。拿剑敲？'],['me','会碎的。'],[ice,'得要一样够重、又不太硬的东西。'],[fire,'比如？'],[ice,'比如，你后面那个。'])
 const b={id:'bellcrack',kind:'mechanism',lit:true,marked:true,name:'断钟',...at};g.points.push(b)
 let hits=0
 const crab=e.boss('iron',2196,900,{name:'追着声音跑的老蟹',hits:60,scale:1.4,tough:9999,mercy:true,reach:64,pace:30,moves:[charge({posts:()=>[at],len:210,time:1.5,harm:.12,rest:1.5,crash:(q,v)=>{
  hits++;e.toll(at,5+hits,120);g.fx('burst',at,{c:'#ffe2a0',r:52,flash:.4,shake:.8});topple(g,v,2.4);e.title(['响了一声','又响了一声','它整个响了起来'][hits-1]||'','',1.6,true)
 }})]})
 crab.shell=1e9;e.quiet=false
 e.goal('引它撞钟','站到钟的另一边，等它冲过来',at.x,at.y);e.bark('me','来，这边！',2.2);yield .5
 e.hint(4,'红线是它要冲的路。撞钟前翻滚躲开','红线是它要冲的路。撞钟前按空格躲开')
 const behind=()=>{const a=Math.atan2(at.x-crab.x,(at.y-crab.y)/.676);return {go:[at.x+Math.sin(a)*46,Math.min(934,Math.max(842,at.y+Math.cos(a)*46*.676))]}}
 e.tip=()=>crab.stagger>g.t?null:behind()
 yield ()=>{if(hits)e.hint();e.meter('断钟',hits/3,'#ffe2a0');if(crab.spent){crab.spent=false;crab.hp=crab.mhp}return hits>=3}
 e.tip=null;e.hint();crab.moves=[];crab.attackAt=1e9;crab.dummy=true;g.cancel(crab);yield .5
 g.points=g.points.filter(q=>q!==b);e.bark(fire,'它撞晕了。……它是不是还挺开心？',3);yield* answered(e,at,2)
 // All three together, and it is no bell sound.
 e.quiet=true;e.tone(.3,.34,.66);e.omen(1,1.6);yield 2
 for(let n=0;n<3;n++){e.toll(at,3+n,120);yield .5}
 yield .7;e.toll(at,13,220);yield 1.4
 g.fx('meteor',{x:at.x+120,y:at.y-10},{c:'#8fb4ff',r:50,flash:.5});yield .4;e.omen(0,1.2);yield 1
 yield e.say([fire,'大钟动了！……它掉了一块？'],[ice,'落在棘冠兽穴那边。'],['me','去捡回来。'])
 e.fade(1,.7);yield .8
}
/** The stag has the piece in its antlers, and somebody screaming in its ears. */
function* lair(e,fire,ice){
 const trees=[{x:415,y:309},{x:488,y:211},{x:555,y:366}],g=e.stage(4,{x:520,y:520,a:3.1});e.tone(.62,.58,.82,true)
 const f=e.friend(fire,{x:498,y:532},'follow'),i=e.friend(ice,{x:540,y:532},'follow')
 e.fade(0,1);e.title('棘冠兽穴','地上全是被拖行的痕迹',2.8,true);yield 1.2;e.quiet=false
 e.goal('往里走','',490,440);yield reach(e,490,440,50)
 for(const [k,x,y] of [['hound',470,360],['hound',520,360],['spike',495,340]])e.foe(k,x,y,{hits:k==='spike'?6:3})
 yield ()=>e.clear();e.quiet=true
 const stag=e.boss('stag',478,300,{name:'荆冠鹿王',hits:52,scale:1,mercy:true,reach:40,pace:36,moves:[]})
 stag.shell=1e9;stag.dummy=false;g.fx('nova',stag,{c:'#8fb4ff',r:90,flash:.4,shake:.7});e.look(480,316,1.3,1);yield 1.3
 e.flare(478,284,4,40,.9,[.5,.7,1.1])
 yield e.say([fire,'钟片卡在它角上！'],[ice,'它在甩头。它想把那东西甩掉。'],['me','……不是想伤人。它是疼。'])
 e.look(undefined,.8);e.quiet=false
 const glow=e.flare(stag.x,stag.y,900,34,.75,[.5,.7,1.1])
 const posts=trees.map((q,n)=>{const b={id:'trunk'+n,kind:'mechanism',lit:true,marked:true,name:'树柱',...q};g.points.push(b);return b})
 let hits=0
 const rush=charge({posts:()=>posts,len:240,r:20,time:1.35,harm:.16,rest:1.3,name:'怒冲',crash:(q,v)=>{
  hits++;topple(g,v,4);v.shell=0;g.fx('burst',q,{c:'#8fb4ff',r:60,flash:.4,shake:1});e.bark(ice,['钟片松了！趁现在！','再撞一次！','松动了！'][hits%3],2)
 }})
 stag.moves=[rush,slam({r:34,harm:.12}),rush,sweep({r:78,harm:.13})];stag.attackAt=g.t+1.2
 e.goal('引它撞树柱','角撞上树柱，它才会露出破绽')
 e.tip=()=>{
  if(stag.stagger>g.t)return null
  const q=posts.slice().sort((u,v)=>dst(u,stag)-dst(v,stag))[0],a=Math.atan2(q.x-stag.x,(q.y-stag.y)/.676)
  return {go:[q.x+Math.sin(a)*42,q.y+Math.cos(a)*42*.676]}
 }
 let half=false,pushed=false
 yield ()=>{
  glow.x=stag.x;glow.y=stag.y-8
  if(!(stag.stagger>g.t))stag.shell=1e9
  if(!half&&stag.hp<stag.mhp*.55){half=true;stag.moves=[rush,halo({r:110,inner:34,harm:.13}),rush,sweep({r:84,harm:.13}),slam({r:36,harm:.12})];for(const [x,y] of [[430,360],[540,330]])e.foe('hound',x,y,{hits:3});e.bark(fire,'它越来越急了！',2)}
  if(!pushed&&stag.hp<stag.mhp*.22&&!stag.cast&&!stag.dash){pushed=true;return true}
  return !!stag.spent
 }
 // Somebody was there. Nobody else will remember it.
 if(pushed&&!stag.spent){
  e.quiet=true;e.tip=null;g.cancel(stag);const p=e.actor;e.slow=.3;e.look(p.x,p.y,1.5,.3);yield .35
  g.fx('nova',p,{c:'#ffb36b',r:60,flash:.5,shake:.9});g.fx('dash',p,{who:p.id,c:'#ffb36b',r:20});g.impel(p,{x:p.x+18,y:p.y+6},20,.3,.1);yield .3;e.slow=1;yield .8
  yield e.say(['none','（有人从旁边，重重推了你一把。）'],['me','……谁？'],[fire,'什么谁？这儿就我们三个！'],['me','（地上，多了一双不是你们的脚印。）'])
  e.look(undefined,.5);e.quiet=false;stag.shell=0;stag.moves=[rush];topple(g,stag,30);e.goal('现在！','取下它角上的钟片')
  e.tip=null;yield ()=>stag.spent
 }
 glow.until=e.time+.6;e.tip=null;stag.dummy=true;g.cancel(stag);stag.stagger=0;stag.moves=null;g.mobs=g.mobs.filter(v=>v===stag||!live(v));g.points=g.points.filter(b=>!posts.includes(b));e.goal();e.quiet=true
 const shard={x:Math.min(560,stag.x+22),y:stag.y+10};g.fx('break',stag,{c:'#8fb4ff',r:60,flash:.5,shake:.8});e.look(stag.x,stag.y,1.4,1);yield 1.6
 e.title('它安静下来了','',2.4,true);yield 2
 g.fx('smoke',stag,{c:'#7d8f6a',r:60});g.mobs=g.mobs.filter(v=>v!==stag);yield .8
 e.look(undefined,.8);e.quiet=false;const keep=e.flare(shard.x,shard.y,900,34,.8,[.5,.7,1.1])
 e.goal('捡起钟片','',shard.x,shard.y);yield e.press(shard,'捡起钟片',{hint:false})
 keep.until=e.time+1;e.goal();e.quiet=true;e.look(e.actor.x,e.actor.y,1.6,1);e.tone(.3,.34,.62);yield 1.2
 yield e.say(['me','（钟片是热的。它在你手心里，轻轻地抖。）'],['none','（很远，很小声）'],['none',e.actor.name+'……'],['none',e.actor.name+'——！'],['me',called[e.hero]],[fire,'等等。你是说，钟里面……'],[ice,'有人。'],['me','钟没有坏。'],['me','它一直在喊人。'])
 e.fade(1,.9);yield 1
}
function* coda(e){
 port(e,{x:424,y:470,a:2.6},12)
 e.extra('npc5',{x:398,y:446,name:'书蕴',c:'#b9a2ff'});e.cast('wick',{x:380,y:470})
 e.look(410,460,1.45,0);e.fade(0,1.2);yield 1
 yield e.say(['reader','钟里有人？那只能是守钟人。'],['reader','书上写着：守钟人，一共八位，一人守一口。'],['me','写了名字吗？'],['reader','写了。我翻给你看。'],['reader','一页，一位……五，六，七。'],['reader','……'],['wick','后面呢？'],['reader','没有后面了。'])
 e.look(410,460,1.1,4);e.fade(.72,3);yield 1.4
 yield e.end('第二章 · 叫醒三口钟','八位守钟人，书为什么只有七页？')
}
export const bells={art:['omen','npc5','npc8','bustwick','bust12','bust8','bust9','bust11'],*play(e){
 const fire=other(e,BLAZE,DAWN),ice=other(e,WINTER,CAMELLIA)
 yield* start(e,fire,ice);yield* west(e,fire,ice);yield* north(e,fire,ice);yield* east(e,fire,ice);yield* lair(e,fire,ice);yield* coda(e)
}}
