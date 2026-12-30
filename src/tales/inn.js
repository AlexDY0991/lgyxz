/** 第十二章 · 住店只收时辰. An inn where nobody pays in coin. The guests are
 * woken with the one bowl each of them asks for in his sleep; the innkeeper
 * lets nobody leave, and has his reason. */
import {ACE,BLAZE,LARK,WINTER,stand,reach} from './kit.js'
import {sweep,rain,slam,topple} from './moves.js'
import {live} from '../combat.js'
import {dst} from '../core.js'
const BOWLS=['热姜汤','羊肉面','甜酒酿','苦药茶'],SHELF=[[430,176],[498,190],[566,204],[632,218]]
const GUESTS=[
 {who:'guestA',art:'npcelder',x:150,y:292,at:[182,310],want:0,ask:'“……手没知觉了……再喝一口……”',lines:[['guestA','姜汤。……我爹送我出门那天，也灌了我一碗。'],['guestA','他送到村口。我说，别送了。他就真没再送。']]},
 {who:'guestB',art:'npcfather',x:362,y:172,at:[384,200],want:2,ask:'“……今天嫁闺女，我不能喝……”',lines:[['guestB','甜的。……我那天还是喝了。睡过去了。醒来，轿子都没影了。'],['me','所以这一天，您不想要了？'],['guestB','红的。她穿的是红的。……我刚想起来。']]},
 {who:'guestC',art:'npcmerchant',x:626,y:458,at:[600,476],want:1,ask:'“……多放辣……七个人，一碗……”',lines:[['guestC','够辣！……翻船那年，我们七个人分一碗面。他们都说不爱吃面，光喝汤。'],['me','你呢？'],['guestC','我信了。']]}
]
function* hall(e,ace,b){
 const g=e.stage(55,{x:270,y:560,a:2.6});e.tone(.72,.6,.56,true);e.tint=[1,.66,.32]
 const hot=stand(e,ace,{x:246,y:570,a:2.6},{follow:true}),B=e.friend(b,{x:292,y:576,a:2.6},'follow'),host=e.still('host',566,262,{name:'雪夜掌柜',scale:.8});host.a=3.6
 const folk=GUESTS.map(q=>e.extra(q.art,{x:q.x,y:q.y,ghost:[.7,.78,1]}))
 e.look(430,300,.95,0);e.fade(0,2);yield .8;e.title('第十二章 · 住店只收时辰','风雪路走到头，有一家不打烊的客栈',3.4);yield 3.4
 e.look(540,270,1.4,1.2);yield 1
 yield e.say(['host','外头雪大，进来坐。'],[ace,'先说好，我们没带多少钱。'],['host','不收钱，收时辰。哪一天不想要了，留在柜上，睡一觉就没了。'],...(b===BLAZE?[[BLAZE,'这茶都冻上了！他们睡了多久啊？'],['host','刚睡下。']]:[[WINTER,'这些客人，睡了多久了？'],['host','刚睡下。'],[WINTER,'他们茶碗里结了冰。']]))
 e.look(undefined,.8);e.quiet=false;const left=[0,1,2,3]
 for(const [n,q] of GUESTS.entries()){
  e.goal('听听客人在念什么',n+' / 3 人醒了',...q.at);yield reach(e,...q.at,28);e.goal();e.quiet=true;e.look(q.x,q.y,1.55,.7);yield .6;yield e.say([q.who,q.ask]);e.look(undefined,.6);e.quiet=false;let ok=false
  while(!ok){
   e.goal('去柜台端一碗',q.ask);e.answer=left.indexOf(q.want);yield e.choose(left.map(i=>[{x:SHELF[i][0],y:SHELF[i][1]},BOWLS[i]]));const got=left[e.picked];e.answer=0;e.toll({x:SHELF[got][0],y:SHELF[got][1]},11,24)
   e.goal('端给他',BOWLS[got],...q.at);yield reach(e,...q.at,28)
   if(got===q.want){ok=true;left.splice(left.indexOf(got),1)}
   else{e.bark(q.who,'……不是这个味。',2);e.foe('patron',q.at[0]+60,q.at[1]+30,{hits:3});e.goal('没退房的影子','端错了，会吵醒它们');yield ()=>e.clear()}
  }
  e.goal();e.quiet=true;const b=folk[n];e.look(b.x,b.y,1.6,.6);yield .4;b.ghost=null;g.fx('rise',b,{c:'#ffcf73',r:34,flash:.4});e.toll(b,6+n,60);yield .7;yield e.say(...q.lines);e.look(undefined,.6);e.quiet=false
  if(!n)e.bark('host','客官，小点声。',2.2)
 }
 // The fourth table: a small cup, and a page torn out.
 e.goal('还有一张桌子','楼梯旁边，凳子特别矮',690,252);yield reach(e,690,252,28);e.goal();e.quiet=true;e.look(690,228,1.75,.8);yield .7
 yield e.say(['note','（桌上摊着掌柜的账本。）'],['note','“阿芯。住一晚。”'],['note','“付：别人记得他的那些年。”'],['note','“换：一个清晨。”'],[ace,'就是那个点灯的？他把什么卖了？'],['me','我们。'],['host','他说，记得他的人少，怕不值钱。问我够不够。'],['me','你怎么说的？'],['host','我说，够了。'],['note','（他把账本合上。）'],['host','……多了。'])
 e.look(566,250,1.6,1);yield .9
 yield e.say(['me','那一页呢？'],['host','卖了。戴兜帽的客人，出了大价钱。'],['me','把门打开，让他们走。'],['host','雪还没停。'],b===BLAZE?[BLAZE,'雪不会停的！它挂在天上，动都不动！']:[WINTER,'雪挂在半空。它不会停了。'],['host','那就都别走了。']);e.fade(1,.7);yield .9
 return host
}

