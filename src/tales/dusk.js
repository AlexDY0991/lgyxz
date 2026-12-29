/** 第十一章 · 停了很多年的傍晚. The snow road: only a lamp keeps you warm, and
 * somebody small has gone from lamp to lamp before you. Then the court where
 * the mountain people hung their yesterdays, each in a little bell. */
import {ACE,BLAZE,CAMELLIA,stand,reach,wave,port,knock} from './kit.js'
import {dst} from '../core.js'
const FIRES=[[272,500],[525,290],[664,158]],COLD=[.56,.61,.76],TREES=[[165,256],[452,168],[632,274],[442,348],[780,396]]

function* road(e,ace,b){
 const g=e.stage(54,{x:66,y:560,a:1.8}),p=e.actor;e.tone(...COLD,true);e.tint=[1,.66,.3]
 const hot=stand(e,ace,{x:40,y:574,a:1.8},{follow:true}),B=e.friend(b,{x:86,y:582,a:1.8},'follow'),lamps=FIRES.map(([x,y])=>e.lamp(x,y))
 e.look(260,480,.95,0);e.fade(0,2);yield .8;e.title('第十一章 · 停了很多年的傍晚','雪停在半空里，灯亮着，没有人出门',3.4);yield 3.4
 e.look(90,556,1.4,1.2);yield .9
 yield e.say(['me','第十四下，是从这边传来的。'],[ace,'这雪，怎么不往下落？'],[b,'你看地上。'],['me','（一行很小的脚印。每隔几步，就有一滴灯油。）'],['me','……阿芯来过。'])
 const wind=k=>{e.gust=k;if(k)e.bark('none','（风来了）',1.4)}
 e.look(undefined,.8);e.quiet=false;let cold=0,at=-1,next=e.time+7,off=0;e.gust=false
 // Cold comes with the wind; beside a burning lamp it goes again.
 e.each=()=>{
  if(!e.gust&&e.time>next){wind(true);off=e.time+4.6;g.fx('nova',p,{c:'#dcecff',r:170,flash:.16,shake:.5});e.tone(.36,.46,.78)}
  if(e.gust&&e.time>off){wind(false);next=e.time+6.5;e.tone(...COLD)}
  if(e.lines||e.quiet)return
  const warm=lamps.some(q=>q.lit&&dst(p,q)<74);cold=Math.max(0,Math.min(1,cold+(warm?-.02:e.gust?.0062:.0012)))
  e.meter('寒气',cold,'#9fd4ff')
  if(cold>=1){cold=.55;g.harmful?.(p,p,0);p.hp=Math.max(p.mhp*.3,p.hp-p.mhp*.12);g.fx('nova',p,{c:'#9fd4ff',r:60,flash:.4});e.bark(b,'别停！到灯那边去！',2)}
 }
 e.title('风一来，就躲到灯旁边','只有亮着的灯，能挡住寒气',4.2,true)
 for(const [i,[x,y]] of FIRES.entries()){
  const s={x:x+26,y:y+16};e.goal('点亮下一盏灯',(i)+' / 3 盏',s.x,s.y)
  if(i)yield* wave(e,[[['frostwolf',-60,40],['snowmoss',50,50]],[['hanger',-70,60],['frostwolf',40,60],['snowmoss',-20,80]]][i-1],{x,y})
  e.goal('点亮下一盏灯',i+' / 3 盏',s.x,s.y)
  yield e.press(s,'擦打火石',{hint:!i});lamps[i].lit=true;e.toll(lamps[i],9+i,60);g.fx('rise',lamps[i],{c:'#ffcf73',r:34,flash:.4});e.flare(x,y,9999,62,.8,[1,.64,.28],0);e.bark('me',['灯芯是新剪的。他刚走不久。','又一盏。他一个人，走了这么远。','……前面是片林子。'][i],2.6);yield 1.6
 }
 e.goal();e.each=null;e.meters.clear();e.quiet=true;e.fade(1,.8);yield 1;return {hot,B}
}

