/** 第十章 · 第十四下. The man upstairs has not dared to stop counting. He calls
 * names, and whoever is called is put away where nothing can happen to them.
 * Nobody beats him: the people he keeps ask him to put his hand down. */
import {ACE,BLAZE,LARK,CAMELLIA,DRAKE,MELODY,DAWN,WINTER,LUNA,stand,walk} from './kit.js'
import {spokes,rain,halo,sweep,topple} from './moves.js'
import {live} from '../combat.js'
import {heroes} from '../core.js'
const PALE=[.34,.64,1.3],BELL={x:446,y:204}
const nameOf=h=>heroes[h-1].name

function* stairs(e,ace,crew){
 const g=e.stage(47,{x:690,y:520,a:-2.4}),p=e.actor;e.tone(.36,.42,.74,true);e.tint=[.42,.56,1]
 const at=[[716,536],[668,540],[734,512]],men=crew.map((h,i)=>stand(e,h,{x:at[i][0],y:at[i][1]},{follow:true}))
 const man=e.extra('npckeeper',{x:449,y:262,name:'',tall:1.2,c:'#9fb0e8'});for(let i=0;i<5;i++)e.hang(330+i*60,176-Math.abs(i-2)*-5,{h:60+i%2*14,size:1,lit:.35,swing:.08})
 e.look(449,250,1.05,0);e.fade(0,2);yield .8;e.title('第十章 · 第十四下','浪停在半空。楼上有人在数钟',3.4);yield 3.2
 for(const n of ['九。','十。','十一。']){e.toll(BELL,3,90);e.bark('keeper',n,1.2);yield 1.25}
 e.look(undefined,1);e.quiet=false;e.goal('走上去','',520,372);e.way={x:520,y:372};yield ()=>e.near(520,372,36);e.way=null;e.goal();e.quiet=true
 e.look(470,296,1.45,1);yield .8
 yield e.say(['keeper','来了？第三级台阶是松的，没绊着吧？'],['keeper','路上冷不冷？'],['me','你认得我们？'],['keeper','名单上有。'],['keeper','那孩子，是你接住的？'],['me','嗯。'],['keeper','谢谢。我每天晚上，都看着他摔。'],['me','停手吧。外头的天，一天比一天短了。'],['keeper','他们在吃饭。等他们吃完。'],['me','他们每晚都在吃饭。'],['note','（他没有接话。）'],['keeper','你们也别走了，外头多危险。我先把你们收起来。'])
 return {g,men,man}
}

