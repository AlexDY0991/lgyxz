/** 第十四章 · 昨天卖多少钱. A market where yesterdays are goods. Of three hooded
 * buyers only one carries a stolen bell, and it can be heard; then the man
 * who collects them, who lays out five bells and only one of them is still. */
import {ACE,BLAZE,LARK,MELODY,stand,reach} from './kit.js'
import {sweep,spokes,topple} from './moves.js'
import {disk} from '../encounters.js'
import {dst} from '../core.js'
const DUSK=[.72,.56,.58]
function* street(e,ace,b){
 const g=e.stage(61,{x:110,y:510,a:1.9}),p=e.actor;e.tone(...DUSK,true);e.tint=[1,.62,.3]
 const hot=stand(e,ace,{x:80,y:520,a:1.9},{follow:true}),B=e.friend(b,{x:126,y:536,a:1.9},'follow')
 const folk=[['npcseller',250,372],['npcelder',330,330],['npcmerchant',500,262],['npcfather',610,180]].map(([a,x,y])=>e.extra(a,{x,y,pace:x}))
 e.look(430,320,.88,0);e.fade(0,2);yield .8;e.title('第十四章 · 昨天卖多少钱','太阳不落的地方，夜市照样开张',3.4);yield 3.4
 e.look(210,430,1.3,1.2);yield .9
 yield e.say(['seller','昨天！刚摘的昨天！'],['seller','头一回出海的、娶媳妇的、挨打的，都有！'],[ace,'他们在卖什么？'],[b,'别看。那架子上挂的，全是小钟。'])
 e.look(undefined,.8);e.quiet=false;e.goal('问问那个摊主','',236,396);yield reach(e,236,396,30);e.goal();e.quiet=true;e.look(250,374,1.55,.8);yield .7
 yield e.say(['seller','客官，买还是卖？'],['me','卖了会怎么样？'],['seller','不怎么样。就是轻省。'],['seller','我把我娘走的那天卖了。现在一点都不难受。'],['me','那你娘长什么样？'],['seller','……'],['seller','你这人，怎么问这个。'])
 e.quiet=false;yield e.choose([[{x:214,y:404},'“这口多少钱？”'],[{x:244,y:414},'“我的能卖多少？”'],[{x:276,y:402},'“我不买，也不卖。”']]);e.quiet=true
 yield e.say(...[[['seller','那口？三个时辰。'],['seller','刻了名字的贵。里头有人哭的，更贵。']],[['seller','（他上下打量你）你这身上，全是硬货。'],['seller','不过我劝你别卖。卖了头一个，就想卖第二个。'],['seller','我就是这么摆上摊的。']],[['seller','那你来干什么？'],['me','来找一页纸。'],['seller','……嘘！小声点。']]][e.picked],['me','有没有人，买走过一页账本？'],['seller','贵的都让他收走了。'],['seller','戴兜帽的。一晚上来三个，长得都一样。'],['seller','只有一个是真的。他兜里那口钟，走一步，响一下。'])
 // Three hoods; the true one rings as he goes.
 e.look(undefined,.8);e.quiet=false
 const legs=[[[330,350],[[300,318],[360,300],[392,356]]],[[470,262],[[440,232],[500,216],[530,268]]],[[640,170],[[620,138],[676,128],[690,170]]]],truth=[1,2,0]
 for(const [n,[from,to]] of legs.entries()){
  e.goal('跟上戴兜帽的客人',n+' / 3 个路口',from[0]-34,from[1]+30);yield reach(e,from[0]-34,from[1]+30,36)
  const hoods=to.map(([x,y])=>{const q=e.still('hood',from[0],from[1],{name:'',scale:1});q.goal={x,y};return q});g.fx('smoke',{x:from[0],y:from[1]},{c:'#35203a',r:50});let ring=e.time
  e.title('听，哪一个会响','',2.4,true);e.answer=truth[n];const again=()=>{for(const [i,q] of hoods.entries()){const d=dst(q,q.goal);if(d>3){q.x+=(q.goal.x-q.x)/d*1.5;q.y+=(q.goal.y-q.y)/d*1.1;q.a=Math.atan2(q.goal.x-q.x,(q.goal.y-q.y)/.676)}}if(e.time>ring){ring=e.time+.8;const q=hoods[truth[n]];e.toll({x:q.x,y:q.y-14},10,26)}}
  e.each=again;yield 1.8;let ok=false
  while(!ok){
   e.goal('是哪一个？','兜里那口钟，走一步，响一下');yield e.choose(to.map(([x,y],i)=>[{x,y:y+14},['左边的','中间的','右边的'][i]]))
   if(e.picked===truth[n])ok=true
   else{const q=hoods[e.picked];g.mobs=g.mobs.filter(u=>u!==q);g.fx('smoke',q,{c:'#35203a',r:40});e.bark('me','空的。里面什么都没有！',2);for(const s of [-40,40])e.foe('hawker',q.x+s*.6,q.y+30,{hits:2.6});e.goal('吆喝的影子','认错人了');yield ()=>e.clear();q.x=-999}
  }
  e.each=null;for(const q of hoods)g.fx('smoke',q,{c:'#35203a',r:30});g.mobs=g.mobs.filter(q=>!hoods.includes(q));if(n<2)e.bark(b,['他往上头去了！','快，拐弯了！'][n],2)
  if(n===1){for(const [k,x,y] of [['hawker',520,300],['buyer',560,240],['fennec',480,320]])e.foe(k,x,y,{hits:3});e.goal('拦路的','他们不想让你跟上');yield ()=>e.clear()}
 }
 e.answer=0;e.goal('跟进去','',752,104);yield reach(e,744,108,34);e.goal();e.quiet=true;e.fade(1,.7);yield .9
}

