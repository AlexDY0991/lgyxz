/** 第四章 · 藏起来的清晨. All eight together for the first time. The great dragon
 * is beaten the way every dragon is; and then the last thing to do is nothing. */
import {DRAKE,LARK,WINTER,DAWN,MELODY,CAMELLIA,BLAZE,LUNA,reach} from './kit.js'
import {topple,breath,slam,spokes,rain,halo} from './moves.js'
import {heroes,dst} from '../core.js'
import {live} from '../combat.js'
const ALL=[DRAKE,CAMELLIA,BLAZE,DAWN,MELODY,WINTER,LARK,LUNA]
const touch={
 [DRAKE]:'……我也有一个，要护着的。我懂。',[LARK]:'（你没有唱词，只是轻轻地哼。它的呼吸，跟着你慢了下来。）',[WINTER]:'不冰你。你看，我把手捂热了。',
 [DAWN]:'我等这一刻等了好久。我不是来抢它的。',[MELODY]:'好了，好了。不疼了。我们都在。',[CAMELLIA]:'换我来守。你可以歇一歇了。',
 [BLAZE]:'嘘——我把刀放下了。你看，两只手都是空的。',[LUNA]:'你也是在等人回家吗？'
}
function* steps(e){
 const g=e.stage(7,{x:300,y:522,a:2.6});e.tone(.46,.38,.52,true)
 const seat=[[262,534],[334,536],[278,498],[326,500],[250,512],[346,520],[300,548],[290,512]]
 ALL.filter(h=>h!==e.hero).forEach((h,i)=>e.friend(h,{x:seat[i][0],y:seat[i][1],a:2.8}))
 e.look(410,300,1,0);e.fade(0,2);yield .8
 e.title('第四章 · 藏起来的清晨','八个人，第一次站在一起',3.2);yield 1.4;e.look(300,516,1.35,3);yield 2.4
 const L=(h,t)=>[h===e.hero?'me':h,t]
 yield e.say(L(DRAKE,'人齐了。门，交给阿芯了。'),L(BLAZE,'总算。我的脚都站麻了。'),L(WINTER,'地是烫的。可它在发抖。'),L(LUNA,'它在上面。……它在哼歌？'),L(MELODY,'不是歌。那是哄人睡觉的调子。'),L(LARK,'哄谁？'),L(CAMELLIA,'上去就知道了。盾在前，都跟紧。'),L(DAWN,'天亮以前——'),L(DAWN,'……我是说，走吧。'))
 for(const q of e.crew)q.act='follow'
 e.look(undefined,.8);e.quiet=false
 e.goal('一起冲上去','八个人，一条路',340,440);yield reach(e,340,440,60)
 const mob=list=>{for(const [k,x,y,more] of list)e.foe(k,x,y,{hits:3.4,...more})}
 mob([['drake',330,370],['drake',362,380],['drake',392,360],['spark',310,350],['spark',410,380],['acolyte',360,340]])
 yield ()=>e.clear();e.bark(BLAZE===e.hero?DAWN:BLAZE,'这才像话！再来！',2);yield .5
 mob([['hound',300,300],['hound',330,290],['hound',420,300],['hound',450,320],['drake',360,290],['drake',390,290],['spark',480,350],['spark',290,330],['acolyte',430,280],['acolyte',310,280]])
 yield ()=>e.clear();e.bark(LARK===e.hero?MELODY:LARK,'跟着拍子打！一、二、三——',2.2);yield .5
 mob([['devour',400,300,{hits:11,name:'守阶的吞火者',scale:1.15}],['devour',470,330,{hits:11}],['hound',330,300],['hound',360,280],['spark',520,330],['spark',310,320],['acolyte',450,270],['drake',380,320],['drake',430,340]])
 yield ()=>e.clear();yield .8
}
function* altars(e){
 const g=e.g,suns=[{x:287,y:271},{x:573,y:335},{x:464,y:373}],pairs=[[DRAKE,CAMELLIA],[WINTER,MELODY],[BLAZE,LUNA]]
 e.goal();e.quiet=true;e.look(430,300,1.05,1);yield 1.2
 yield e.say(['me','三座日坛，全灭了。'],[DAWN===e.hero?LARK:DAWN,'要三座一起亮，才照得见它。'],['me','那就得有人留下来守着。'])
 e.look(undefined,.8);e.quiet=false
 for(const [n,sun] of suns.entries()){
  const b={id:'sun'+n,kind:'mechanism',lit:false,marked:true,name:'日坛',...sun};g.points.push(b)
  e.goal('点亮日坛',(n+1)+' / 3 · 站在里面，别离开',sun.x,sun.y);yield reach(e,sun.x,sun.y,34)
  const hot=e.flare(sun.x,sun.y,900,26,.4,[1,.6,.22],0);let warm=0;const from=e.time;let next=e.time+.6,k=0;e.tip=()=>({go:[sun.x,sun.y+6]})
  yield ()=>{
   const near=e.near(sun.x,sun.y,46);warm=Math.max(0,Math.min(1,warm+(near?1/(30*9):-1/(30*14))))
   e.meter('日坛',warm,'#ffb35a');hot.r=26+34*warm;hot.k=.4+.6*warm
   if(e.time>next&&k<7&&warm<.9){next=e.time+1.15;const a=k++*2.4+n,q={x:sun.x+Math.sin(a)*74,y:sun.y+Math.cos(a)*50};if(g.grid.open(q.x,q.y))e.foe(['hound','drake','spark'][k%3],q.x,q.y,{hits:2.6})}
   return warm>=1
  }
  e.tip=null;e.meters.clear();b.lit=true;b.marked=false;hot.r=70;hot.k=.95;g.fx('nova',sun,{c:'#ffc76a',r:130,flash:.5,shake:.5,toll:3+n*2})
  yield ()=>e.clear()
  if(n<2){
   // The player decides who stays behind here.
   const here=pairs.flat().filter(h=>e.who(h)&&h!==e.hero&&e.who(h).act==='follow').slice(0,2)
   e.goal('谁留下来守这里？','走到那个人身边，点“互动”')
   for(const [i,h] of here.entries()){const q=e.who(h);Object.assign(q,{act:'',route:null,input:{}});q.stay={x:sun.x+(i?34:-34),y:sun.y+22};if(g.grid.open(q.stay.x,q.stay.y))Object.assign(q,q.stay)}
   yield .3;yield e.choose(here.map(h=>[{x:e.who(h).x,y:e.who(h).y},heroes[h-1].name]))
   const q=e.who(here[e.picked]);Object.assign(q,{act:'hold',post:{x:q.x,y:q.y}});e.who(here[1-e.picked]).act='follow'
   e.bark(q.hero,{[DRAKE]:'去吧。这里过不去人。',[CAMELLIA]:'好。花不落，灯不灭。',[WINTER]:'嗯。这里会很凉快。',[MELODY]:'快去快回。我唱着歌等。',[BLAZE]:'留我？……行，这儿归我了！',[LUNA]:'我会一直摇铃。你们听得见的。'}[q.hero],2.8);yield .6
  }
 }
}
function* dragon(e){
 const g=e.g,at={x:430,y:292};e.goal();e.quiet=true;e.look(at.x,at.y,1.15,1.2);e.tone(.34,.28,.44);yield 1.4
 g.fx('nova',at,{c:'#ff7a3a',r:200,flash:.6,shake:1.2})
 const wyrm=e.boss('wyrm',at.x,at.y,{name:'蚀日古龙',hits:150,mercy:true,reach:70,pace:26,tough:9999,moves:[]});g.fx('smoke',wyrm,{c:'#3a2a30',r:80});yield 1.6
 e.title('蚀日古龙','',2.6,true);yield 2.2;e.look(undefined,.8);e.quiet=false
 wyrm.moves=[breath({harm:.14}),slam({r:42,harm:.13}),spokes({n:6,harm:.12}),rain({n:6,harm:.11,name:'落火'})];wyrm.attackAt=g.t+1
 e.goal('蚀日古龙','大家都在。放手去打')
 const core=e.flare(wyrm.x,wyrm.y,1e5,38,.95,[1.1,.8,.42],0),glow=()=>{const a=wyrm.a||0;core.x=wyrm.x-Math.sin(a)*6;core.y=wyrm.y-Math.cos(a)*4;core.r=38+4*Math.sin(e.time*3)}
 yield ()=>{glow();return wyrm.hp<wyrm.mhp*.62}
 g.fx('nova',wyrm,{c:'#ffb35a',r:160,flash:.5,shake:1});e.bark(e.hero===LUNA?MELODY:LUNA,'它肚子里，是亮的！',2.6)
 wyrm.moves=[halo({r:130,inner:46,harm:.13}),breath({harm:.14}),rain({n:8,harm:.11,name:'落火'}),slam({r:44,harm:.13}),spokes({n:8,r:11,harm:.12})]
 for(const [k,x,y] of [['hound',330,300],['hound',520,340],['spark',350,340],['drake',480,370]])e.foe(k,x,y,{hits:2.6})
 yield ()=>{glow();return wyrm.hp<wyrm.mhp*.32}
 e.bark(e.hero===WINTER?DAWN:WINTER,'它一直背对着我们。……它在挡什么？',3)
 wyrm.pace=0;wyrm.shell=1e9;wyrm.moves=[halo({r:120,inner:48,time:2,harm:.08}),halo({r:150,inner:60,time:2,harm:.08})]
 yield ()=>{glow();return wyrm.spent||wyrm.hp<wyrm.mhp*.12}
 // Enough.
 e.goal();e.quiet=true;g.cancel(wyrm);g.mobs=g.mobs.filter(v=>v===wyrm);wyrm.dummy=true;wyrm.moves=null;wyrm.speed=0;e.look(wyrm.x,wyrm.y,1.3,1)
 for(const q of e.crew)Object.assign(q,{act:'',route:null,lock:0,input:{}})
 yield .6;const L=(h,t,alt)=>[h===e.hero?alt||DRAKE:h,t]
 yield e.say(L(MELODY,'停！都停手！',LARK),L(BLAZE,'再一下它就——',DAWN),L(MELODY,'你们看它的爪子。',LARK),L(MELODY,'它没有在打我们。它在护着肚子。',LARK),L(DRAKE,'……都把兵器放下。',CAMELLIA),['me','我过去。'])
 e.look(undefined,.8);e.quiet=false
 let trust=0,scold=0;const p=e.actor,near=()=>dst(p,wyrm)
 if(near()<96){const a=Math.atan2(p.x-wyrm.x,(p.y-wyrm.y)/.676);e.quiet=true;g.impel(p,{x:Math.max(300,Math.min(540,wyrm.x+Math.sin(a)*110)),y:Math.max(270,Math.min(385,wyrm.y+Math.abs(Math.cos(a))*110*.676))},60,.5,.2);g.fx('nova',wyrm,{c:'#ff9a5a',r:110,flash:.3,shake:.6});yield .9;e.quiet=false}
 e.goal('慢慢走过去','什么都别按。只是走过去',wyrm.x,wyrm.y+20);e.hint('stick','只推摇杆，不要出手','只用 W A S D，不要出手')
 e.gentle=true;e.used={}
 const spot={x:wyrm.x,y:Math.min(390,wyrm.y+34)}
 e.tip=()=>({go:[spot.x,spot.y],stay:true})
 yield ()=>{
  glow();const d=near(),hit=e.struck(0)||e.struck(1)||e.struck(2)||e.struck(3)||e.struck('hold')
  if(hit&&e.time-scold>2.5){scold=e.time;trust=Math.max(0,trust-.3);g.fx('nova',wyrm,{c:'#ff7a3a',r:90,flash:.4,shake:.7});e.bark('dragon','（它把身子蜷得更紧了）',2.2)}
  trust=Math.max(0,Math.min(1,trust+(d<58&&!hit?1/(30*4.5):d<110?1/(30*16):-1/(30*20))));e.meter('它的戒心',1-trust,'#ff9a5a')
  if(trust>.4&&e.hintNow)e.hint()
  return trust>=1&&d<64
 }
 e.gentle=false;e.tip=null;e.meters.clear();e.hint();e.goal('把手放上去','',spot.x,spot.y)
 yield e.press({x:e.actor.x,y:e.actor.y},'把手放上去',{hint:false})
 e.goal();e.quiet=true;e.look(wyrm.x,wyrm.y+8,1.6,1.2);yield 1.2
 yield e.say(['me',touch[e.hero]],['dragon','……'],['dragon','（它慢慢地，松开了爪子）'])
 // Morning.
 let k=0;e.each=()=>{k=Math.min(1,k+1/(30*5));core.x=wyrm.x;core.y=wyrm.y;core.r=40+190*k;core.k=1.1+.5*k;core.c=[1.1,.82,.5]}
 e.tone(1.12,1.02,.9);e.look(400,300,.86,5);g.fx('nova',wyrm,{c:'#ffe9b0',r:120,flash:.5});yield 1.2
 for(let n=0;n<4;n++){e.toll(wyrm,1+n*2,150+60*n);yield .9}
 e.title('天亮了','',4,false);yield 3.6
 const J=(h,t,alt)=>[h===e.hero?alt||LARK:h,t]
 e.look(e.actor.x,e.actor.y,1.3,1.6);yield 1.4
 yield e.say(J(BLAZE,'……哇。',DAWN),J(LUNA,'爹，你有白头发了。',CAMELLIA),J(DRAKE,'天太黑，你才没看见。'),['me','它没有吃掉清晨。它把清晨藏在肚子里，藏了这么多天。'],J(CAMELLIA,'为了不让谁拿走？',WINTER),['dragon','……藏……好了……'],['dragon','他……还会来……'],['dragon','拿它……换一个……昨天……'],['me','谁会来？'],['me','（它已经睡着了）'])
 e.each=null
}
function* arrow(e){
 const g=e.g,self=e.hero===DAWN,bow=e.who(DAWN),p=e.actor
 if(!self){Object.assign(bow,{x:Math.max(290,Math.min(540,p.x+34)),y:p.y});bow.a=1.2}
 e.tone(1.12,1.02,.9,true);e.look(bow.x,bow.y,1.4,1);yield 1
 yield e.say([self?'me':DAWN,'天亮了，我得射一箭。每天早上都这样。'],[self?LARK:'me',self?'我帮你数。':'我帮你数。'])
 g.fx('bolt',bow,{to:{x:Math.min(640,bow.x+150),y:Math.max(200,bow.y-110)},c:'#ffe2a0'});e.look(bow.x+60,bow.y-60,1.05,1.6)
 for(const n of ['一','二','三','四','五','六']){e.title(n,'',1.1,true);yield 1.05}
 yield .5;yield e.say([self?'me':DAWN,'……六。'],[self?LARK:'me','以前是几？'],[self?'me':DAWN,'三。'],[self?'me':DAWN,'天亮了，它应该快起来才对。'])
 e.look(410,300,.9,4);e.fade(.72,3);yield 1.6
 yield e.end('第四章 · 藏起来的清晨','清晨回来了。它到底，在躲谁？')
}
export const morning={art:['bust1','bust7','bust8','bust9','bust10','bust11','bust12','bust13'],*play(e){yield* steps(e);yield* altars(e);yield* dragon(e);yield* arrow(e)}}
