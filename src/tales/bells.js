/** 第二章 · 叫醒三口钟. Three small bells, three ways to wake one: ring it at the
 * right moment, run after its echo, let something heavy run into it. The last
 * one is the lesson for the stag that comes after. */
import {DRAKE,LARK,WINTER,DAWN,MELODY,CAMELLIA,BLAZE,LUNA,port,other,reach} from './kit.js'
import {charge,topple,slam,sweep,halo} from './moves.js'
import {dst} from '../core.js'
import {live} from '../combat.js'
/** Somebody a long way off is calling, and each of them answers. */
const called={
 [DRAKE]:'哎。在这儿。你在哪儿？',
 [CAMELLIA]:'听见了。请您报个方位，我过去。',
 [BLAZE]:'我名气都传到钟里去了？……不对。你谁啊？你怎么了？',
 [LARK]:'点歌得先报曲名啊，这位……哦。你不是要听歌。',
 [DAWN]:'你叫错人了。……来了来了，催什么。',
 [MELODY]:'哎，在呢！你伤着哪儿了？',
 [WINTER]:'是我的名字。它喊了九遍。第十遍，没有声音了。',
 [LUNA]:'你知道我叫什么，我不知道你叫什么。这不公平。'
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
 const aunt=e.extra('npcaunt',{x:414,y:446,name:'周嫂',c:'#8fb0e0'});e.extra('npc8',{x:366,y:444,name:'陈九',c:'#a9c99a'})
 e.cast(other(e,DRAKE,CAMELLIA),{x:440,y:492})
 e.friend(fire,{x:452,y:470,a:4.4});e.friend(ice,{x:404,y:492,a:3.4})
 e.look(412,462,1.42,0);e.fade(0,1.6);yield .8
 e.title('第二章 · 叫醒三口钟','天黑的第五天。铺子照常开门，没有人再说“早”。',3);yield 3.1
 yield e.say(['aunt','你们往北边去？这包饼捎给老周。葱多的那两张别让他吃，是黎姑娘的，他说欠人家一顿早饭。'],['aunt','还有这件棉袄。龙队长，你说他调去北边了，北边冷吧？'],[DRAKE,'……冷。'],['aunt','我把袖子放长了。他胳膊长。']);e.go(aunt,[[388,442]],50);e.look(384,446,1.5,.9);yield 1.1
 yield e.say(['aunt','陈九，你腰好了？'],['watch','好、好了，嫂子。'],['aunt','好了就行。他说你腰疼，替你两天。这都五天了。']);e.go(aunt,[[330,424],[262,404]],62);yield 1.5;e.look(412,462,1.42,.8)
 yield e.say([WINTER,'你的腰没有伤。'],...(ice===CAMELLIA?[[CAMELLIA,'陈九，您的腰，好得真快。']]:[]),['watch','大钟！大钟卡在第十三下了！得先敲响外头三口小钟，给它领个头。我上过油的！年年上！'],[WINTER,'我没有问钟。'],[BLAZE,'没伤不是好事吗？走走走，三口是吧，我一口气给你敲完！'],
  ...(e.hero===DRAKE?[['note','（你把饼和棉袄接了过来，夹在胳膊底下。）']]:[['note','（龙骁把饼和棉袄递给你。）'],[DRAKE,'这个……你看着办。']]))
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
 yield 1.4;e.bark(BLAZE,'砍不动！他们捂着耳朵干吗？我还没开始吹呢！',2.8);yield 2.7;e.bark(WINTER,'你开始了。从城门一直到这里。',2.8);yield 2.4
 // Ring it when they stand close.
 const bell=rope(e,at,'敲钟',4.2,()=>{
  e.toll(at,3,130);g.fx('nova',at,{c:'#ffe2a0',r:128,flash:.3,shake:.4});e.flare(at.x,at.y,3,90,.8)
  for(const v of g.mobs)if(live(v)&&dst(v,at)<128){
   if(v.deaf){v.shell=0;v.wakes=g.t+7;g.fx('number',v,{text:'听见了',style:'word',c:'#ffe2a0'})}
   g.cancel(v);v.stagger=g.t+1.8;v.attackAt=g.t+2.8
  }
 })
 e.bark(WINTER,'等他们走近，再敲钟。',3);e.hint('use','走进光圈，点“互动”敲钟','走进光圈，按 F 敲钟')
 e.goal('把它们引过来，再敲钟','听见钟声，它们才会醒',at.x,at.y)
 e.tip=()=>bell.ready()&&g.mobs.some(v=>live(v)&&v.shell&&dst(v,at)<120)?{use:bell.id}:null
 const loop=()=>{const left=bell();if(left>0)e.hint();e.meter('钟声',1-Math.max(0,left)/4.2,'#ffe2a0');for(const v of g.mobs)if(v.deaf&&!v.shell&&v.wakes<g.t)v.shell=1e9;return e.clear()}
 yield loop
 for(const [x,y] of [[-86,30],[84,24],[-30,82],[40,84]])deaf(at.x+x,at.y+y)
 e.foe('bee',at.x-60,at.y+70,{hits:3});e.foe('hound',at.x+70,at.y+70,{hits:3})
 yield loop
 deaf(at.x+20,at.y+90,{hits:9,name:'捂得最紧的队长',scale:1.25});deaf(at.x-60,at.y+80);deaf(at.x+80,at.y+70);yield loop
 bell.off();e.tip=null;e.hint();yield* answered(e,at,0)
 e.look(undefined,.5);e.quiet=true
 yield e.say(ice===CAMELLIA?[CAMELLIA,'头盔里有蜡。是他们自己塞的。']:[WINTER,'头盔里有蜡。自己塞的。'],[BLAZE,'塞这么深，不疼啊？'],[WINTER,'疼。'],[BLAZE,'那是听见什么了，疼成这样都要塞？'],[WINTER,'不知道。我们没有塞。'],e.hero===BLAZE?['note','（你摸了摸自己的耳朵。）']:['note','（裴燃摸了摸自己的耳朵。）'],[BLAZE,'……走快点吧。'])
 e.fade(1,.7);yield .8
}
/** North: the wind has run off with its voice. */
function* north(e,fire,ice){
 const at={x:2214,y:392},g=e.stage(1,{x:2150,y:440,a:1});e.tone(.54,.6,.9,true)
 const f=e.friend(fire,{x:2126,y:452},''),i=e.friend(ice,{x:2166,y:462},'')
 e.fade(0,1);e.title('北铃 · 风车','风车下面，有一间岗亭',2.8,true);yield 1.8
 yield e.say([BLAZE,'老周！嫂子给你送饼来了！葱多的不是你的啊，先说好！'],['note','（没有人应。）'],ice===CAMELLIA?[CAMELLIA,'炉子是冷的。……至少有三天，没有人换过岗了。']:[WINTER,'炉子是冷的。没有灰。'],
  ...(e.hero===BLAZE?[[BLAZE,'那他拿什么烤火？'],['note','（没有人说话。你看着黎晓。）'],[BLAZE,'你早就知道。'],[DAWN,'……嗯。'],['note','（你把棉袄抖开，挂在门后的钉子上。）']]
   :[[BLAZE,'那他拿什么烤火？'],['note','（没有人说话。裴燃看着你。）'],[BLAZE,'你早就知道。'],['me','嗯。'],['note','（裴燃把棉袄抖开，挂在门后的钉子上。）']]),
  [BLAZE,'挂这儿。他一进门就看得见。'],[WINTER,'他不……'],[WINTER,'……挂高一点。地上潮。'],...(e.hero===BLAZE?[['note','（黎晓把那两张葱多的饼从纸包里拿出来，看了看，又放了回去。）']]:[]))
 e.goal('敲一下试试','',at.x,at.y);e.quiet=false
 yield e.press(at,'敲钟',{hint:false,as:'bell'})
 e.toll(at,4,90);const mote=[{x:2206,y:300},{x:2100,y:420},{x:2196,y:458},{x:2316,y:408},{x:2214,y:392}]
 const run={x:at.x,y:at.y};let i0=0
 g.star={...run,name:''};e.goal();yield .5
 e.bark(BLAZE,'响了！……声音跑了？声音还能跑？',2.6);f.act='follow';i.act='follow'
 const total=7.5;let off=false
 for(;;){
  let until=e.time+total,lost=false
  e.tip=()=>({go:[mote[i0].x,mote[i0].y]})
  e.goal('追上回声','被风吹散之前，碰到它')
  yield ()=>{
   if(!off&&until-e.time<5.2){off=true;e.bark(BLAZE,'追！别的不敢说，跑我在行！',2.4)}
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
  e.meters.clear();e.bark(WINTER,'散了。请再敲一次。',2);g.star=null;i0=0;e.tip=null
  yield e.press(at,'再敲一下',{hint:false,as:'bell'});e.toll(at,4,90);g.star={...at,name:''};yield .4
 }
 g.star=null;e.tip=null;e.meters.clear();yield ()=>e.clear();yield* answered(e,at,1)
 e.look(undefined,.5);e.quiet=true;yield e.say([WINTER,'钟响之前，有人吸了一口气。'],[BLAZE,'是我。我跑得喘。'],[WINTER,'你一直在喘。不是你。'],[BLAZE,'这儿就我们三个。'],[WINTER,'是。'])
 e.fade(1,.7);yield .8
}
/** East: cracked, and the rope is gone. Something heavy will have to do it. */
function* east(e,fire,ice){
 const at={x:2110,y:872},g=e.stage(1,{x:2066,y:902,a:1});e.tone(.54,.6,.9,true)
 const f=e.friend(fire,{x:2044,y:912},''),i=e.friend(ice,{x:2064,y:924},'')
 e.fade(0,1);e.title('东铃 · 断钟','绳子断了，钟身裂了一道口',2.8,true);yield 1.6
 yield e.say([BLAZE,'绳子断了。拿刀背敲？'],[WINTER,'钟裂了，会碎。要重的，软一点的，最好会自己跑过来。'],[BLAZE,'哪有这种东西！'],[WINTER,'在你后面。'])
 const b={id:'bellcrack',kind:'mechanism',lit:true,marked:true,name:'断钟',...at};g.points.push(b)
 let hits=0
 const crab=e.boss('iron',2196,900,{name:'追着声音跑的老蟹',hits:60,scale:1.4,tough:9999,mercy:true,reach:64,pace:30,moves:[charge({posts:()=>[at],len:210,time:1.5,harm:.12,rest:1.5,crash:(q,v)=>{
  hits++;if(hits===1)e.bark(WINTER,'还差两下。',2);e.toll(at,5+hits,120);g.fx('burst',at,{c:'#ffe2a0',r:52,flash:.4,shake:.8});topple(g,v,2.4);e.title(['响了一声','又响了一声','它整个响了起来'][hits-1]||'','',1.6,true)
 }})]})
 crab.shell=1e9;e.quiet=false
 e.goal('引它撞钟','站到钟的另一边，等它冲过来',at.x,at.y);e.bark(BLAZE,'来来来，撞这边！……撞钟！不是撞我！',3.2);yield .5
 e.hint(4,'红线是它要冲的路。撞钟前翻滚躲开','红线是它要冲的路。撞钟前按空格躲开')
 const behind=()=>{const a=Math.atan2(at.x-crab.x,(at.y-crab.y)/.676);return {go:[at.x+Math.sin(a)*46,Math.min(934,Math.max(842,at.y+Math.cos(a)*46*.676))]}}
 e.tip=()=>crab.stagger>g.t?null:behind()
 yield ()=>{if(hits)e.hint();e.meter('断钟',hits/3,'#ffe2a0');if(crab.spent){crab.spent=false;crab.hp=crab.mhp}return hits>=3}
 e.tip=null;e.hint();crab.moves=[];crab.attackAt=1e9;crab.dummy=true;g.cancel(crab);yield .5
 g.points=g.points.filter(q=>q!==b);yield* answered(e,at,2)
 e.quiet=true;e.look(crab.x,crab.y,1.4,.8);yield .8;yield e.say(['note','（老蟹趴在钟底下，不走了。）'],[BLAZE,'它怎么还不走？'],[WINTER,'它想再听一遍。'])
 // All three together, and it is no bell sound.
 e.quiet=true;e.tone(.3,.34,.66);e.omen(1,1.6);yield 2
 for(let n=0;n<3;n++){e.toll(at,3+n,120);yield .5}
 yield .7;e.toll(at,13,220);yield 1.4
 g.fx('meteor',{x:at.x+120,y:at.y-10},{c:'#8fb4ff',r:50,flash:.5});yield .4;e.omen(0,1.2);yield 1
 e.look(undefined,.5);yield e.say([BLAZE,'动了！大钟动了！'],[WINTER,'掉了一块。'],[BLAZE,'不是我碰的！我离得远着呢！'],[WINTER,'你现在说话，很像陈九。'])
 e.fade(1,.7);yield .8
}
/** The stag has the piece in its antlers, and somebody screaming in its ears. */
function* lair(e,fire,ice){
 const trees=[{x:415,y:309},{x:488,y:211},{x:555,y:366}],g=e.stage(4,{x:520,y:520,a:3.1});e.tone(.62,.58,.82,true)
 const f=e.friend(fire,{x:498,y:532},'follow'),i=e.friend(ice,{x:540,y:532},'follow')
 e.fade(0,1);e.title('棘冠兽穴','大钟掉下来的那一块，就在里面',2.8,true);yield 1.2;e.quiet=false
 e.goal('往里走','',490,440);yield reach(e,490,440,50)
 for(const [k,x,y] of [['hound',470,360],['hound',520,360],['spike',495,340]])e.foe(k,x,y,{hits:k==='spike'?6:3})
 yield ()=>e.clear();e.quiet=true
 const stag=e.boss('stag',478,300,{name:'荆冠鹿王',hits:52,scale:1,mercy:true,reach:40,pace:36,moves:[]})
 stag.shell=1e9;stag.dummy=false;g.fx('nova',stag,{c:'#8fb4ff',r:90,flash:.4,shake:.7});e.look(480,316,1.3,1);yield 1.3
 e.flare(478,284,4,40,.9,[.5,.7,1.1])
 yield e.say([WINTER,'树上的印子，都是它自己撞的。钟片卡在角上，贴着耳朵。'],[BLAZE,'那它不是睡不了觉？'],[WINTER,'五天。'],e.hero===BLAZE?['note','（你把刀翻了个面，刀背朝外。）']:['note','（裴燃把刀翻了个面，刀背朝外。）'])
 e.look(undefined,.8);e.quiet=false
 const glow=e.flare(stag.x,stag.y,900,34,.75,[.5,.7,1.1])
 const posts=trees.map((q,n)=>{const b={id:'trunk'+n,kind:'mechanism',lit:true,marked:true,name:'树柱',...q};g.points.push(b);return b})
 let hits=0
 const rush=charge({posts:()=>posts,len:240,r:20,time:1.35,harm:.16,rest:1.3,name:'怒冲',crash:(q,v)=>{
  hits++;topple(g,v,4);v.shell=0;g.fx('burst',q,{c:'#8fb4ff',r:60,flash:.4,shake:1});e.bark(ice,['又松了一点。','角松了。现在。','再一次。'][hits%3],2)
 }})
 stag.moves=[rush,slam({r:34,harm:.12}),rush,sweep({r:78,harm:.13})];stag.attackAt=g.t+1.2
 e.goal('引它撞树柱','角撞上树柱，它才会露出破绽');e.bark(WINTER,'引它撞树。角先松，它才会松。',3)
 e.tip=()=>{
  if(stag.stagger>g.t)return null
  const q=posts.slice().sort((u,v)=>dst(u,stag)-dst(v,stag))[0],a=Math.atan2(q.x-stag.x,(q.y-stag.y)/.676)
  return {go:[q.x+Math.sin(a)*42,q.y+Math.cos(a)*42*.676]}
 }
 let half=false,pushed=false
 yield ()=>{
  glow.x=stag.x;glow.y=stag.y-8
  if(!(stag.stagger>g.t))stag.shell=1e9
  if(!half&&stag.hp<stag.mhp*.55){half=true;stag.moves=[rush,halo({r:110,inner:34,harm:.13}),rush,sweep({r:84,harm:.13}),slam({r:36,harm:.12})];for(const [x,y] of [[430,360],[540,330]])e.foe('hound',x,y,{hits:3});e.bark(BLAZE,'我都用刀背了！它怎么一点都不领情！',3)}
  if(!pushed&&stag.hp<stag.mhp*.22&&!stag.cast&&!stag.dash){pushed=true;return true}
  return !!stag.spent
 }
 // Somebody was there. Nobody else will remember it.
 if(pushed&&!stag.spent){
  e.quiet=true;e.tip=null;g.cancel(stag);const p=e.actor;e.slow=.3;e.look(p.x,p.y,1.5,.3);yield .35
  g.fx('nova',p,{c:'#ffb36b',r:60,flash:.5,shake:.9});g.fx('dash',p,{who:p.id,c:'#ffb36b',r:20});g.impel(p,{x:p.x+18,y:p.y+6},20,.3,.1);yield .3;e.slow=1;yield .8
  yield e.say(['note','（有人从旁边，重重推了你一把。）'],['me','谁推的我？'],e.hero===BLAZE?[DAWN,'谁推你了？你自己绊的吧。']:[BLAZE,'没人推你啊，我在这边呢！'],ice===CAMELLIA?[CAMELLIA,'四双脚印。有一位，没有报到。']:[WINTER,'地上有四双脚印。'],[BLAZE,'你数错了。'],[WINTER,'没有。第四双推完人，在这里转了一圈。'],e.hero===BLAZE?[DAWN,'转一圈？有病吧。']:[BLAZE,'转一圈干吗？'],[WINTER,'不知道。看起来没有用。'])
  e.look(undefined,.5);e.quiet=false;stag.shell=0;stag.moves=[rush];topple(g,stag,30);e.goal('现在！','取下它角上的钟片')
  e.tip=null;yield ()=>stag.spent
 }
 glow.until=e.time+.6;e.tip=null;stag.dummy=true;g.cancel(stag);stag.stagger=0;stag.moves=null;g.mobs=g.mobs.filter(v=>v===stag||!live(v));g.points=g.points.filter(b=>!posts.includes(b));e.goal();e.quiet=true
 const shard={x:Math.min(560,stag.x+22),y:stag.y+10};g.fx('break',stag,{c:'#8fb4ff',r:60,flash:.5,shake:.8});e.look(stag.x,stag.y,1.4,1);yield 1.6
 yield e.say(['note','（鹿王慢慢趴了下去。）'],[BLAZE,'你把它冻住了？'],[WINTER,'没有。它自己睡着的。'],...(ice===CAMELLIA?[[CAMELLIA,'它五天没有睡了。……我陪它站一会儿。']]:[]));yield .4
 g.fx('smoke',stag,{c:'#7d8f6a',r:60});g.mobs=g.mobs.filter(v=>v!==stag);yield .8
 e.look(undefined,.8);e.quiet=false;const keep=e.flare(shard.x,shard.y,900,34,.8,[.5,.7,1.1])
 e.goal('捡起钟片','',shard.x,shard.y);yield e.press(shard,'捡起钟片',{hint:false})
 keep.until=e.time+1;e.goal();e.quiet=true;e.look(e.actor.x,e.actor.y,1.6,1);e.tone(.3,.34,.62);yield 1.2
 yield e.say(['note','（钟片是热的，在你手心里抖。很远的地方，有人在喊你的名字。一遍，又一遍。）'],['none',e.actor.name+'……'],['none',e.actor.name+'——！'],['me',called[e.hero]],
  e.hero===BLAZE?['note','（你看了看手里的蜡。）']:['note','（裴燃看了看手里的蜡。）'],[BLAZE,'那几个巡守大哥，听了五天这个？'],...(ice===CAMELLIA?[[CAMELLIA,'钟没有坏。里头还有人在岗上。']]:[[WINTER,'钟没有坏。'],[WINTER,'里面有人。']]))
 e.fade(1,.9);yield 1
}
function* coda(e){
 port(e,{x:424,y:470,a:2.6},12);const aunt=e.extra('npcaunt',{x:404,y:452,name:'周嫂',c:'#8fb0e0'}),mate=e.hero===BLAZE?0:e.friend(BLAZE,{x:452,y:462,a:4.4})
 e.look(418,460,1.45,0);e.fade(0,1.2);yield 1
 yield e.say(...(mate?[[BLAZE,'你去跟嫂子说。我一张嘴准露馅。']]:[]),['aunt','北边冷不冷？'])
 e.quiet=false;e.look(undefined,.5);e.goal('怎么跟她说？','',404,470)
 yield e.choose([[{x:396,y:478},'“冷。棉袄正合身。”'],[{x:446,y:488},'“他没有去北边。”']]);e.goal();e.quiet=true;e.look(418,460,1.5,.6);yield .5
 yield e.say(...(e.picked?[['aunt','我知道。北边那个岗亭，去年就不派人了。他跟我说过。'],['me','那您还让我们带棉袄？'],e.hero===DRAKE?['aunt','我要是不带，您就知道我知道了。']:['aunt','我要是不带，龙队长就知道我知道了。']]:[['aunt','饼吃了？'],[BLAZE,'吃了！五张，一口气！'],['aunt','他胃不好，一顿就两张。'],['note','（没有人说话。）'],['aunt','……那是饿着了。北边伙食不行。']]))
 e.go(aunt,[[330,424],[262,404]],54);yield 2;e.fade(1,.6);yield .8
 port(e,{x:424,y:470,a:2.6},12)
 e.extra('npc5',{x:398,y:446,name:'书蕴',c:'#b9a2ff'});e.cast('wick',{x:380,y:470})
 e.look(410,460,1.45,0);e.fade(0,1.2);yield 1
 yield e.say(['reader','（很小声）钟里有人，那只能是守钟人。八位守钟人，一人一页。我数给你们看。'],['reader','一，二，三，四，五，六，七。'],['wick','是不是太暗了？我给您举高点。'],['note','（他踮起脚，把灯举过头顶。她又数了一遍。）'],['reader','……七。'],['reader','我管了它十一年。每天晚上，核对一遍封面。封面上写着八。'],['me','里面呢？'],['reader','没有翻开过。'],['wick','少一盏灯的时候，我不说“齐了”。我说，还有一位没回来。'])
 e.look(410,460,1.1,4);e.fade(.72,3);yield 1.4
 yield e.end('第二章 · 叫醒三口钟','八位守钟人，七页纸。')
}
export const bells={art:['omen','npc5','npc8','npcaunt','bustwick','bust12','bust8','bust9','bust11'],*play(e){
 const fire=other(e,BLAZE,DAWN),ice=other(e,WINTER,CAMELLIA)
 yield* start(e,fire,ice);yield* west(e,fire,ice);yield* north(e,fire,ice);yield* east(e,fire,ice);yield* lair(e,fire,ice);yield* coda(e)
}}