/** Three who stand in the snow with their mouths open, and what each of them lost. */
const FOLK=[
 {who:'girl',art:'npcgirl',x:262,y:402,ask:'“……那天，他说什么来着？”',bell:'里面有车轮声',lines:[['girl','……等我。'],['girl','他说的是，等我。'],['girl','他说完就上了车。我站在这儿，一直想，他到底说了什么。'],['me','多久了？'],['girl','雪还没停。那就是，还没多久吧。']]},
 {who:'porter',art:'npcporter',x:560,y:420,ask:'“……家里，是不是还有人？”',bell:'里面有小孩在笑',lines:[['porter','哎呀。'],['porter','我闺女，五岁。我出来给她拾柴的。'],['porter','我怎么……把她给忘了？'],[ 'me','快回去吧。'],['porter','哎，哎！这就回！']]},
 {who:'monk',art:'npcmonk',x:540,y:238,ask:'“……我在这儿，敲什么？”',bell:'里面有很多人在喊',lines:[['monk','想起来了。'],['monk','那天，山上有人在喊。喊得很大声。'],['monk','我们都听见了。没有一个人，上去看一眼。'],['me','喊的什么？'],['monk','……这个，不在我的钟里。'],['monk','它在最上面。埋着呢。']]}
]
function* wood(e,ace,b){
 const g=e.stage(59,{x:205,y:478,a:1.6}),p=e.actor;e.tone(.64,.66,.78,true);e.tint=[1,.72,.42]
 const hot=stand(e,ace,{x:176,y:486,a:1.6},{follow:true}),B=e.friend(b,{x:232,y:494,a:1.6},'follow')
 const bells=TREES.flatMap(([x,y],i)=>[[-24,-46],[20,-58],[4,-34]].map(([dx,dy],j)=>e.hang(x+dx,y+dy,{h:30,size:.8,lit:.25,swing:0})))
 const folk=FOLK.map(f=>Object.assign(e.extra(f.art,{x:f.x,y:f.y,ghost:[.62,.8,1.15]}),{f}))
 e.look(440,300,.9,0);e.fade(0,1.4);yield 1;e.look(230,440,1.35,2);yield 1.6
 yield e.say([ace,'树上挂的，全是小钟。'],[b,'每一口都刻着名字。'],['me','（你碰了碰最近的一口。）'],['me','（没有响。可是手指头底下，有人在说话。）'],['me','时间没有丢。'],['me','他们把昨天，锁在钟里了。'])
 e.look(undefined,.8);e.quiet=false
 const spots=[{x:470,y:206},{x:460,y:388},{x:664,y:312}],order=[1,2,0] // which bell hangs at which spot
 const left=[0,1,2]
 for(const f of [0,1,2]){
  const q=folk[f],d=FOLK[f];e.goal('问问他怎么了','',q.x+20,q.y+16);yield reach(e,q.x+20,q.y+16,30);e.goal();e.quiet=true;e.look(q.x,q.y,1.5,.7);yield .6
  yield e.say([d.who,d.ask],['me','（他站在雪里，睫毛上全是霜。）']);e.look(undefined,.6);e.quiet=false;let ok=false
  while(!ok){
   e.goal('找到他的那口钟',d.ask);const list=left.map(i=>order.indexOf(i)).sort();e.answer=list.indexOf(order.indexOf(f))
   yield e.choose(list.map(s=>[spots[s],FOLK[order[s]].bell]));const got=order[list[e.picked]];e.toll({x:spots[list[e.picked]].x,y:spots[list[e.picked]].y-30},6+got,50);yield .4
   if(got===f)ok=true
   else{e.bark(d.who,'……不是我的。',2);e.foe('hanger',q.x+60,q.y+30,{hits:3});yield ()=>e.clear()}
  }
  e.answer=0;left.splice(left.indexOf(f),1);e.goal('还给他','',q.x+18,q.y+14);yield reach(e,q.x+18,q.y+14,30);e.goal();e.quiet=true;e.look(q.x,q.y,1.6,.7);yield .5
  g.fx('nova',q,{c:'#ffe2ad',r:70,flash:.5});e.toll(q,6+f,90);q.ghost=null;yield .9;yield e.say(...d.lines);e.look(undefined,.6);e.quiet=false
  if(f===1){e.go(q,[[420,470],[260,520]],80,()=>{q.fadeTo=0;q.ghost=[1,.9,.7]})}
 }
 // Those who hung the bells do not want them taken down.
 e.title('挂上去的，就别拿下来','',2.6,true);e.goal('挂钟人','它们要把钟抢回去')
 yield* wave(e,[['hanger',-90,30],['hanger',80,20],['snowmoth',20,-50]],{x:440,y:420});yield* wave(e,[['burier',0,-70,{hits:7}],['hanger',-80,40]],{x:440,y:440})
 e.goal('还有一口在响','西边那棵树上',190,300);yield reach(e,190,300,34);e.goal();e.quiet=true;e.look(168,262,1.7,.9);const one=e.hang(168,246,{h:26,size:1,lit:1,swing:1});e.toll(one,9,50);yield 1
 yield e.say(['me','这口很旧了。绳子都换过好几回。'],['me','（你擦掉上面的雪。）'],['me','（刻着两个字：潮生。）'],[b,'潮生？港口的潮生婆婆？'],[ace,'她的昨天，怎么在这儿？'],['me','……我有一句话，要带给她。'])
 e.fade(1,1);yield 1.2
}

