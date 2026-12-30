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
const talk=e=>({
 forge:[['forge','小兄弟，让一让火。明早要交货。'],[BLAZE,'师傅，这把刀……'],['forge','好看吧？就差一锤。'],[BLAZE,'刀柄上，怎么没有字？'],['forge','还没想好写什么。'],e.hero===BLAZE?['note','（你把自己那把刀，往身后藏了藏。）']:['note','（裴燃把自己那把刀，往身后藏了藏。）'],[BLAZE,'……您慢慢想。']],
 boy:[['boy','你看我的灯！走快了，鱼会游！'],['me','真的在游。'],['boy','等姐姐回来，我第一个给她看。'],['me','姐姐叫什么？'],['boy','潮生。跟爹打鱼去了。']],
 mother:[['mother','客人，路上看见我家潮生没有？六岁，这么高。'],['mother','两条辫子，一边高一边低。早上我梳急了。'],['me','……今晚是什么日子？'],['mother','大潮啊。灶上给她留了饭。']]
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

function* first(e,ace,a){
 const s=evening(e,ace,a),{g}=s
 e.look(240,470,1.15,0);e.fade(0,2);yield .8
 e.title('第八章 · 明天会来','水底下的镇子，家家亮着灯',3.2);yield 3.2
 yield e.say([ace,'这水底下，怎么是干的？'],a===CAMELLIA?[CAMELLIA,'有人家在做饭。']:[BLAZE,'好香啊！谁家炖肉？'])
 e.look(300,440,1.3,1);yield .8;e.bark('me','阿芯！',1.8);yield 1.5;e.bark('note','（他没有回头。）',2);e.look(undefined,.9);yield .8;e.quiet=false
 const lines=talk(e),where={forge:[272,178],boy:null,mother:[626,360]},label={forge:'铁匠',boy:'提灯的小孩',mother:'门口的女人'};let left=['forge','boy','mother']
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
 yield e.say(['boy','我的鱼……'])
 yield* strokes(e,11,12,1);e.toll(TRIP,0,300);e.title('十三','',2.2);yield* strokes(e,13,13,.5);yield* stop(e,s)
 yield e.say(['note','（所有人都停住了。笑到一半的，哭到一半的。）']);e.fade(1,.7);yield 1
}

function* second(e,ace,a){
 let s,ok=false,n=0
 while(!ok){
  s=evening(e,ace,a);const g=s.g,p=e.actor;e.look(240,470,1.15,0);e.fade(0,1);yield 1
  if(!n){
   yield e.say([ace,'这水底下，怎么是干的？'],['me','你说过了。'],[ace,'我刚到，说什么了？'],...(a===CAMELLIA?[[CAMELLIA,'有人家在做饭。']]:[[BLAZE,'好香啊！谁家——']]),['me','炖肉。'],[a,'你怎么知道？'])
  }else yield e.say([ace,'这水底下，怎么是干的？'],['note','（没赶上。再来一次。）'])
  n++;e.look(undefined,.6);e.quiet=false;e.title('第十下，他会摔倒','赶在那之前，站到井的东边去',4,true);e.goal('去接住阿鲤','井的东边，他摔倒的地方',TRIP.x,TRIP.y+4)
  // The night does not like to be changed.
  let count=0,next=g.t+1.2;const sent=[[300,430],[420,340],[520,300]],asked=new Set();e.bark('boy','你看我的灯！走快了，鱼会游！',2.6)
  e.tip=()=>({go:[TRIP.x,TRIP.y+4],stay:true})
  yield ()=>{
   for(const [i,[x,y]] of sent.entries())if(!asked.has(i)&&e.near(x,y,70)){asked.add(i);for(let k=0;k<2;k++)e.foe(i===1?'echoes':'drowned',x+20+k*18,y-14+k*14,{hits:2.4,hurt:.5})}
   if(g.t>=next){next=g.t+2.3;count++;e.meter('钟声  '+(count-1));e.meter('钟声  '+count,count/13,'#ffd482');e.toll({x:p.x,y:p.y-60},1,46)}
   if(count===9&&!s.still&&g.t>next-1.1){s.still=true;s.boy.path=[];Object.assign(s.boy,{x:480,y:288});e.go(s.boy,[[TRIP.x,TRIP.y]],96)}
   return count>=10
  }
  e.tip=null;yield .15;ok=e.near(TRIP.x,TRIP.y+4,34)
  if(!ok){s.lit=false;s.lantern.until=e.time;e.bark('boy','我的鱼……',2.4);e.look(TRIP.x,TRIP.y,1.3,.7);yield 1.8;yield* stop(e,s);e.fade(1,.6);yield .8;continue}
  g.mobs=[];e.meters.clear();e.quiet=true;e.goal();s.boy.path=[];s.boy.moving=false;Object.assign(s.boy,TRIP);Object.assign(p,{x:TRIP.x+22,y:TRIP.y+8,speed:0});p.a=-1.5;g.fx('rise',TRIP,{c:'#ffc27a',r:30});e.look(TRIP.x+6,TRIP.y-6,1.75,.5);e.slow=.4;yield .35;e.slow=1;yield .5
  yield e.say(['boy','哇——……没摔？'],['me','接住了。'],['boy','灯也没灭！它每次到这儿都灭的。'],['me','每次？'],['boy','……我说了每次吗？'])
 }
 const {g}=s,p=e.actor;e.tone(.4,.42,.62);g.fx('nova',TRIP,{c:'#9fc4ff',r:150,shake:.8});e.look(undefined,.6);e.quiet=false
 e.bark(a,a===CAMELLIA?'它们冲着灯来的，都到我后头去！':'它们冲着灯来的！',2.6);e.goal('护住阿鲤的灯','别让它们碰到他');let glow=1;const lose=v=>{glow=Math.max(.15,glow-.22);g.fx('smoke',s.boy,{c:'#39425e',r:26});v.aggro=p.id}
 e.way=null;const come=(k,x,y,more)=>e.runner(k,x,y,TRIP,{hits:2.6,pace:50,reached:lose,...more})
 let cried=false;for(const list of [[['echoes',430,286],['echoes',640,196]],[['drowned',470,372],['echoes',620,330],['echoes',690,140]],[['verger',430,290,{hits:9,pace:30}],['drowned',650,180],['drowned',610,330]]]){for(const q of list)come(...q);if(!cried&&list.length>2){cried=true;e.bark('boy','别碰我的鱼！',2.2)}yield ()=>{e.meter('阿鲤的灯',glow,'#ffb37a');s.lantern.k=.3+.5*glow;return e.clear()};yield .6}
 e.goal();e.quiet=true;e.meters.clear();e.look(TRIP.x,TRIP.y,1.6,.8);yield .7
 yield e.say(['boy','还亮着。我要举着，等姐姐。']);e.toll(TRIP,0,300);e.title('十三','',1.8);yield .5
 yield* stop(e,s);const keep=e.flare(TRIP.x+4,TRIP.y,9999,26,.8,[1,.55,.25],0);yield .6;yield e.say(['note','（满街的灯都灭了。他手里那一盏，没有。）']);keep.until=e.time+1;e.fade(1,.8);yield 1
}

function* third(e,ace,a){
 const s=evening(e,ace,a,true),{g}=s,p=e.actor;s.still=true;s.lit=true;Object.assign(s.boy,{x:360,y:352});Object.assign(p,{x:328,y:384});for(const [q,x,y] of [[s.hot,296,404],[s.A,318,418]])Object.assign(q,{x,y})
 e.look(350,372,1.5,0);e.fade(0,1);yield .9
 yield e.say(['boy','你来啦！'],['me','你认得我？'],['boy','不认得。'],['boy','……你是左手接的我。'])
 e.look(undefined,.8);e.quiet=false;e.goal('去潮生家门口','',622,360);yield reach(e,622,360,30);e.goal();e.quiet=true;e.look(652,376,1.6,.8);yield .7
 yield e.say(['mother','客人，路上看见我家潮生没有？']);e.quiet=false;e.look(undefined,.5)
 yield e.choose([[{x:616,y:352},'“她很好。”'],[{x:628,y:392},'“她八十岁了。”'],[{x:676,y:408},'“她天黑就回。”']]);e.quiet=true;e.look(652,376,1.7,.6);yield .5
 const said=[[['mother','你见着她了？她吃饭了没有？'],['me','她老问别人吃了没有。'],['mother','……像我。']],[['mother','客人喝多了吧。'],['note','（她转身进屋。又走了回来。）'],['mother','……她牙还好吗？'],['me','还行。'],['mother','那饭得煮软一点。']],[['mother','哎。每晚都有人这么跟我说。'],['me','每晚？'],['mother','……今晚。我说今晚。']]][e.picked]
 yield e.say(...said,['note','（她去盛饭。）'],['mother','怪了，我怎么多盛了一碗。'])
 // The lamplighter, at the last lamp.
 e.look(undefined,.8);e.quiet=false;s.wick.path=[];s.wick.moving=false;Object.assign(s.wick,{x:712,y:122,name:'点灯的人'});e.goal('追上那个点灯的','镇子东北角，最后一盏灯',698,134);yield reach(e,698,134,32);e.goal();e.quiet=true;s.wick.path=[];Object.assign(s.wick,{x:716,y:120,moving:false});e.look(706,122,1.8,.9);yield .8
 yield e.say(['wick','您让一让，挡着光了。……不好意思啊。'],['me','是我。'],['wick','您是来住店的吧？店在那头。'],['note','（你把那块打火石，放在他手心里。）'],['wick','缺了一个角。'])
 e.toll(s.wick,8,20);g.fx('rise',s.wick,{c:'#ffcf73',r:20});yield .7
 yield e.say(['note','（他从兜里摸出另一块。合上，刚刚好。）'],['wick','……我认识您吗？'],['me','认识。跟我回去。'],['wick','不行啊。我走了，他们今晚就没有灯了。'],['me','就一晚。'],['wick','他们就只有这一晚呀。'],['note','（他把打火石还给你。）'],['wick','这块您收着。哪天我没来……'],['wick','……这话我是不是说过？'])
 e.toll({x:730,y:60},1,120);yield 1.2;e.fade(1,.7);yield .9
}

function* tower(e,ace,a){
 const g=e.stage(43,{x:640,y:464,a:-2.4}),p=e.actor;e.tone(.44,.46,.68,true);e.tint=[.5,.6,1];const hot=stand(e,ace,{x:664,y:486},{follow:true}),A=e.friend(a,{x:660,y:460},'follow')
 const man=e.extra('npcgong',{x:450,y:262,name:'更夫',tall:1.14,c:'#c9b98f'});e.look(480,290,1.2,0);e.fade(0,1);yield .8
 e.look(456,262,1.55,1.4);yield 1
 yield e.say(['gong','那孩子的灯，是你动的？'],['gong','我敲了这么多年，一晚都没有错过。谁在哪儿笑，谁在哪儿摔，都对得上。'],['me','阿鲤每晚都摔一跤。'],['gong','摔一跤怎么了？摔完了，有人扶。'])
 g.points=g.points.filter(b=>b!==man);e.extras=e.extras.filter(b=>b!==man);const boss=e.boss('watch',450,262,{name:'无名更夫',hits:42,mercy:true,reach:46,pace:38,tough:140,moves:[]});g.fx('nova',boss,{c:'#ffcf82',r:110,flash:.4,shake:.8});e.look(undefined,.7);e.quiet=false
 e.title('他敲两下，停一下','停的那一下，是你的',4,true);e.goal('无名更夫','他敲完一轮，要歇一口气')
 const beat=n=>(G,q)=>{e.toll(q,n,60)}
 boss.moves=[halo({r:124,inner:40,time:1.6,harm:.09,rest:.6,name:'咚'}),sweep({r:92,time:1,harm:.08,rest:.6,name:'咚咚'}),spokes({n:5,len:180,r:10,time:1.4,harm:.08,rest:.7,name:'更声'}),(G,q)=>{topple(G,q,3.4);e.bark('gong',['……几更了。','别停。','天，快亮了吗。'][e.rest=((e.rest??-1)+1)%3],2.2)},rain({n:5,r:25,spread:100,time:1.4,harm:.08,rest:.7,name:'落灯'})]
 yield ()=>!!boss.spent
 g.cancel(boss);e.goal();e.quiet=true;e.fade(1,.35);yield .4;g.mobs=[];beat(3)(g,boss);const sit=e.extra('npcgong',{x:450,y:276,tall:1.08,c:'#c9b98f'});Object.assign(p,{x:498,y:290,speed:0});p.a=-1.5
 for(const [q,x,y] of [[hot,530,314],[A,470,322]]){Object.assign(q,{x,y});if(q.kind!=='extra'){q.act='';q.path=[]}else q.follow=false}
 e.look(474,282,1.65,0);e.fade(0,.6);yield .8
 yield e.say(['gong','有一年，我跟他们说了。'],['me','说什么？'],['gong','说他们是怎么回事。哭了一晚上。铁匠把炉子都砸了。'],['gong','第二天晚上，炉子好好的。他问我，吃了没有。'],['gong','我就没再说过。'],['me','阿鲤的灯，今晚没有灭。'],['gong','胡说。'])
 e.look(300,300,1.15,2);const far=e.flare(262,330,9999,20,.9,[1,.55,.25],1);yield 2.2
 yield e.say(['note','（他走到栏杆边上，往下看了很久。）'],['gong','……几更了？'],['me','过了三更了。'],['gong','过了三更了，还亮着。'])
 e.look(474,282,1.6,1.4);yield 1
 yield e.say(['gong','滩上有八块石头，一块是平的。去看看吧。'],['me','是谁的？'],['gong','不能说。一说，他就听见了。'],['gong','还有。明天要是真来了，这镇子就该走了。你想好。'],['note','（楼下，阿鲤举着灯，朝这边挥手。更夫抬起手，也挥了挥。）'])
 far.until=e.time+2;e.fade(.72,3);yield 1.6
 yield e.end('第八章 · 明天会来','明天要是来了，他们还在吗？')
}
export const town={art:['npcace','npcforge','npcahe','npcmother','npcgong','npcwick','bustwick'],*play(e){
 const ace=e.hero===ACE?LARK:ACE,a=e.hero===BLAZE?CAMELLIA:BLAZE
 yield* first(e,ace,a);yield* second(e,ace,a);yield* third(e,ace,a);yield* tower(e,ace,a)
}}
