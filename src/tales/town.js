/** 第八章 · 明天会来. The same evening three times. Everybody says what they
 * said, friends too; only the player remembers. One small thing can be done
 * differently: be there when a boy trips. */
import {ACE,BLAZE,CAMELLIA,LARK,stand,reach} from './kit.js'
import {spokes,rain,halo,sweep,topple} from './moves.js'
const PALE=[.34,.64,1.3],TRIP={x:560,y:262},WELL=[[420,292],[400,330],[440,374],[520,364],[548,300],[500,284]]
const LAMPS=[[196,500],[300,430],[380,300],[440,374],[548,300],[640,372],[610,206],[700,130]]
const WARM=[.66,.56,.52],COLD=[.24,.36,.7]

/** The street as it is every night, down to who stands where. */
function evening(e,ace,a,lit=false){
 const g=e.stage(41,{x:150,y:536,a:2.3});e.tone(...WARM,true);e.tint=[1,.66,.32]
 const s={g,hot:stand(e,ace,{x:122,y:548,a:2.2},{follow:true}),A:e.friend(a,{x:150,y:560,a:2.3},'follow')}
 s.forge=e.extra('npcforge',{x:246,y:160,name:'铁匠',c:'#e0a070'})
 s.boy=e.extra('npcahe',{x:WELL[0][0],y:WELL[0][1],name:'阿鲤',c:'#ffb37a',tall:.76})
 s.mother=e.extra('npcmother',{x:660,y:388,name:'潮生娘',c:'#a9c4e8'})
 s.gong=e.extra('npcgong',{x:736,y:86,name:'更夫',c:'#c9b98f'})
 s.lantern=e.flare(s.boy.x,s.boy.y,9999,26,.7,[1,.55,.25],0);s.lit=true;s.lap=0;s.kept=lit
 for(const [x,y] of LAMPS)e.lamp(x,y)
 // Somebody small goes ahead of you, and behind her the lamps are burning.
 s.wick=e.extra('npcwick',{x:LAMPS[0][0],y:LAMPS[0][1]-6,tall:.8,c:'#ffcf73'});e.lamps[0].lit=true;let n=0
 const next=()=>{if(++n>=LAMPS.length){s.wick.k=0;return}e.go(s.wick,[[LAMPS[n][0],LAMPS[n][1]-6]],74,()=>{e.light();next()})};next()
 e.each=()=>{s.lantern.x=s.boy.x+4;s.lantern.y=s.boy.y;if(s.lit&&!s.boy.path?.length&&!s.still){s.lap++;e.go(s.boy,WELL.slice(1).concat([WELL[0]]),46)}}
 return s
}
const talk=(e,smithy)=>({
 forge:[['forge','炉子别灭。明早，还要交一口钟。'],['me','明早？'],['forge','是啊，明早。'],...(smithy?[[BLAZE,'师傅，你手里打的这把刀……'],['forge','好看吧？就差最后一锤了。'],[BLAZE,'柄上，怎么没有印？'],['forge','还没想好呢。你说，刻个什么好？'],[BLAZE,'……'],[BLAZE,'（他手里那把刀，跟这把一模一样。印，也是有的。）']]:[])],
 boy:[['boy','你看我的灯！'],['boy','走快一点，鱼就会游！'],['me','真的在游。'],['boy','等天亮了，姐姐就带我去看海。'],['me','你姐姐叫什么？'],['boy','潮生呀。她跟爹出海去了。']],
 mother:[['mother','客人，路上看见我家潮生了吗？'],['mother','六岁，这么高。天黑就回来。'],['me','……今晚，是什么日子？'],['mother','大潮呀。'],['mother','锅里给她留了饭。我再去热一热。'],['me','（滩上那位婆婆说过，大潮那晚，她六岁。）'],['me','（她今年，八十了。）']]
})
/** The bell over the town, thirteen times. at(n) may do something at a stroke. */
function* strokes(e,from,to,gap,at){
 for(let n=from;n<=to;n++){e.meter('钟声  '+n,n/13,n>12?'#ff8a70':'#ffd482');if(n>from)e.meter('钟声  '+(n-1));e.toll({x:e.actor.x,y:e.actor.y-60},1,46);at?.(n);yield gap}
}
function* stop(e,s){
 e.each=null;for(const b of [s.forge,s.boy,s.mother,s.gong,s.wick]){b.path=[];b.moving=false;b.ghost=PALE;b.name=''}
 e.g.mobs=[];e.g.fx('nova',e.actor,{c:'#9fc4ff',r:240,flash:.9,shake:1.4});e.tone(...COLD,true);for(const b of e.lamps)b.lit=false;s.lantern.until=e.time;yield 1.5
 e.meters.clear()
}