const SPOTS=[[300,280],[600,280],[270,420],[620,424],[450,470]]
function* tent(e,ace,b){
 const g=e.stage(63,{x:440,y:530,a:3.1}),p=e.actor;e.tone(.56,.48,.66,true);e.tint=[1,.6,.36]
 const hot=stand(e,ace,{x:404,y:540,a:3.1},{follow:true}),B=e.friend(b,{x:478,y:540,a:3.1},'follow')
 const v=e.boss('peddler',446,310,{name:'收钟人',hits:36,mercy:true,reach:48,pace:40,tough:9999,moves:[]});e.look(446,320,1.15,0);e.fade(0,1);yield 1.3
 yield e.say(['buyer','欢迎，欢迎。'],['buyer','别急着动手。先谈价钱。'],['me','阿芯那一页，在你这儿。'],['buyer','那可是好东西。'],['buyer','一个人，把自己整个儿卖了。我收了这么多年，头一回见。'],['me','还给我。'],['buyer','拿东西来换。'],['buyer',e.hero===BLAZE?'你身后那位的昨天，我看就不错。':'你身后这两位的昨天，我看就不错。'])
 // He takes it, just like that.
 g.fx('bolt',v,{to:{x:hot.x,y:hot.y},c:'#ff9d5c'});g.fx('nova',hot,{c:'#ff9d5c',r:70,flash:.5});e.toll(hot,7,60);if(hot.kind==='extra')hot.follow=false;else hot.act='';hot.ghost=[.6,.7,1];yield .8
 yield e.say([ace,'……'],[ace,'不好意思，你是哪位？'],['me','……把他的，也还回来。'])
 e.look(undefined,.7);e.quiet=false;e.title('五口钟，只有一口不晃','站到不晃的那口旁边',4.4,true)
 const mild=[sweep({r:92,time:1.05,harm:.06,rest:.7,name:'过秤'}),spokes({n:6,len:180,r:10,time:1.4,harm:.055,rest:.7,name:'甩袖'})];let safe=-1,won=0;const hung=SPOTS.map(([x,y])=>e.hang(x,y,{h:0,size:1.2,lit:0,swing:0}))
 const lay=(G,q)=>{
  safe=Math.floor(G.world.rng()*5);hung.forEach((c,i)=>{c.lit=.9;c.swing=i===safe?0:1});for(const [x,y] of SPOTS)G.fx('rise',{x,y},{c:'#ffb877',r:26})
  G.strikeWind(q,3.4,'摆摊',false,[],()=>{},.4)
  G.after(1.5,()=>{if(q.dead||q.spent)return;const marks=[];SPOTS.forEach(([x,y],i)=>{if(i!==safe)marks.push(disk({x,y},96))});marks.push(disk({x:446,y:360},64));const ok=SPOTS[safe]
   G.strikeWind(q,1.9,'收摊',false,marks.filter(m=>dst(m,{x:ok[0],y:ok[1]})>m.r+16),h=>G.harmful(q,h,.11),.3)
   G.after(1.95,()=>{const near=e.near(ok[0],ok[1],54);hung.forEach(c=>{c.lit=0;c.swing=0});safe=-1;if(near&&!q.dead){won++;G.fx('nova',{x:ok[0],y:ok[1]},{c:'#ffe2ad',r:110,flash:.5});e.toll({x:ok[0],y:ok[1]},3+won,120);topple(G,q,4.6)}},q)
  },q)
 }
 v.moves=[lay,mild[0],mild[1]];v.attackAt=g.t+1;v.shell=1e9;let told=0
 e.tip=()=>safe>=0?{go:[SPOTS[safe][0]+6,SPOTS[safe][1]+16],stay:true}:null
 yield ()=>{
  e.goal('收钟人',v.stagger>g.t?'他失手了，快！':'找到不晃的那口钟');const soft=v.stagger>g.t;v.shell=soft&&(won>=3||v.hp>v.mhp*(1-won/3))?0:1e9
  if(won>told){told=won;e.bark('buyer',['好眼力。……这笔算我亏。','你怎么听得出来？！','别砸！都是付过钱的！'][Math.min(2,won-1)],2.4);if(won===2)for(const s of [-70,70])e.foe('standin',446+s,400,{hits:3})}
  return !!v.spent
 }
 e.tip=null;g.cancel(v);e.goal();e.quiet=true;e.fade(1,.5);yield .7;g.mobs=[];return {g,hot,B,hung}
}