function* roll(e,ace,crew,{g,men,man}){
 const p=e.actor;g.points=g.points.filter(b=>b!==man);e.extras=e.extras.filter(b=>b!==man)
 const v=e.boss('keeper',449,270,{name:'第八守钟人',hits:52,mercy:true,reach:52,pace:32,tough:9999,moves:[]});g.fx('nova',v,{c:'#9fb0ff',r:150,flash:.5,shake:1.2});e.look(undefined,.7);e.quiet=false
 e.title('他在点名','点到谁，谁就会被关进钟罩。先把人救出来',4.6,true)
 let count=0,next=g.t+2;const call=[3,6,9],jars=[]
 const words=['别怕。里头不冷。','睡一觉就好了。','都记着呢。一个都不会少。'],shout={[ACE]:'这里头没有人看！',[BLAZE]:'别让我在里头等！',[LARK]:'太静了。……你别停，继续说话。',[CAMELLIA]:'放我出去！我还在岗上！'}
 v.moves=[halo({r:128,inner:42,time:1.6,harm:.09,rest:.8,name:'一下'}),sweep({r:92,time:1.05,harm:.09,rest:.8,name:'又一下'}),spokes({n:6,len:200,r:10,time:1.5,harm:.09,rest:.9,name:'十二格'}),rain({n:5,r:25,spread:110,time:1.4,harm:.09,rest:.9,name:'停住的雨'})]
 yield ()=>{
  const shut=jars.filter(q=>live(q)).length;v.shell=shut||v.hp<v.mhp*(1-(jars.length+1)/4)?1e9:0
  if(!shut&&g.t>=next&&count<12){
   count++;next=g.t+1.75;e.toll(BELL,3,70);e.meter('钟声  '+(count-1));e.meter('钟声  '+count,count/13,'#9fb0ff')
   const i=call.indexOf(count)
   if(i>=0){
    const h=crew[i],q=men[i];e.title(nameOf(h),'',1.8);e.bark('keeper',words[i],2.8)
    if(q.kind==='extra')Object.assign(q,{follow:false,path:[],moving:false,ghost:PALE});else Object.assign(q,{act:'hold',post:{x:q.x,y:q.y}})
    const jar=e.foe('jar',q.x,q.y+3,{hits:7,name:'关着'+nameOf(h)+'的钟罩'});Object.assign(jar,{attackAt:Infinity,pace:0,held:q,who:h});jars.push(jar);g.fx('nova',q,{c:'#9fb0ff',r:60,flash:.4});e.goal('打碎钟罩',nameOf(h)+'被关在里面',q.x,q.y)
   }
  }
  for(const jar of jars)if(!live(jar)&&jar.held){
   const q=jar.held;jar.held=null;if(q.kind==='extra')Object.assign(q,{follow:true,ghost:null});else q.act='follow';e.toll(q,8,60);next=g.t+1.4;v.hp=Math.min(v.hp,v.mhp*(1-jars.length/4+.12));topple(g,v,3);e.goal('第八守钟人','他每数三下，就点一个名字')
   e.bark(jar.who,shout[jar.who],2.6)
  }
  if(!e.goalNow)e.goal('第八守钟人','他每数三下，就点一个名字')
  return !!v.spent
 }
 g.cancel(v);e.meters.clear();e.goal();e.quiet=true;g.mobs=g.mobs.filter(q=>q===v)
 e.toll(BELL,2,150);e.title('十二','',1.8);yield 1.6
 return v
}

function* ask(e,ace,crew,{g,men}){
 const p=e.actor;e.fade(1,.5);yield .7;g.mobs=[];const man=e.extra('npckeeper',{x:449,y:236,name:'',tall:1.2,c:'#9fb0e8'})
 const place=(q,x,y)=>{Object.assign(q,{x,y});q.path=[];q.moving=false;q.follow=false;if(q.kind!=='extra'){q.act='hold';q.post={x,y}}}
 Object.assign(p,{x:470,y:286,speed:0});p.a=-1.8;men.forEach((q,i)=>place(q,...[[512,280],[418,300],[536,306]][i]))
 e.look(456,244,1.5,0);e.fade(0,.8);yield .9
 yield e.say(['note','（他的手举着，没有落下来。）'],['keeper','我问你。名单上要是有你的朋友，你敲不敲？'])
 e.quiet=false;e.look(undefined,.5);yield e.choose([[{x:440,y:304},'“敲。”'],[{x:476,y:318},'“不敲。”'],[{x:508,y:304},'“不知道。”']]);e.quiet=true;e.look(456,244,1.55,.6);yield .5
 yield e.say(...[[['keeper','嗯。我那会儿也没想。']],[['keeper','你看着他们说。'],['note','（你看着他们。你没有说。）']],[['keeper','我也不知道。敲到今天，也不知道。']]][e.picked],['me','你问过他们吗？'],['keeper','问什么？'],['me','要不要明天。'])
 // Down in the street somebody has stopped beating his gong.
 e.look(300,420,1.05,2);yield 1.4;const far=e.flare(212,440,9999,24,.9,[1,.55,.25],1);e.bark('gong','天——亮——啦——！',3.2);yield 2.6
 yield e.say(['keeper','……他喊错了。'],['mother','哎，听见啦！碗都洗好啦！'],['forge','炉子封了！'],['boy','楼上的叔叔！你下来呀！'])
 e.look(456,240,1.7,1.4);yield 1.1
 yield e.say(['keeper','他们知道了？'],['me','更夫说的。'],['keeper','哭了没有？'],['me','没有。'],['note','（他的手还举着。）'],['me','放下来吧。'],['keeper','放不下来。不是不肯。举太久了。'])
 // Everyone at the bell, and one stroke.
 men.forEach((q,i)=>walk(e,q,[[[404,222],[492,222],[520,236]][i]],70));e.look(452,222,1.35,1);e.quiet=false;e.goal('一起敲','不是多敲一下。是陪他把这一下敲完',450,250);yield e.press({x:450,y:252},'一起敲');e.goal();e.quiet=true;yield .4
 // The other four have come up the stairs behind them.
 const rest=[MELODY,DAWN,LUNA,DRAKE,CAMELLIA,WINTER,LARK,BLAZE].filter(h=>h!==e.hero&&!crew.includes(h)).slice(0,4),from=[[640,430],[664,412],[620,452],[684,440]],to=[[380,250],[402,286],[528,268],[500,302]]
 e.look(590,392,1.15,.8);const four=rest.map((h,i)=>stand(e,h,{x:from[i][0],y:from[i][1]}));yield .9
 const first=rest.includes(DAWN)?DAWN:LUNA,second=rest.includes(MELODY)?MELODY:LUNA
 yield e.say(['note','（楼梯上全是脚步声。）'],[first,'等等！跑了一路，就差这一下是吧！'],[second,'来了来了，都来了！'],['keeper','……七，八。'],['keeper','好久没有这么多人了。'])
 e.look(452,232,1.3,1.2);four.forEach((q,i)=>walk(e,q,[to[i]],96));yield 2.2;yield e.say(['note','（八只手，一起扶住他的手。）'])
 e.slow=.4;for(let i=0;i<8;i++){const a=Math.PI*(1+i/7);e.flare(BELL.x+92*Math.cos(a),BELL.y+44+40*Math.sin(a),3.4,22,1,[1,.78,.4],1);yield .1}
 e.slow=1;e.toll(BELL,0,320);g.fx('nova',BELL,{c:'#ffe2ad',r:320,flash:1,shake:1.6});e.title('十三','',2.8);e.tone(.72,.6,.62);e.tint=[1,.76,.52];far.until=e.time+3;yield 2.6
 yield e.say(['keeper','落下来了。'],['me','疼吗？'],['keeper','麻。'],['keeper','你们去送送他们吧。我就不去了。'],['me','为什么？'],['keeper','我去了，又得数一遍人。'])
 e.fade(1,1);yield 1.2
}