const STOVES=[[128,302],[452,182],[764,316]],BY=[[176,316],[452,216],[716,328]]
function* yard(e,ace,b){
 const g=e.stage(56,{x:450,y:520,a:3.1}),p=e.actor;e.tone(.5,.53,.68,true);e.tint=[1,.62,.28]
 const hot=stand(e,ace,{x:420,y:534,a:3.1},{follow:true}),B=e.friend(b,{x:484,y:534,a:3.1},'follow')
 const fires=STOVES.map(([x,y])=>e.flare(x,y,9999,56,.9,[1,.6,.26],0)),lit=[false,false,false]
 const v=e.boss('host',450,320,{name:'雪夜掌柜',hits:34,mercy:true,reach:46,pace:36,tough:9999,moves:[]});e.look(450,310,1.2,0);e.fade(0,1);yield 1.4
 yield e.say(['host','先熄灯。睡着了，就不冷了。'])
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
  if(!v.spent&&done()>n0){e.bark(...[['host','别点火！要化的！',2.4],['host','路不好走！……不好走的！',2.8],[WINTER,'他身上的冰，是从里面结的。',2.8]][done()-1]);e.tone(.26+.16*done(),.32+.12*done(),.6);if(done()<3)for(const s of [-60,60])e.foe('patron',450+s,420,{hits:2.6})}
 }
 e.tip=null;e.each=null;e.meters.clear();g.cancel(v);e.goal();e.quiet=true;e.fade(1,.5);yield .7;g.mobs=[];return v
}

function* morning(e,ace,b){
 const g=e.g,p=e.actor,host=e.still('host',450,300,{name:'',scale:.86});host.a=0;Object.assign(p,{x:492,y:330,speed:0});p.a=-1.8
 for(const q of e.crew){Object.assign(q,{x:520,y:352,act:'hold',post:{x:520,y:352}});q.path=[]}const hot=e.extras.find(q=>q.art==='npcace');if(hot)Object.assign(hot,{x:408,y:346,follow:false,path:[]})
 e.tone(.62,.54,.56);e.look(466,304,1.6,0);e.fade(0,1);yield 1.2
 yield e.say(['host','那年的雪，也这么大。有位客人非走不可，说家里在等。'],['host','我说，路好走，您去吧。'],['host','开春雪化了。他就在那儿。'],['note','（他指了指门外。三十步远。）'],[WINTER,'所以你不让他们醒。'],['host','睡着的人，冻不死。'],[WINTER,'我也这样做过。是一只雀。'],['host','它怎么样了？'],[WINTER,'没有死。'],[WINTER,'……也没有别的。'])
 const out=GUESTS.map((q,i)=>e.extra(q.art,{x:390+i*56,y:440+i%2*14}));e.look(450,420,1.2,1.4);yield 1
 yield e.say(['guestC','掌柜的，结账！'],['guestA','我那一天，还给我吧。'],['guestB','我也要。我再看看我闺女。'],['host','……路不好走。'],[ace,'我走前头。'],['me','天这么黑，没人看得见你。'],[ace,'那就听着呗。我嗓门大。'],['me','把炉子搬到门口去吧。'])
 out.forEach((q,i)=>e.go(q,[[420+i*30,520],[450,548]],44+i*3));e.look(450,470,1.05,2.4)
 for(const [i,[x,y]] of [[422,440],[478,440]].entries()){e.flare(x,y,9999,30,.9,[1,.64,.28],1);e.toll({x,y},7+i,30);yield .5}
 // The third he carries himself, thirty paces out.
 Object.assign(host,{x:450,y:380});const third=e.flare(450,388,9999,34,1,[1,.64,.28],1),from=e.time;yield ()=>{const k=Math.min(1,(e.time-from)/4);host.y=380+130*k;third.y=host.y+8;return k>=1};e.toll(third,9,50);yield e.say(['note','（掌柜搬了两只，放在门口。第三只，他一个人抱着，走出去三十步，放下了。）'],['note','（他在那儿站了一会儿，才走回来。）'])
 Object.assign(host,{x:450,y:300});e.look(480,316,1.6,1.4);yield 1.2
 yield e.say(['host','点灯那孩子，走的时候问我，要是没人记得他了，他点的灯还算不算数。'],['me','你怎么说？'],['host','我说，亮着就算。'],['host','他高兴得，鞋都穿反了。'],[ace,'这个阿芯，到底是谁啊？'],['me','你认识的。'],[ace,'我认识的人，我都记得。'],['note','（他低头看了看腰上那口小钟。）'],[ace,'……哦。'])
 e.look(450,420,.9,4);e.fade(.74,2.6);yield 1.6
 yield e.end('第十二章 · 住店只收时辰','那一页纸，被卖到哪里去了？')
}
export const inn={art:['npcace','npcelder','npcfather','npcmerchant','filmhost'],*play(e){
 const ace=e.hero===ACE?LARK:ACE,b=e.hero===WINTER?BLAZE:WINTER
 yield* hall(e,ace,b);yield* yard(e,ace,b);yield* morning(e,ace,b)
}}
