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
 yield e.say(['keeper','来了？'],['me','……'],['keeper','路上，冷不冷？'],['me','你认得我们？'],['keeper','名单上有。'],['keeper','楼下那个孩子的灯，今晚没有灭。'],['keeper','是你吧。'],['me','是我。'],['keeper','……谢谢。'],['me','停手吧。天一天比一天短了。'],['keeper','停了，水就落下来。'],['keeper','他们正在吃饭。'],['keeper','你们也是。迟早会出事的。'],['keeper','我先把你们，都收起来。'])
 return {g,men,man}
}

function* roll(e,ace,crew,{g,men,man}){
 const p=e.actor;g.points=g.points.filter(b=>b!==man);e.extras=e.extras.filter(b=>b!==man)
 const v=e.boss('keeper',449,270,{name:'第八守钟人',hits:52,mercy:true,reach:52,pace:32,tough:9999,moves:[]});g.fx('nova',v,{c:'#9fb0ff',r:150,flash:.5,shake:1.2});e.look(undefined,.7);e.quiet=false
 e.title('他在点名','点到谁，谁就会被关进钟罩。先把人救出来',4.6,true)
 let count=0,next=g.t+2,said=0;const call=[3,6,9],jars=[]
 const words=['别怕。里面不冷。','睡一觉，就没事了。','我记着呢。一个都不会少。']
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
   e.bark(jar.who,['我不要睡。','里面好安静。……太安静了。','我还有话没说完呢！'][said++%3],2.4)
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
 yield e.say(['me','（他的手举着。第十三下，没有落下来。）'],['keeper','我问你。'],['keeper','名单上要是有你的朋友。'],['keeper','你敲不敲？'])
 e.quiet=false;e.look(undefined,.5);yield e.choose([[{x:440,y:304},'“敲。”'],[{x:476,y:318},'“不敲。”'],[{x:508,y:304},'“我不知道。”']]);e.quiet=true;e.look(456,244,1.55,.6);yield .5
 yield e.say(...[[['me','敲。'],['keeper','……'],['keeper','我那年，也是这么想的。'],['keeper','想都没想，就敲了。']],[['me','不敲。'],['keeper','你回头看着他们，再说一遍。'],['me','……'],['keeper','说不出来吧。'],['keeper','我也说不出来。']],[['me','我不知道。'],['keeper','嗯。'],['keeper','我敲了这么多年，也还是不知道。']]][e.picked],
  ['me','可是，你问过他们吗？'],['keeper','问什么？'],['me','问他们，想不想要明天。'],['keeper','……'])
 // Down in the street somebody has stopped beating his gong.
 e.look(300,420,1.05,2);yield 1.4;const far=e.flare(212,440,9999,24,.9,[1,.55,.25],1);e.bark('gong','天——亮——啦——！',3.2);yield 2.6
 yield e.say(['keeper','更夫？'],['keeper','他从来不说这句。'],['mother','哎，听见啦。'],['mother','饭都吃好了。碗也洗了。'],['forge','炉子我封了。'],['boy','喂——楼上的叔叔——'],['boy','放下来吧！'],['boy','我想去看海！'])
 e.look(456,240,1.7,1.4);yield 1.1
 yield e.say(['keeper','他们……都知道了？'],['me','他告诉他们了。这一次，没有人哭。'],['keeper','……'],['keeper','我的手，举得太久了。'],['keeper','放不下来。'],['me','我们帮你。'])
 // Everyone at the bell, and one stroke.
 men.forEach((q,i)=>walk(e,q,[[[404,222],[492,222],[520,236]][i]],70));e.look(452,222,1.35,1);e.quiet=false;e.goal('一起敲','不是多敲一下。是陪他把这一下敲完',450,250);yield e.press({x:450,y:252},'一起敲');e.goal();e.quiet=true;yield .4
 // The other four have come up the stairs behind them.
 const rest=[DRAKE,LARK,CAMELLIA,BLAZE,MELODY,DAWN,WINTER,LUNA].filter(h=>h!==e.hero&&!crew.includes(h)).slice(0,4),from=[[640,430],[664,412],[620,452],[684,440]],to=[[380,250],[402,286],[528,268],[500,302]]
 e.look(590,392,1.15,.8);const four=rest.map((h,i)=>stand(e,h,{x:from[i][0],y:from[i][1]}));yield .9
 yield e.say([rest[0],'等一下！'],[rest[1],'敲这么重要的一下，怎么能少了我们。'],['keeper','名单上……八个。'],['me','八个。到齐了。'])
 e.look(452,232,1.3,1.2);four.forEach((q,i)=>walk(e,q,[to[i]],96));yield 2.6
 e.slow=.4;for(let i=0;i<8;i++){const a=Math.PI*(1+i/7);e.flare(BELL.x+92*Math.cos(a),BELL.y+44+40*Math.sin(a),3.4,22,1,[1,.78,.4],1);yield .1}
 e.slow=1;e.toll(BELL,0,320);g.fx('nova',BELL,{c:'#ffe2ad',r:320,flash:1,shake:1.6});e.title('十三','',2.8);e.tone(.72,.6,.62);e.tint=[1,.76,.52];far.until=e.time+3;yield 2.6
 yield e.say(['keeper','……落下来了。'],['me','疼吗？'],['keeper','麻了。'],['me','（他看着自己的手，像在看别人的手。）'],['keeper','原来放下来，是这种感觉。'],['keeper','你们去送送他们吧。'],['keeper','我就不去了。'],['keeper','我怕我一看见，又想举起来。'])
 e.fade(1,1);yield 1.2
}