function* first(e,ace,a,smithy){
 const s=evening(e,ace,a),{g}=s
 e.look(240,470,1.15,0);e.fade(0,2);yield .8
 e.title('第八章 · 明天会来','水底下的镇子，家家亮着灯',3.2);yield 3.2
 yield e.say([ace,'这水底下，怎么是干的？'],[a,'好香。有人在做饭。'],['me','前面那个点灯的……'],['me','阿芯！'])
 e.look(undefined,.9);yield .8;e.bark('me','（她没有回头。）',2);e.quiet=false
 const lines=talk(e,smithy),where={forge:[272,178],boy:null,mother:[626,360]},label={forge:'铁匠',boy:'提灯的小孩',mother:'门口的女人'};let left=['forge','boy','mother']
 while(left.length){
  e.goal('问问今晚是什么日子','还有 '+left.length+' 个人')
  if(left.includes('boy')){s.still=true;s.boy.path=[];s.boy.moving=false;Object.assign(s.boy,{x:WELL[0][0],y:WELL[0][1]})}
  yield e.choose(left.map(k=>[where[k]?{x:where[k][0],y:where[k][1]}:{x:WELL[0][0]-34,y:WELL[0][1]+16},label[k]]));const k=left[e.picked],b=s[k];e.quiet=true;e.look(b.x,b.y+4,1.45,.8);yield .6;yield e.say(...lines[k]);e.look(undefined,.7);e.quiet=false;left=left.filter(q=>q!==k)
  if(k==='boy')s.still=false
 }
 e.goal();e.bark('gong','天干物燥——小心火烛——',2.6);yield 2.2
 // Now the bell. At the tenth he trips.
 e.quiet=true;s.still=true;s.boy.path=[];Object.assign(s.boy,{x:470,y:288});e.look(530,280,1.25,1);yield* strokes(e,1,9,.42);e.go(s.boy,[[TRIP.x,TRIP.y]],96);yield* strokes(e,10,10,.9)
 s.boy.moving=false;s.lit=false;s.lantern.until=e.time;g.fx('smoke',TRIP,{c:'#5a5048',r:26});g.fx('burst',TRIP,{c:'#ffb37a',r:18});yield .6
 yield e.say(['boy','呜……'],['boy','我的鱼，灭了……'])
 yield* strokes(e,11,12,1);yield e.say(['me','十二下。该停了。']);e.toll(TRIP,0,300);e.title('十三','',2.2);yield* strokes(e,13,13,.5);yield* stop(e,s)
 yield e.say(['me','（所有人都停住了。笑到一半，哭到一半。）']);e.fade(1,.7);yield 1
}

