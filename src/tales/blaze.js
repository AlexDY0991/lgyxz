/** 裴燃 · 没人认识的铺子. Embers go cold in the hand, so he runs; the mark on
 * his knife shows only when somebody strikes at the right moment. */
import {BLAZE,port,wave,reach} from './kit.js'
const FORGE={x:2890,y:1610}

function* shop(e){
 port(e,{x:226,y:404,a:3.6},12)
 e.extra('npc1',{x:200,y:384,name:'老铁',c:'#e0a070'})
 e.look(212,392,1.5,0);e.fade(0,1.5);yield .8
 e.title('没人认识的铺子','人物章 · 裴燃',3);yield 3.1
 yield e.say([BLAZE,'老铁！帮我看个印！'],['smith','啥？饼？'],[BLAZE,'印！刀柄上的！'],['note','（老铁翻过刀柄，看了很久。）'],['smith','没见过。'],[BLAZE,'港里的铺子，你不是全认得吗？'],['smith','全认得。没见过。'],[BLAZE,'那你看看，打了多少年了？'],['smith','去年打的。'],[BLAZE,'不可能！我从小就带着它！我爹给我的！'],['smith','你爹什么样的人？'],[BLAZE,'我爹啊，他……'],['note','（你张着嘴，没有下一句。）'],['note','（老铁把刀塞回你手里。）'],['smith','这种印，要烧红了才看得全。熔渣坡有口老炉子，去吧。'],['smith','晚上给你留门。'],[BLAZE,'啥？大点声！'],['smith','我说快滚！'])
 e.fade(1,.8);yield .9
}

function* slag(e){
 const g=e.stage(1,{x:2790,y:1730,a:2.4})
 e.tone(.4,.34,.5,true);e.look(FORGE.x,FORGE.y+20,1.2,0);e.fade(0,1.1)
 const fire={id:'forge',kind:'mechanism',lit:false,name:'老炉子',...FORGE};g.points.push(fire);e.title('熔渣坡','炉子是冷的',3.4,true);yield 2.2
 e.look(undefined,1);yield .8
 e.quiet=false
 const beds=[{x:2776,y:1560,foes:[['hound',-24,-20],['hound',30,-10],['scribe',4,-40]]},{x:3040,y:1690,foes:[['acolyte',-30,-10],['scribe',30,-24],['hound',0,30]]},{x:2990,y:1440,foes:[['acolyte',-30,10],['acolyte',34,0],['scribe',0,-36]]}]
 for(const [i,b] of beds.entries()){
  e.goal('找火种',(i+1)+' / 3',b.x,b.y);e.way={x:b.x,y:b.y}
  yield ()=>e.near(b.x,b.y,110)
  yield* wave(e,b.foes,b)
  for(;;){
   yield e.press(b,'取火种',{hint:!i})
   // Warm for fourteen seconds. Being quick is all he has ever been good at.
   const from=e.time,LIFE=i===2?11.5:13.5;let last=0,ok=false
   if(!i)e.hint(2,'火种会凉。快跑，掠火更快','火种会凉。按住 Shift 快跑，按 '+e.key(2)+' 掠火')
   e.goal('趁热送回炉子','别让它凉了',FORGE.x,FORGE.y);e.way={...FORGE}
   if(i)for(const s of [-1,1])e.foe('hound',(b.x+FORGE.x)/2+s*30,(b.y+FORGE.y)/2,{hits:2.2})
   yield ()=>{
    const k=1-(e.time-from)/LIFE;e.meter('火种',k,'#ff9a4a')
    if(e.time-last>.12){last=e.time;e.flare(e.actor.x,e.actor.y-4,.5,26+26*k,.5+.4*k,e.tint,0)}
    ok=e.near(FORGE.x,FORGE.y,42);return ok||k<=0
   }
   e.meter('火种');e.hint()
   if(ok)break
   e.bark(BLAZE,'凉了？！我跑得还不够快？',2.4);e.goal('再取一次火种','',b.x,b.y);e.way={x:b.x,y:b.y};yield 1
  }
  e.way=null
  g.fx('nova',FORGE,{c:'#ff8a3a',r:60+i*20,flash:.35,toll:5+i});e.flare(FORGE.x,FORGE.y,600,40+i*16,.6+i*.12);fire.lit=true
  if(!i)e.bark(BLAZE,'着了！还差两把！',2.4)
  yield ()=>e.clear();yield .7
 }
 yield* strike(e,g)
}