function* farewell(e,ace,crew){
 const g=e.stage(41,{x:470,y:306,a:.2}),p=e.actor;e.tone(.78,.72,.74,true);e.tint=[1,.84,.66];const at=[[446,322],[474,330],[430,300]],men=crew.map((h,i)=>stand(e,h,{x:at[i][0],y:at[i][1]},{}))
 const mk=(art,x,y,tall,name)=>e.extra(art,{x,y,tall,name,pace:x}),smith=mk('npcforge',556,300,1.05,'铁匠'),mum=mk('npcmother',600,316,1,'潮生娘'),boy=mk('npcahe',584,332,.76,'阿鲤'),gong=mk('npcgong',640,296,1,'更夫'),more=[mk('npc4',620,330,1,''),mk('npc5',528,276,.98,'')]
 const lamp=e.flare(boy.x+4,boy.y,9999,26,.7,[1,.55,.25],0);for(const [x,y] of [[440,374],[548,300],[640,372],[380,300]])e.lamp(x,y);e.lamps.forEach(b=>b.lit=true);const wick=e.extra('npcwick',{x:398,y:306,tall:.8,name:'阿芯',c:'#ffcf73'})
 e.look(560,310,1.2,0);e.fade(0,2.4);yield 1;e.title('潮水来了','没有人跑',3);yield 3
 yield e.say(['me','他们关好门，把门口的灯，一盏一盏吹灭。'])
 e.look(556,304,1.6,.9);yield .8;const B=e.hero===BLAZE?'me':BLAZE
 yield e.say(['forge','对了。那个印，我想好刻什么了。'],[B,'……什么？'],['forge','你跑起来，快不快？'],[B,'快。'],['forge','那就刻——慢点跑。'],[B,'……'],[B,'字别刻太难看。'],['forge','哈哈。难看才认得出来。'])
 e.look(598,318,1.65,.9);yield .8
 yield e.say(['mother','客人。你要是见着我家潮生。'],['mother','跟她说，饭在锅里，还热着。'],['mother','让她慢慢走，不着急。'],['me','我一定带到。'],['boy','也跟姐姐说！'],['boy','我不等她啦，我先去看海！'],['gong','我敲了这么多年的更。'],['gong','今天，头一回报了天亮。'])
 // They go, the way people go home.
 e.look(660,240,1.05,2.4);for(const [i,q] of [gong,...more,smith,mum].entries())e.go(q,[[640+i*5,240],[668,176],[704,126]],34+i*2,()=>{q.ghost=[1.1,.9,.6];q.fadeTo=0});e.go(boy,[[640,262],[672,190]],40);const old=e.each;e.each=()=>{old?.();lamp.x=boy.x+4;lamp.y=boy.y};yield 4.6
 e.look(676,186,1.6,1.4);yield 1.6;boy.path=[];boy.moving=false;yield .5
 yield e.say(['me','（最后那个孩子，回过头来。）'],['me','（他举起灯，朝我们挥了挥。）'],['boy','再见！明天见！']);e.go(boy,[[704,126]],44,()=>{boy.ghost=[1.1,.9,.6];boy.fadeTo=0;lamp.until=e.time+1.6});yield 2.6
 e.look(410,310,1.55,1.6);yield 1.4
 yield e.say(['wick','天亮啦。'],['me','那就不用点灯了。跟我回去。'],['wick','嗯。'],['wick','我先把灯收好。十二盏，一盏都不能少。'],['wick','你先走。我认得路。']);for(const b of e.lamps){b.lit=false;yield .3}
 const who=e.hero===ACE?BLAZE:ACE,him=men[crew.indexOf(who)];if(him){e.look(him.x,him.y-8,1.6,1);yield .9}
 yield e.say(...(who===ACE?[[ACE,'等等。'],[ACE,'我想起来了。昨天晚上，我打了一套特别帅的。'],[ACE,'你当时，看见了吧？'],['me','看见了。'],[ACE,'那就行。']]:[[BLAZE,'等等。'],[BLAZE,'我想起来了。昨天，是我替你挡的那一下。'],['me','对。'],[BLAZE,'那你还欠我一顿饭。'],['me','……欠着。']]))
 e.fade(1,1.2);yield 1.4
}

function* after(e,crew){
 const g=e.stage(47,{x:520,y:352,a:-2});e.tone(.9,.82,.8,true);e.tint=[1,.86,.7];crew.forEach((h,i)=>stand(e,h,{x:[552,498,574][i],y:[366,376,352][i]},{}));e.look(449,250,1.1,0);e.fade(0,1.6);yield 1.6
 yield e.say(['me','楼上，没有人了。'],['me','（地上只有一行脚印。走出去的。）'],[crew[0],'天亮了。比从前都长。'],[crew[1],'结束了？']);e.look(449,214,1.5,3);yield 2.2
 yield e.say(['me','钟面上，有一格没有合上。'],['me','阿芯呢？'],[crew[2],'他说，还差一盏没收。'],['me','……他从来不会数错。']);yield 1.4
 e.tone(.5,.52,.8);e.toll(BELL,0,240);g.fx('nova',BELL,{c:'#9fc4ff',r:260,flash:.6,shake:1});e.title('十四','',3);yield 2.8;e.fade(.78,2.4);yield 1.4
 yield e.end('第十章 · 第十四下','没有人碰过那口钟。那一下，是谁敲的？')
}
export const last={art:['npckeeper','npcace','npcforge','npcahe','npcmother','npcgong','npcwick','bustwick'],*play(e){
 const ace=e.hero===ACE?BLAZE:ACE,crew=[ace,...[BLAZE,LARK,CAMELLIA].filter(h=>h!==e.hero&&h!==ace)].slice(0,3)
 const s=yield* stairs(e,ace,crew);yield* roll(e,ace,crew,s);yield* ask(e,ace,crew,s);yield* farewell(e,ace,crew);yield* after(e,crew)
}}
