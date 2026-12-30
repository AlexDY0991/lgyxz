/** 顾山茶 · 花还没落. Three gaps, one shield. The torch that goes out says
 * where they will come from; she has to be there first. */
import {CAMELLIA,LUNA,wave} from './kit.js'
const MID={x:420,y:300},gaps=[{x:270,y:290,from:[222,292],name:'西边'},{x:430,y:160,from:[430,112],name:'北边'},{x:580,y:250,from:[664,240],name:'东边'}]

export const camellia={art:['npc8','npc9','bust13'],*play(e){
 const g=e.stage(18,{x:420,y:336,a:0});e.tone(.36,.4,.62,true)
 const folk=[['npc9',404,312],['npc8',446,300],['npc4',386,290],['npc3',456,322]].map(([a,x,y])=>e.extra(a,{x,y}))
 const fires=gaps.map(q=>{const b=e.lamp(q.x,q.y-14);b.lit=true;return b})
 const flower=e.flare(MID.x,MID.y-14,9999,30,.5)
 e.look(MID.x,MID.y+10,1.42,0);e.fade(0,1.6);yield .8
 e.title('花还没落','人物章 · 顾山茶',3);yield 3.1
 yield e.say(['note','（守夜人营地。正中间有一棵山茶，开得正好。）'],['elder','姑娘，你三天没合眼了。'],[CAMELLIA,'花还没落。我答应过大家，花落以前，不收盾。'],['elder','钟都停了，它不会落了。'],['note','（你看了看那棵树。）'],[CAMELLIA,'您说得是。那我多站一会儿。'])
 e.look(undefined,1);e.quiet=false
 e.title('三个缺口，一面盾','哪边的火把灭了，它们就从哪边来',4.6,true)
 let calm=1,blocked=0,said=0
 const lines=['此路不通，请回。','得罪了。','下一位。']
 /** One gap goes dark; two breaths later they run for the camp. */
 const rush=function*(i,list,wait=2.3){
  const q=gaps[i],b=fires[i];b.lit=false;g.fx('smoke',b,{c:'#39404e',r:30});g.fx('ping',q,{c:'#ff9d7a',r:30})
  e.goal(q.name+'的火把灭了','去缺口上站住',q.x,q.y);e.way={x:q.x,y:q.y}
  yield wait
  for(const [k,dx=0,dy=0,more] of list)e.runner(k,q.from[0]+dx,q.from[1]+dy,{x:MID.x+dx*.4,y:MID.y+dy*.4},{hits:3,pace:62,...more,
   met:()=>{blocked++;g.fx('rise',e.actor,{who:e.actor.id,c:'#ffb0b8',r:40});if(blocked%3===1)e.bark('me',lines[said++%lines.length],1.8);if(e.dark>.1)e.fade(0,.18)},
   reached:v=>{calm-=.2;v.aggro=e.actor.id;const s=folk[Math.floor(e.time*7)%folk.length];g.fx('smoke',s,{c:'#4a3540',r:24});e.bark('guard','它们进来了！',1.8)}})
 }
 const rest=()=>{e.way=null;fires.forEach(b=>{if(!b.lit){b.lit=true;g.fx('rise',b,{c:'#ffcf73',r:20})}});calm=Math.max(calm,.4)}
 const hold=function*(){
  let inside=false
  yield ()=>{
   e.meter('营地',calm,'#ff9ab0')
   if(!inside&&!g.mobs.some(v=>v.prey&&!v.dead)){inside=true;e.way=null;if(!e.clear())e.goal('清掉剩下的','别让它们靠近火堆')}
   return e.clear()
  }
  rest()
 }
 // One at a time.
 yield* rush(0,[['hound'],['hound',-8,18]]);yield* hold();yield .7
 yield* rush(2,[['hound'],['soldier',10,16],['hound',4,-16]]);yield* hold();yield 1
 // Two at once, and she is tired: the eyes close by themselves.
 yield* rush(1,[['hound',-12],['hound',12]],1.9);yield* rush(0,[['soldier'],['bee',-6,16]],1.2);yield* hold()
 e.quiet=true;e.fade(1,1.1);yield 1.5;e.fade(0,.15);g.fx('nova',e.actor,{c:'#ffffff',r:30});yield .4
 yield e.say(['guard','顾姑娘，你刚才睡着了。'],[CAMELLIA,'眨了一下眼。'],['guard','你眨了半炷香。'])
 e.quiet=false
 e.goal('撑住','挡下一次，就清醒一点')
 yield* rush(2,[['hound'],['hound',6,18],['bee',8,-14]],1.9);e.fade(.5,3.4)
 yield* rush(0,[['soldier',0,-10],['hound',-6,14]],1.5);yield* hold();e.fade(.45,3)
 yield* rush(1,[['iron',0,4,{hits:10,pace:44}]],1.7);yield* hold();e.fade(0,.3);yield .6
 // All three.
 e.bark('guard','三边都灭了！',2.6);fires.forEach(b=>b.lit=false)
 yield* rush(0,[['hound'],['hound',-6,16]],1.5);yield* rush(2,[['soldier'],['hound',8,14]],2.6);yield* rush(1,[['thorn',0,4,{hits:24,pace:34,name:'闻着花香来的'}]],2.4)
 e.fade(.38,5);yield* hold();e.fade(0,.6);e.meter('营地');e.goal();yield 1
 e.quiet=true
 const girl=e.cast(LUNA,{x:372,y:356});e.go(girl,[[404,336]],50);e.look(MID.x,MID.y+24,1.55,1.4)
 e.go(folk[0],[[436,326]],40);yield 1.8
 yield e.say([LUNA,'花落了。'],[CAMELLIA,'……哪里？'],['note','（小月摊开手。一片红布，剪得歪歪扭扭。）'],['note','（你看了很久。）'],[CAMELLIA,'是落了。'],[LUNA,'那你可以睡了。'],[CAMELLIA,'一刻钟。'],[LUNA,'我给你数着。'],[CAMELLIA,'到了，一定要叫我。'],[LUNA,'一定。'])
 e.fade(.86,3);e.g.fx('ping',e.actor,{c:'#ff9ab0',r:20});e.toll(e.actor,4,30);yield 2.4
 e.title('盾，第一次放在了地上','',3.4,true);yield 3.4
 e.title('营地里的人，一个一个站到了缺口上','没有人说那片花瓣是布做的',4.4,true);yield 4.2
 for(const [i,f] of folk.entries())Object.assign(f,{path:[],moving:false,...[{x:284,y:292},{x:430,y:176},{x:566,y:254},{x:446,y:330}][i]})
 rest();e.fade(0,1.6);yield 1.6;yield e.say(['note','（一刻钟。）'],[CAMELLIA,'几个人？'],[LUNA,'都在。'],['note','（她又数了一遍。都在。）']);e.fade(.72,2.4);yield 1.4
 yield e.end('花还没落','她睡了一刻钟。')
}}
