/** 第十二章 · 住店只收时辰. An inn where nobody pays in coin. The guests are
 * woken with the one bowl each of them asks for in his sleep; the innkeeper
 * lets nobody leave, and has his reason. */
import {ACE,BLAZE,LARK,WINTER,stand,reach} from './kit.js'
import {sweep,rain,slam,topple} from './moves.js'
import {live} from '../combat.js'
import {dst} from '../core.js'
const BOWLS=['热姜汤','羊肉面','甜酒酿','苦药茶'],SHELF=[[430,176],[498,190],[566,204],[632,218]]
const GUESTS=[
 {who:'guestA',art:'npcelder',x:150,y:292,at:[182,310],want:0,ask:'“……手，没有知觉了……”',lines:[['guestA','……暖和。'],['guestA','我爹送我出门那天，也是这个味道。'],['guestA','他站在雪里，一直没回头。……是我没回头。'],['me','你把那一天，付给他了？'],['guestA','掌柜说，不想疼，就把它留下。']]},
 {who:'guestB',art:'npcfather',x:362,y:172,at:[384,200],want:2,ask:'“……她出嫁，我不敢多喝……”',lines:[['guestB','甜的。'],['guestB','我闺女出嫁那天，我多喝了一杯，睡了一下午。'],['guestB','醒过来，花轿已经走远了。'],['guestB','我想，要是没有那天，就不会难过了。'],['guestB','……可是没有那天，我连她穿红衣裳的样子，都想不起来了。']]},
 {who:'guestC',art:'npcmerchant',x:626,y:458,at:[600,476],want:1,ask:'“……三天没吃东西了。多放辣……”',lines:[['guestC','好！够辣！'],['guestC','那年翻船，我们七个人，分一碗面。'],['guestC','我喝的是汤。面，他们都夹给我了。'],['guestC','……这也能忘？'],['guestC','我真该死。']]}
]
function* hall(e,ace,b){
 const g=e.stage(55,{x:270,y:560,a:2.6});e.tone(.72,.6,.56,true);e.tint=[1,.66,.32]
 const hot=stand(e,ace,{x:246,y:570,a:2.6},{follow:true}),B=e.friend(b,{x:292,y:576,a:2.6},'follow'),host=e.still('host',566,262,{name:'雪夜掌柜',scale:.8});host.a=3.6
 const folk=GUESTS.map(q=>e.extra(q.art,{x:q.x,y:q.y,ghost:[.7,.78,1]}))
 e.look(430,300,.95,0);e.fade(0,2);yield .8;e.title('第十二章 · 住店只收时辰','风雪路走到头，有一家不打烊的客栈',3.4);yield 3.4
 e.look(540,270,1.4,1.2);yield 1
 yield e.say(['host','外头雪大，进来坐。'],[ace,'我们没带多少钱。'],['host','不收钱。'],['host','只收时辰。'],['me','什么意思？'],['host','哪一天你不想要了，留在柜上。'],['host','然后，好好睡一觉。'],[b,'（你看那些客人。一个都没醒过。）'])
 e.look(undefined,.8);e.quiet=false;const left=[0,1,2,3]
 for(const [n,q] of GUESTS.entries()){
  e.goal('听听客人在念什么',n+' / 3 人醒了',...q.at);yield reach(e,...q.at,28);e.goal();e.quiet=true;e.look(q.x,q.y,1.55,.7);yield .6;yield e.say([q.who,q.ask],['me',['（他在睡梦里，把手缩进袖子。）','（他嘴角是笑的，眼泪一直往下流。）','（他抱着空碗，不肯松手。）'][n]]);e.look(undefined,.6);e.quiet=false;let ok=false
  while(!ok){
   e.goal('去柜台端一碗',q.ask);e.answer=left.indexOf(q.want);yield e.choose(left.map(i=>[{x:SHELF[i][0],y:SHELF[i][1]},BOWLS[i]]));const got=left[e.picked];e.answer=0;e.toll({x:SHELF[got][0],y:SHELF[got][1]},11,24)
   e.goal('端给他',BOWLS[got],...q.at);yield reach(e,...q.at,28)
   if(got===q.want){ok=true;left.splice(left.indexOf(got),1)}
   else{e.bark(q.who,'……不是这个味道。',2);e.foe('patron',q.at[0]+60,q.at[1]+30,{hits:3});e.goal('没退房的影子','端错了，会吵醒它们');yield ()=>e.clear()}
  }
  e.goal();e.quiet=true;const b=folk[n];e.look(b.x,b.y,1.6,.6);yield .4;b.ghost=null;g.fx('rise',b,{c:'#ffcf73',r:34,flash:.4});e.toll(b,6+n,60);yield .7;yield e.say(...q.lines);e.look(undefined,.6);e.quiet=false
  if(n<2)e.bark('host',['客官，别吵着别人。','……你们，是来砸店的？'][n],2.4)
 }
 // The fourth table: a small cup, and a page torn out.
 e.goal('还有一张桌子','楼梯旁边，凳子特别矮',690,252);yield reach(e,690,252,28);e.goal();e.quiet=true;e.look(690,228,1.75,.8);yield .7
 yield e.say(['me','这桌没有人。'],['me','（桌上有一只小茶杯，一圈灯油的印子。）'],['me','（还有掌柜的账本，摊开着。）'],['none','“阿芯。住一晚。”'],['none','“付：别人记得他的那些年。”'],['me','……'],[ace,'谁是阿芯？'],['me','掌柜的。他换走了什么？'],['host','一个清晨。'],['host','他说，有个地方，天一直不亮。'],['host','他说他个子小，记得他的人不多，不值什么钱。'],['host','我说，够了。'])
 e.look(566,250,1.6,1);yield .9
 yield e.say(['me','把那一页还给我。'],['host','卖了。一个戴兜帽的客人，出了大价钱。'],['me','那就把门打开。让他们走。'],['host','走？'],['host','外头的雪，还没停呢。'],['host','我的客人，一个都不许走。']);e.fade(1,.7);yield .9
 return host
}