function* farewell(e,ace,crew){
 const g=e.stage(41,{x:470,y:306,a:.2}),p=e.actor;e.tone(.78,.72,.74,true);e.tint=[1,.84,.66];const at=[[446,322],[474,330],[430,300]],men=crew.map((h,i)=>stand(e,h,{x:at[i][0],y:at[i][1]},{}))
 const mk=(art,x,y,tall,name)=>e.extra(art,{x,y,tall,name,pace:x}),smith=mk('npcforge',556,300,1.05,'铁匠'),mum=mk('npcmother',600,316,1,'潮生娘'),boy=mk('npcahe',584,332,.76,'阿鲤'),gong=mk('npcgong',640,296,1,'更夫'),more=[mk('npc4',620,330,1,''),mk('npc5',528,276,.98,'')]
 const lamp=e.flare(boy.x+4,boy.y,9999,26,.7,[1,.55,.25],0);for(const [x,y] of [[440,374],[548,300],[640,372],[380,300]])e.lamp(x,y);e.lamps.forEach(b=>b.lit=true);const wick=e.extra('npcwick',{x:398,y:306,tall:.8,name:'阿芯',c:'#ffcf73'})
 e.look(560,310,1.2,0);e.fade(0,2.4);yield 1;e.title('潮水来了','没有人跑',3);yield 3
 yield e.say(['note','（他们关好门，把门口的灯，一盏一盏吹灭。）'])
 e.look(556,304,1.6,.9);yield .8
 yield e.say(['forge','那个小兄弟！字我想好了。你跑得快不快？'],[BLAZE,'……快。'],['forge','那就刻，慢点跑。你叫什么？'],[BLAZE,'裴燃。'],['forge','给阿燃。慢点跑。行，记下了。'],e.hero===BLAZE?['note','（你的手，攥着身后那把刀。）']:['note','（裴燃的手，攥着身后那把刀。）'],[BLAZE,'……字别刻得太难看。'],['forge','难看才认得出来。'])
 e.look(598,318,1.65,.9);yield .8
 yield e.say(['mother','客人，你要是见着我家潮生，跟她说，饭在锅里，热着呢。慢慢走，不着急。'],['me','我一定带到。'],['mother','还有，那辫子，我早上没梳好……'],['mother','……没事。她自己会梳了吧。'],['boy','跟姐姐说，我不等她啦！我先去看海！'],['gong','天亮了，各位慢走。'])
 // They go, the way people go home.
 e.look(660,240,1.05,2.4);for(const [i,q] of [gong,...more,smith,mum].entries())e.go(q,[[640+i*5,240],[668,176],[704,126]],34+i*2,()=>{q.ghost=[1.1,.9,.6];q.fadeTo=0});e.go(boy,[[640,262],[672,190]],40);const old=e.each;e.each=()=>{old?.();lamp.x=boy.x+4;lamp.y=boy.y};yield 4.6
 e.look(676,186,1.6,1.4);yield 1.6;boy.path=[];boy.moving=false;yield .5
 yield e.say(['note','（最后那个孩子回过头，举起灯，挥了挥。）'],['boy','明天见！'],['me','明天见。']);e.go(boy,[[704,126]],44,()=>{boy.ghost=[1.1,.9,.6];boy.fadeTo=0;lamp.until=e.time+1.6});yield 2.6
 e.look(410,310,1.55,1.6);yield 1.4
 yield e.say(['wick','天亮啦。'],['me','那就不用点了。回家吧。'],['wick','我得先把灯收了。十二盏。'],['me','我帮你。'],['wick','不用不用。您走前头，我认得路。']);for(const b of e.lamps){b.lit=false;yield .3}
 e.look(446,322,1.4,1);yield 1.1;g.points=g.points.filter(b=>b!==wick);e.extras=e.extras.filter(b=>b!==wick);e.look(410,310,1.5,.8);yield 1;yield e.say(['note','（你走了几步，回头。梯子还在，人不在了。）'])
 const who=e.hero===ACE?BLAZE:ACE,him=men[crew.indexOf(who)];if(him){e.look(him.x,him.y-8,1.6,1);yield .9}
 yield e.say([ace,'哎，等等。我想起来了。'],['me','想起什么了？'],[ace,'那天晚上，我转了一圈半。'],['me','对。'],[ace,'……那半圈，是没站稳。'])
 e.fade(1,1.2);yield 1.4
}