function* second(e,ace,a){
 let s,ok=false,n=0
 while(!ok){
  s=evening(e,ace,a);const g=s.g,p=e.actor;e.look(240,470,1.15,0);e.fade(0,1);yield 1
  if(!n){
   yield e.say([ace,'这水底下，怎么是干的？'],['me','……'],['me','你刚才说过这句。'],[ace,'说过什么？'],[a,'好香。有人在做饭。'],['me','（一模一样。一个字都没变。）'],['me','（只有我记得。）'])
  }else yield e.say([ace,'这水底下，怎么是干的？'],['me','（没赶上。……再来一次。）'])
  n++;e.look(undefined,.6);e.quiet=false;e.title('第十下，他会摔倒','赶在那之前，站到井的东边去',4,true);e.goal('去接住阿鲤','井的东边，他摔倒的地方',TRIP.x,TRIP.y+4)
  // The night does not like to be changed.
  let count=0,next=g.t+1.2;const sent=[[300,430],[420,340],[520,300]],asked=new Set();e.bark('boy','走快一点，鱼就会游！',2.4)
  e.tip=()=>({go:[TRIP.x,TRIP.y+4],stay:true})
  yield ()=>{
   for(const [i,[x,y]] of sent.entries())if(!asked.has(i)&&e.near(x,y,70)){asked.add(i);for(let k=0;k<2;k++)e.foe(i===1?'echoes':'drowned',x+20+k*18,y-14+k*14,{hits:2.4,hurt:.5})}
   if(g.t>=next){next=g.t+2.3;count++;e.meter('钟声  '+(count-1));e.meter('钟声  '+count,count/13,'#ffd482');e.toll({x:p.x,y:p.y-60},1,46)}
   if(count===9&&!s.still&&g.t>next-1.1){s.still=true;s.boy.path=[];Object.assign(s.boy,{x:480,y:288});e.go(s.boy,[[TRIP.x,TRIP.y]],96)}
   return count>=10
  }
  e.tip=null;yield .15;ok=e.near(TRIP.x,TRIP.y+4,34)
  if(!ok){s.lit=false;s.lantern.until=e.time;e.bark('boy','我的鱼，灭了……',2.4);e.look(TRIP.x,TRIP.y,1.3,.7);yield 1.8;yield* stop(e,s);e.fade(1,.6);yield .8;continue}
  g.mobs=[];e.meters.clear();e.quiet=true;e.goal();s.boy.path=[];s.boy.moving=false;Object.assign(s.boy,TRIP);Object.assign(p,{x:TRIP.x+22,y:TRIP.y+8,speed:0});p.a=-1.5;g.fx('rise',TRIP,{c:'#ffc27a',r:30});e.look(TRIP.x+6,TRIP.y-6,1.75,.5);e.slow=.4;yield .35;e.slow=1;yield .5
  yield e.say(['boy','哇——'],['boy','……没摔？'],['me','接住了。'],['boy','灯也没灭！'],['boy','每次跑到这儿，它都会灭的。'],['me','每次？'],['boy','……'],['boy','咦。我怎么会说“每次”？'])
 }
 const {g}=s,p=e.actor;e.tone(.4,.42,.62);g.fx('nova',TRIP,{c:'#9fc4ff',r:150,shake:.8});e.look(undefined,.6);e.quiet=false
 e.bark(a,'它们冲着那盏灯来的！',2.4);e.goal('护住阿鲤的灯','别让它们碰到他');let glow=1;const lose=v=>{glow=Math.max(.15,glow-.22);g.fx('smoke',s.boy,{c:'#39425e',r:26});v.aggro=p.id}
 e.way=null;const come=(k,x,y,more)=>e.runner(k,x,y,TRIP,{hits:2.6,pace:50,reached:lose,...more})
 for(const list of [[['echoes',430,286],['echoes',640,196]],[['drowned',470,372],['echoes',620,330],['echoes',690,140]],[['verger',430,290,{hits:9,pace:30}],['drowned',650,180],['drowned',610,330]]]){for(const q of list)come(...q);yield ()=>{e.meter('阿鲤的灯',glow,'#ffb37a');s.lantern.k=.3+.5*glow;return e.clear()};yield .6}
 e.goal();e.quiet=true;e.meters.clear();e.look(TRIP.x,TRIP.y,1.6,.8);yield .7
 yield e.say(['boy','它还亮着！'],['boy','我要给姐姐看。'],['boy','明天，我——']);e.toll(TRIP,0,300);e.title('十三','',1.8);yield .5
 yield* stop(e,s);const keep=e.flare(TRIP.x+4,TRIP.y,9999,26,.8,[1,.55,.25],0);yield .6;yield e.say(['me','（所有的灯都灭了。）'],['me','（只有他手里那一盏，没有。）']);keep.until=e.time+1;e.fade(1,.8);yield 1
}