const STOVES=[[128,302],[452,182],[764,316]],BY=[[176,316],[452,216],[716,328]]
function* yard(e,ace,b){
 const g=e.stage(56,{x:450,y:520,a:3.1}),p=e.actor;e.tone(.5,.53,.68,true);e.tint=[1,.62,.28]
 const hot=stand(e,ace,{x:420,y:534,a:3.1},{follow:true}),B=e.friend(b,{x:484,y:534,a:3.1},'follow')
 const fires=STOVES.map(([x,y])=>e.flare(x,y,9999,56,.9,[1,.6,.26],0)),lit=[false,false,false]
 const v=e.boss('host',450,320,{name:'雪夜掌柜',hits:34,mercy:true,reach:46,pace:36,tough:9999,moves:[]});e.look(450,310,1.2,0);e.fade(0,1);yield 1.4
 yield e.say(['host','今晚的账，今晚结。'],['host','先熄灯。睡着了，就不冷了。'])
 for(const f of fires)f.until=e.time+.5;g.fx('nova',v,{c:'#9fd4ff',r:260,flash:.6,shake:1});e.tone(.32,.36,.54);yield 1
 e.look(undefined,.7);e.quiet=false;e.title('把炉子点起来','火光照到他，他身上的冰就会化',4.4,true)
 v.shell=1e9;v.moves=[sweep({r:92,time:1.1,harm:.09,rest:.8,name:'算盘'}),rain({n:6,r:26,spread:104,time:1.4,harm:.08,rest:.8,name:'三更雪'}),slam({r:38,time:1.15,harm:.09,rest:.8,name:'盖印'})];v.attackAt=g.t+1
 let k=0,cold=0;const done=()=>lit.filter(Boolean).length
 e.tip=()=>{if(v.stagger>g.t)return null;const n=[0,1,2].filter(i=>!lit[i]).sort((i,j)=>dst(p,{x:BY[i][0],y:BY[i][1]})-dst(p,{x:BY[j][0],y:BY[j][1]}))[0];return n===undefined?null:{go:BY[n],stay:true}}
 e.each=()=>{if(e.quiet||e.lines)return;const warm=lit.some((q,i)=>q&&dst(p,{x:BY[i][0],y:BY[i][1]})<110);cold=Math.max(0,Math.min(1,cold+(warm?-.02:.0011)));e.meter('寒气',cold,'#9fd4ff');if(cold>=1){cold=.6;p.hp=Math.max(p.mhp*.3,p.hp-p.mhp*.1);g.fx('nova',p,{c:'#9fd4ff',r:60,flash:.4})}}
 while(!v.spent){
  const n0=done();e.goal(n0<3?'点起炉子':'雪夜掌柜',n0<3?n0+' / 3 只':'冰化了，放手打')
  yield ()=>{
   const soft=v.stagger>g.t;v.shell=soft&&v.hp>v.mhp*(1-done()/3)?0:done()===3?0:1e9
   if(v.spent)return true
   const n=soft?-1:BY.findIndex(([x,y],i)=>!lit[i]&&e.near(x,y,24))
   if(n>=0){k+=1/30/1.1;e.meter('打火石',k,'#ffd482');if(k>=1){k=0;e.meter('打火石');lit[n]=true;const [x,y]=STOVES[n];e.flare(x,y,9999,90,1,[1,.62,.26],0);e.toll({x,y},9+n,120);g.fx('nova',{x,y},{c:'#ffb35a',r:150,flash:.6,shake:.8});topple(g,v,5);return true}}
   else if(k){k=0;e.meter('打火石')}
   return false
  }
  if(!v.spent&&done()>n0){e.bark('host',['别点！……会化的！','外头没有路！你们走不出去！','那年我说，路好走，你去吧……'][done()-1],3);e.tone(.26+.16*done(),.32+.12*done(),.6);if(done()<3)for(const s of [-60,60])e.foe('patron',450+s,420,{hits:2.6})}
 }
 e.tip=null;e.each=null;e.meters.clear();g.cancel(v);e.goal();e.quiet=true;e.fade(1,.5);yield .7;g.mobs=[];return v
}

