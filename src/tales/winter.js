/** 温雪 · 冻住就不疼了. Three wounded people and one healer. Cold buys time;
 * then the cold has to be let go, and that is the hard part. */
import {WINTER,MELODY,wave} from './kit.js'
import {dst} from '../core.js'
const beds=[{x:280,y:250},{x:560,y:240},{x:430,y:420}],TENT={x:420,y:310}

export const winter={art:['npc8','bust10'],*play(e){
 e.tint=[.42,.78,1.1];const g=e.stage(19,{x:420,y:366,a:0});e.tone(.5,.55,.72,true)
 const healer=e.friend(MELODY,{x:404,y:318,a:.4},'')
 const hurt=beds.map((b,i)=>Object.assign(e.extra(['npc8','npc4','npc7'][i],{x:b.x,y:b.y}),{blood:1,cold:0,done:false,leak:[1/46,1/60,1/74][i]}))
 e.look(420,330,1.4,0);e.fade(0,1.6);yield .8
 e.title('冻住就不疼了','人物章 · 温雪',3);yield 3.1
 yield e.say([MELODY,'三个人！我就两只手！'],[WINTER,'我可以帮忙。'],[MELODY,'你会治伤？'],[WINTER,'不会。我会让它停。'])
 e.look(undefined,.8);e.quiet=false
 // Every one bleeds unless frozen; cold lasts twenty-four seconds.
 const COLD=24;let lost=0
 e.each=()=>{
  hurt.forEach((h,i)=>{
   if(h.done)return
   const ice=h.cold-e.time
   if(ice<=0&&!e.quiet&&!e.lines)h.blood=Math.max(.08,h.blood-h.leak/30)
   if(ice>0&&Math.floor(e.time*2)!==h.tick){h.tick=Math.floor(e.time*2);e.flare(h.x,h.y,.8,24,.3+.3*ice/COLD,e.tint,0);if(ice<5)g.fx('ping',h,{c:'#ffb0a0',r:10})}
   e.meter('伤员 '+(i+1),h.blood,ice>0?'#9fdcff':h.blood<.35?'#ff6a5a':'#ffb0a0')
  })
 }
 const freeze=(h,i)=>{h.cold=e.time+COLD;g.fx('nova',h,{c:'#9fdcff',r:46,flash:.3,toll:8+i});g.fx('rise',h,{c:'#dff4ff',r:26})}
 e.goal('冻住三个人的伤口','谁流得快，先去谁那里')
 const left=()=>hurt.filter(h=>!(h.cold>e.time)&&!h.done)
 for(const [n,list] of [[['hound',-40,-30],['hound',40,-30]],[['soldier',-44,10],['hound',44,0],['hound',0,44]],null].entries()){
  const who=left();if(!who.length)break
  e.answer=who.map(h=>h.blood).indexOf(Math.min(...who.map(h=>h.blood)))
  if(!n)e.hint('use','走到伤员身边，点“互动”','走到伤员身边，按 F')
  yield e.choose(who.map(h=>[{x:h.x,y:h.y+12},'冻住伤口']),{cold:true})
  e.hint();const h=who[e.picked];freeze(h,n);e.bark('me',['不要动。马上就不疼了。','这一个流得快。先这一个。','三个。都停了。'][n],2.6);yield .5
  if(list){e.goal('挡开它们','血的味道会引来狼');yield* wave(e,list,h);e.goal('冻住三个人的伤口','谁流得快，先去谁那里')}
 }
 e.answer=undefined;e.goal();yield 1
 e.quiet=true;const held=e.time;e.look(420,330,1.36,1);yield 1
 yield e.say([MELODY,'真止住了！好，来，化开第一个。'],[WINTER,'化开会疼。'],[MELODY,'不化开，我怎么缝？'],[WINTER,'不缝，也不疼。'],['note','（苏音抬起头，看着你。）'],[MELODY,'谁教你的？'],[WINTER,'我家窗台上有一只雀，断了翅膀。我把它冻住了。九年，它没有疼过。'],[MELODY,'它飞过吗？'],[WINTER,'……没有。'],['note','（苏音拉过你的手，放在伤口上。）'],[MELODY,'从这个开始。我唱着，你慢慢来。'])
 for(const h of hurt)h.cold+=e.time-held
 e.look(undefined,.7);e.quiet=false
 for(let n=0;n<3;n++){
  const rest=hurt.filter(h=>!h.done)
  e.goal('化开冰，让苏音来治',(n+1)+' / 3');e.answer=rest.indexOf(rest.reduce((a,b)=>a.blood<b.blood?a:b))
  yield e.choose(rest.map(h=>[{x:h.x,y:h.y+12},'化开']))
  const h=rest[e.picked];h.cold=0;g.fx('nova',h,{c:'#ffd0b0',r:40,flash:.25});if(!n)e.bark('wounded','疼！疼死我了！',2)
  // The healer walks over; nobody may disturb her while she sews.
  healer.post={x:h.x+20,y:h.y+8};healer.act='';g.directions?.(healer,healer.post.x,healer.post.y)
  let sew=0,slip=0;e.goal('护住苏音','她在缝伤口')
  const send=()=>{for(const [k,a] of [['hound',.6+n],['hound',2.6+n],...(n?[['soldier',4.4+n]]:[]),...(n>1?[['acolyte',5.6]]:[])])e.runner(k,h.x+Math.sin(a)*120,h.y+Math.cos(a)*78,h,{hits:3,pace:46,reached:v=>{slip=e.time+2;v.aggro=e.actor.id;g.fx('smoke',healer,{c:'#4a3540',r:18})}})}
  yield ()=>dst(healer,healer.post)<16||(healer.stuck=(healer.stuck||0)+1)>210
  healer.stuck=0;send();const from=e.time;let line=n?3:0
  yield ()=>{
   if(line<3&&e.time-from>line*2){line++;line===1?e.bark(MELODY,'疼就对了！骂出来！',1.9):line===2?e.bark(WINTER,'他在骂我。',1.8):e.bark(MELODY,'好事！',1.8)}
   if(!(slip>e.time))sew+=1/(30*(8+n*1.5));e.meter('缝合',sew,'#ffb0c8')
   h.blood=Math.max(h.blood,.1)
   // Others may thaw meanwhile: a cold hand in passing is enough.
   for(const q of hurt)if(q!==h&&!q.done&&!(q.cold>e.time)&&e.near(q.x,q.y,44)&&e.used[1]){freeze(q,n);g.fx('rise',q,{c:'#dff4ff',r:18})}
   e.used[1]=false
   return sew>=1
  }
  h.done=true;h.blood=1;e.meter('缝合');e.meter('伤员 '+(hurt.indexOf(h)+1));g.fx('rise',h,{c:'#ffb0c8',r:34,flash:.3});e.toll(h,6+n,50)
  yield ()=>e.clear();yield .5
 }
 e.each=null;e.goal();yield .8
 e.foe('spike',420,190,{hits:30,name:'追着血味来的狼王'});e.goal('最后一只','它追了他们一路');yield ()=>e.clear()
 e.goal();yield 1;e.quiet=true;e.look(420,330,1.4,1);yield 1
 yield e.say(['wounded','姑娘，刚才冻着那会儿，真舒服，一点都不疼。'],[WINTER,'嗯。'],['wounded','就是听不见。她说，她喊了我一路。'],['note','（你看着自己的手。）'],[MELODY,'怎么了？'],[WINTER,'我想回家一趟。'],[MELODY,'回去干什么呀？'],[WINTER,'看看窗台。'])
 e.fade(.72,2.4);yield 1.4
 yield e.end('冻住就不疼了','那只雀，还在窗台上。')
}}