function* after(e,crew){
 const g=e.stage(47,{x:520,y:352,a:-2});e.tone(.9,.82,.8,true);e.tint=[1,.86,.7];crew.forEach((h,i)=>stand(e,h,{x:[552,498,574][i],y:[366,376,352][i]},{}));e.look(449,250,1.1,0);e.fade(0,1.6);yield 1.6
 const you=e.hero===BLAZE?CAMELLIA:'me',ask=e.hero===LARK?CAMELLIA:'me'
 yield e.say(['note','（地上有一行脚印，走出去的。）'],[BLAZE,'天亮了！这回亮得真久！……阿芯呢？'],[you,'你认得他？'],[BLAZE,'就刚才梯子上那小孩啊，他自己说他叫阿芯。']);e.look(449,214,1.5,3);yield 2.2
 yield e.say([LARK,'他跟我说，还差一盏。'],[ask,'他收了十二盏。'],[LARK,'是啊。我也这么说的。'],['note','（没有人碰那口钟。）']);yield 1.4
 e.tone(.5,.52,.8);e.toll(BELL,0,240);g.fx('nova',BELL,{c:'#9fc4ff',r:260,flash:.6,shake:1});e.title('十四','',3);yield 2.8;e.fade(.78,2.4);yield 1.4
 yield e.end('第十章 · 第十四下','那一下，是谁敲的？')
}
export const last={art:['npckeeper','npcace','npcforge','npcahe','npcmother','npcgong','npcwick','bustwick'],*play(e){
 const ace=e.hero===ACE?BLAZE:ACE,crew=[ace,...[BLAZE,LARK,CAMELLIA].filter(h=>h!==e.hero&&h!==ace)].slice(0,3)
 const s=yield* stairs(e,ace,crew);yield* roll(e,ace,crew,s);yield* ask(e,ace,crew,s);yield* farewell(e,ace,crew);yield* after(e,crew)
}}