function* third(e,ace,a){
 const s=evening(e,ace,a,true),{g}=s,p=e.actor;s.still=true;s.lit=true;Object.assign(s.boy,{x:360,y:352});Object.assign(p,{x:328,y:384});for(const [q,x,y] of [[s.hot,296,404],[s.A,318,418]])Object.assign(q,{x,y})
 e.look(350,372,1.5,0);e.fade(0,1);yield .9
 yield e.say(['boy','你来啦！'],['me','……你认得我？'],['boy','不认得。'],['boy','可是，我好像等了你很久。'],['me','（别人都和昨晚一样。只有他，变了一点点。）'])
 e.look(undefined,.8);e.quiet=false;e.goal('去潮生家门口','',622,360);yield reach(e,622,360,30);e.goal();e.quiet=true;e.look(652,376,1.6,.8);yield .7
 yield e.say(['mother','客人，路上看见我家潮生了吗？'],['mother','六岁，这么高。天黑就回来。'],['me','（怎么告诉她？）']);e.quiet=false;e.look(undefined,.5)
 yield e.choose([[{x:616,y:352},'“她很好。”'],[{x:628,y:392},'“她八十岁了。”'],[{x:676,y:408},'“她天黑就回。”']]);e.quiet=true;e.look(652,376,1.7,.6);yield .5
 const said=[[['me','她很好。'],['me','她在海边，每天都在等你们。'],['mother','等我们？'],['mother','不是我们在等她吗？']],
  [['me','她八十岁了。'],['mother','……'],['mother','这孩子，净说胡话。'],['mother','……她，牙口还好吗？'],['me','还好。'],['mother','那，饭要煮软一点。']],
  [['me','她天黑就回。'],['mother','哎。'],['mother','谢谢你。每次有人这么说，我心里就踏实一点。'],['mother','……我怎么说，每次？']]][e.picked]
 yield e.say(...said,['me','（她进屋去了。桌上，摆着两副碗筷。）'],['mother','不知道怎么了。'],['mother','今晚，多盛了一碗。'])
 // The lamplighter, at the last lamp.
 e.look(undefined,.8);e.quiet=false;s.wick.path=[];s.wick.moving=false;Object.assign(s.wick,{x:712,y:122,name:'点灯的人'});e.goal('追上那个点灯的','镇子东北角，最后一盏灯',698,134);yield reach(e,698,134,32);e.goal();e.quiet=true;s.wick.path=[];Object.assign(s.wick,{x:716,y:120,moving:false});e.look(706,122,1.8,.9);yield .8
 yield e.say(['me','阿芯。'],['wick','嘘，别挡着光。'],['wick','还差一盏。'],['me','是我。'],['wick','你是……来投宿的？'],['me','（她不认得你了。）'],['me','（你摸出那块打火石，放在她手心里。）'],['wick','咦。'],['wick','缺一个角。'])
 e.toll(s.wick,8,20);g.fx('rise',s.wick,{c:'#ffcf73',r:20});yield .7
 yield e.say(['me','（她从兜里掏出另一块。合上，刚刚好。）'],['wick','……'],['wick','我不记得你。'],['wick','可是我的手记得。'],['me','跟我回去。'],['wick','不行呀。'],['wick','我一走，他们今晚就没有灯了。'],['wick','你去把天点亮。'],['wick','天亮了，我就不用点灯啦。'])
 e.toll({x:730,y:60},1,120);yield .6;yield e.say(['gong','天干物燥……'],['gong','那个小孩的灯，是你动的？'],['gong','上来。']);e.fade(1,.7);yield .9
}