function* strike(e,g){
 // Three blows, each when the iron is brightest.
 let hits=0,speed=1.5;const from=e.time
 e.goal('趁热敲下去','读条最亮的时候，按“互动”',FORGE.x,FORGE.y)
 while(hits<3){
  const start=e.time;const heat=()=>.5-.5*Math.cos((e.time-start)*speed*2)
  let hot=0;const hit=e.press({x:FORGE.x+22,y:FORGE.y+10},'落锤',{hint:!hits})
  yield ()=>{hot=heat();e.meter('铁的火候',hot,hot>.74?'#fff1b8':'#ff7a3a');e.hot=hot>.74;return hit()}
  e.hot=undefined
  if(hot>.74){
   hits++;speed+=.35;g.fx('nova',FORGE,{c:'#ffd08a',r:80,flash:.5,shake:.5,toll:8+hits});e.title(['当。','当。','当。'][hits-1],'',1.1,true)
   if(hits<3){e.meter('铁的火候');yield .5;yield* wave(e,hits===1?[['hound',-70,30],['hound',76,26]]:[['acolyte',-76,20],['acolyte',80,24],['hound',6,76]],FORGE)}
  }else{g.fx('smoke',FORGE,{c:'#5b5470',r:24});e.bark(BLAZE,'早了早了！',2);yield .5}
 }
 e.meter('铁的火候');e.goal();e.quiet=true;e.look(FORGE.x,FORGE.y+6,1.56,1.2);yield 1.4
 yield e.say(['note','（刀柄烧得通红，印露出来了。门，火。底下还有一行字。）'],[BLAZE,'“给阿燃。慢点跑。”'],['note','（你把这几个字，看了好几遍。）'],[BLAZE,'……字真难看。'],[BLAZE,'爹，你长什么样来着？'],['note','（炉子里噼啪响了一声。）'],[BLAZE,'算了。先记住字。'])
 e.look(undefined,.8);yield .6;e.quiet=false
 e.foe('devour',FORGE.x+70,FORGE.y+70,{hits:26,name:'来抢炉火的吞火者',scale:1.3});g.fx('nova',{x:FORGE.x+70,y:FORGE.y+70},{c:'#ff6a3a',r:90,flash:.4,shake:.7})
 e.goal('守住炉火','看准了，第三刀');e.bark(BLAZE,'来得正好！我现在就想找人打一架！',3)
 yield ()=>e.clear()
 e.goal();yield 1;e.quiet=true;e.fade(1,.8);yield .9
 // The old man has come out with a lamp, all the way to the foot of the slope.
 const G=e.stage(1,{x:2806,y:1716,a:.6});e.tone(.32,.3,.52,true);const old=G.grid.nearest(2776,1740);e.extra('npc1',{x:old.x,y:old.y,name:'老铁',c:'#e0a070'});e.flare(old.x+8,old.y,9999,40,.8);e.look(2790,1726,1.5,0);e.fade(0,1);yield 1
 yield e.say(['smith','看见了？'],[BLAZE,'看见了。是写给我的。'],['smith','铺子在哪儿？'],[BLAZE,'不知道。'],['smith','还找不找？'],[BLAZE,'找啊。'],['note','（你往坡下跑，跑了几步，慢了下来。）'],['smith','今天怎么用走的？'],[BLAZE,'有人让我慢点。'])
 e.fade(.72,2);yield 1.2
 yield e.end('没人认识的铺子','去年打的刀，他带了一辈子。')
}
export const blaze={art:['npc1'],*play(e){yield* shop(e);yield* slag(e)}}