function* supper(e){
 port(e,{x:430,y:504,a:3.8},12,[.62,.56,.74]);const g=e.g,gran=e.extra('npc9',{x:392,y:488,name:'潮生婆婆',c:'#9fc3cf'});e.tint=[1,.7,.36]
 e.look(400,480,1.15,0);e.fade(0,1.6);yield 1;e.title('云冠港','当天晚上',2.6);yield 2.4;e.look(408,484,1.6,1.4);yield 1.2
 yield e.say(['granny','十二盏。都亮着。'],['me','婆婆，有人托我带一样东西。'],['granny','给我？'],['granny','我这把年纪，还有谁惦记我。'])
 e.quiet=false;yield e.press({x:412,y:498},'把钟放在她手里');e.quiet=true
 g.fx('nova',gran,{c:'#ffe2ad',r:90,flash:.6});e.toll(gran,8,140);e.tone(.86,.68,.52);yield 1.6
 yield e.say(['granny','……'],['granny','那晚，涨大潮。'],['granny','爹说，再下一网就回。我在船上，看见镇子的灯，一盏一盏地灭。'],['granny','我六岁。我记了一辈子。'],['granny','我一直以为，娘在怪我，回家晚了。'],['me','她没有。'],['me','她让我跟你说……'])
 e.look(394,482,1.9,1.4);yield 1
 yield e.say(['me','饭在锅里，还热着。'],['me','让你慢慢走，不着急。'],['granny','……'],['granny','哎。'],['granny','哎，娘。我听见了。'],['me','阿鲤也说了。他不等你啦，他先去看海。'],['granny','这小子。'],['granny','说好了，要我带他去的。'])
 yield* knock(e,gran,40);yield .8
 yield e.say(['me','（她把那口小钟贴在耳边，听了很久很久。）'],['granny','对了。前几天夜里，有个孩子来借火。'],['granny','这么高，背着个灯架子。'],['me','他说什么了？'],['granny','他说，十二盏都收好了。'],['granny','还差一盏，在很冷很冷的地方。'],['me','（港口从来只有十二盏灯。）'])
 e.look(440,470,.9,4);e.fade(.74,2.6);yield 1.6
 yield e.end('第十一章 · 停了很多年的傍晚','第十三盏灯，点在哪里？')
}
export const dusk={art:['npcace','npcporter','npcmonk','npcgirl','npc9'],*play(e){
 const ace=e.hero===ACE?BLAZE:ACE,b=e.hero===CAMELLIA?BLAZE:CAMELLIA
 yield* road(e,ace,b);yield* wood(e,ace,b);yield* supper(e)
}}