function* tower(e,ace,a){
 const g=e.stage(43,{x:640,y:464,a:-2.4}),p=e.actor;e.tone(.44,.46,.68,true);e.tint=[.5,.6,1];const hot=stand(e,ace,{x:664,y:486},{follow:true}),A=e.friend(a,{x:660,y:460},'follow')
 const man=e.extra('npcgong',{x:450,y:262,name:'更夫',tall:1.14,c:'#c9b98f'});e.look(480,290,1.2,0);e.fade(0,1);yield .8
 e.look(456,262,1.55,1.4);yield 1
 yield e.say(['gong','我花了多少年，才让这一晚，一点都不变。'],['gong','他们每天都高高兴兴的。到第十三下，就忘了。'],['me','阿鲤每天都摔一跤。'],['gong','……'],['gong','摔一跤，总好过没有明天。'])
 g.points=g.points.filter(b=>b!==man);e.extras=e.extras.filter(b=>b!==man);const boss=e.boss('watch',450,262,{name:'无名更夫',hits:42,mercy:true,reach:46,pace:38,tough:140,moves:[]});g.fx('nova',boss,{c:'#ffcf82',r:110,flash:.4,shake:.8});e.look(undefined,.7);e.quiet=false
 e.title('他敲两下，停一下','停的那一下，是你的',4,true);e.goal('无名更夫','他敲完一轮，要歇一口气')
 const beat=n=>(G,q)=>{e.toll(q,n,60)}
 boss.moves=[halo({r:124,inner:40,time:1.6,harm:.09,rest:.6,name:'咚'}),sweep({r:92,time:1,harm:.08,rest:.6,name:'咚咚'}),spokes({n:5,len:180,r:10,time:1.4,harm:.08,rest:.7,name:'更声'}),(G,q)=>{topple(G,q,3.4);e.bark('gong',['……几更了。','……别停。','……天，快亮了吗。'][e.rest=((e.rest??-1)+1)%3],2.2)},rain({n:5,r:25,spread:100,time:1.4,harm:.08,rest:.7,name:'落灯'})]
 yield ()=>!!boss.spent
 g.cancel(boss);e.goal();e.quiet=true;e.fade(1,.35);yield .4;g.mobs=[];beat(3)(g,boss);const sit=e.extra('npcgong',{x:450,y:276,tall:1.08,c:'#c9b98f'});Object.assign(p,{x:498,y:290,speed:0});p.a=-1.5
 for(const [q,x,y] of [[hot,530,314],[A,470,322]]){Object.assign(q,{x,y});if(q.kind!=='extra'){q.act='';q.path=[]}else q.follow=false}
 e.look(474,282,1.65,0);e.fade(0,.6);yield .8
 yield e.say(['gong','我也想过，告诉他们。'],['gong','有一年，我说了。'],['gong','他们哭了一晚上。'],['gong','第十三下一响，又全忘了。'],['gong','就我一个人记得，他们哭过。'],['me','……'],['gong','从那以后，我就不说了。'],['gong','别告诉他们。'],['gong','他们以为，明天会来。'],['me','可是阿鲤的灯，今晚没有灭。'],['gong','……'],['gong','还亮着？'],['me','还亮着。'])
 e.look(300,300,1.15,2);const far=e.flare(262,330,9999,20,.9,[1,.55,.25],1);yield 2.2
 yield e.say(['me','（他望着楼下那一点光，看了很久。）'],['gong','这么多年，头一回。'])
 e.look(474,282,1.6,1.4);yield 1
 yield e.say(['gong','你要是真想让明天来，去滩上的名字石。'],['gong','那儿有八块石头。'],['gong','有一块，是平的。'],['me','谁的名字？'],['gong','不能说。一说，他就听见了。'],['gong','……还有一句。'],['gong','借来的日子，是要还的。'],['gong','明天来的那天，这镇子，也就该走了。'],['me','（楼下，阿鲤正提着灯，朝这边挥手。）'])
 far.until=e.time+2;e.fade(.72,3);yield 1.6
 yield e.end('第八章 · 明天会来','如果明天真的来了，他们还会在吗？')
}
export const town={art:['npcace','npcforge','npcahe','npcmother','npcgong','npcwick','bustwick'],*play(e){
 const ace=e.hero===ACE?LARK:ACE,a=e.hero===BLAZE?CAMELLIA:BLAZE
 yield* first(e,ace,a,true);yield* second(e,ace,a);yield* third(e,ace,a);yield* tower(e,ace,a)
}}