function* page(e,ace,b,{g,hot,B,hung}){
 const p=e.actor,man=e.still('peddler',452,316,{name:'',scale:.9});man.a=0;Object.assign(p,{x:490,y:344,speed:0});p.a=-1.9
 for(const [q,x,y] of [[hot,404,356],[B,524,368]]){Object.assign(q,{x,y,ghost:null});q.path=[];if(q.kind==='extra')q.follow=false;else Object.assign(q,{act:'hold',post:{x,y}})}
 e.tone(.74,.62,.66);e.look(460,320,1.6,0);e.fade(0,1);yield 1.2
 yield e.say([ace,'……我刚才，是不是说了什么蠢话？'],['me','没有。'],['buyer','拿走吧，都拿走。'],['buyer','反正，我也不知道收来干什么。'],['me','不是你要的？'],['buyer','我就是个跑腿的。'],['buyer','有人在收。不还价，也不挑。'],['buyer','我送过去，他就一口一口地听。听完了，把名字念一遍。'],['buyer','念完了，就搁在那儿，再也不碰。'],['me','他是谁？'],['buyer','没见过脸。'],['buyer','声音挺累的。'])
 e.quiet=false;yield e.press({x:470,y:338},'拿回那一页');e.quiet=true;g.fx('rise',p,{c:'#ffcf73',r:40,flash:.4});e.toll(p,9,70);e.look(484,336,1.8,.8);yield .8
 yield e.say(['me','（一页很薄的纸。写满了字。）'],[b,'上面写的什么？'],['me','你看不见？'],[b,'白的呀。一个字都没有。'],[ace,'我看也是白的。'],['me','（只有你看得见。）'],['buyer','那种东西，要有人认得他，才看得见。'],['buyer','光一个人认得，还不够。'],['buyer','得念出来。念给忘了他的人听。'])
 yield e.say(['me','点灯的孩子，来过这儿吗？'],['buyer','来过。'],['buyer','我说，你那页我收了，没得后悔。'],['buyer','他说，不后悔。'],['buyer','他就问我一件事。他说，叔叔，沙漠里的灯，归谁收？'],['me','（他还在找，那第十三盏。）'],['buyer','我说，往太阳那头走。那边有个老头，天天不让太阳落山。'],['buyer','那种地方，还要什么灯。'],['me','……要的。'],['me','他就是去了，才知道那儿最黑。'])
 for(const [i,c] of hung.entries()){c.lit=1;c.swing=.5;e.toll({x:c.x,y:c.y},5+i,50);yield .3}
 e.look(446,360,.92,3.4);yield 1;yield e.say([ace,'这些钟，怎么办？'],['me','一口一口，送回去。']);e.fade(.74,2.6);yield 1.6
 yield e.end('第十四章 · 昨天卖多少钱','那个人收走这么多昨天，是想找谁的？')
}
export const market={art:['npcace','npcseller','npcelder','npcmerchant','npcfather','filmpeddler'],*play(e){
 const ace=e.hero===ACE?BLAZE:ACE,b=e.hero===LARK?MELODY:LARK
 yield* street(e,ace,b);const s=yield* tent(e,ace,b);yield* page(e,ace,b,s)
}}