function* morning(e,ace,b){
 const g=e.g,p=e.actor,host=e.still('host',450,300,{name:'',scale:.86});host.a=0;Object.assign(p,{x:492,y:330,speed:0});p.a=-1.8
 for(const q of e.crew){Object.assign(q,{x:520,y:352,act:'hold',post:{x:520,y:352}});q.path=[]}const hot=e.extras.find(q=>q.art==='npcace');if(hot)Object.assign(hot,{x:408,y:346,follow:false,path:[]})
 e.tone(.62,.54,.56);e.look(466,304,1.6,0);e.fade(0,1);yield 1.2
 yield e.say(['host','……那年，也是这么大的雪。'],['host','有个客人说，家里有人等。非走不可。'],['host','我说，行，路好走，你去吧。'],['host','开春，雪化了一点。'],['host','他就在门口。离我的灯，三十步。'],['me','……'],['host','我就想，再也不让人走了。'],['host','睡着的人，不会冻死在外头。'])
 yield e.say(['me','你不是在留客。'],['me','你是在等他回来，好把灯点得再亮一点。'],['host','……'],['host','三十步。'],['host','我要是出去看一眼，就好了。'])
 const out=GUESTS.map((q,i)=>e.extra(q.art,{x:390+i*56,y:440+i%2*14}));e.look(450,420,1.2,1.4);yield 1
 yield e.say(['guestC','掌柜的，结账！'],['guestA','我付的那一天，还给我吧。疼就疼点。'],['guestB','我也要。我想再看看我闺女。'],['host','……外头的雪……'],[b,'我们送。一个一个送到家。'],['me','把你的炉子都搬到门口。'],['me','路上就看得见了。'],['host','……'],['host','哎。这就搬。'])
 out.forEach((q,i)=>e.go(q,[[420+i*30,520],[450,548]],44+i*3));e.look(450,470,1.05,2.4);for(let i=0;i<5;i++){e.flare(450+(i%2?26:-26),548-i*34,9999,30,.9,[1,.64,.28],1);e.toll({x:450,y:548-i*34},7+i,30);yield .45}
 yield 1.2;e.look(480,316,1.6,1.4);yield 1.2
 yield e.say(['host','点灯那孩子，临走问了我一句话。'],['host','他说，叔叔，要是没有人记得我了……'],['host','那我点的灯，还算不算数？'],['me','你怎么说的？'],['host','我说，灯亮着，就算数。'],['host','他高兴得很。冒着雪，往南边去了。'],[ace,'那个阿芯，到底是谁？'],['me','是一个，你也认识的人。'])
 e.look(450,420,.9,4);e.fade(.74,2.6);yield 1.6
 yield e.end('第十二章 · 住店只收时辰','那一页纸，被卖到哪里去了？')
}
export const inn={art:['npcace','npcelder','npcfather','npcmerchant','filmhost'],*play(e){
 const ace=e.hero===ACE?LARK:ACE,b=e.hero===WINTER?BLAZE:WINTER
 yield* hall(e,ace,b);yield* yard(e,ace,b);yield* morning(e,ace,b)
}}
