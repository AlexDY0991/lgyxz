/** 周嫂 · 灭灯. One round of the night watch with the wife of a man who always
 * said nothing ever happens on it. Five lamps, and what he wrote at the last. */
import {NIGHT,wave,reach} from './kit.js'
import {dst} from '../core.js'
const POSTS=[[446,452],[352,398],[250,366],[470,250],[547,236]]
function* round(e){
 const g=e.stage(8,{x:470,y:486,a:3.4}),p=e.actor;e.tone(...NIGHT,true);for(const [x,y] of POSTS)e.lamp(x,y)
 const zhou=e.extra('npcaunt',{x:446,y:492,name:'周嫂',c:'#8fb0e0'})
 e.look(458,478,1.5,0);e.fade(0,1.5);yield .8;e.title('灭灯','港口的人 · 周嫂',3);yield 3.1
 yield e.say(['aunt','我家那口子啊，说夜班最没意思，走一夜，屁事没有。我不信。你陪我走一趟。'])
 zhou.follow=true;e.look(undefined,.8);e.quiet=false
 const lamp=function*(i){const [x,y]=POSTS[i];e.goal('点巡夜的灯',(i+1)+' / 5',x,y+10);yield reach(e,x,y+12,44);yield e.press({x,y:y+12},'点灯',{hint:!i});const b=e.lamps[i];b.lit=true;g.fx('rise',b,{c:'#ffcf73',r:20,flash:.16});g.fx('nova',b,{c:'#ffcf73',r:16,toll:9+i})}
 const stop=function*(x,y,...say){e.goal();e.quiet=true;e.look(x,y,1.55,.6);yield .7;yield e.say(...say);e.look(undefined,.6);e.quiet=false}
 yield* lamp(0);yield* stop(...POSTS[0],['aunt','你看这钉子，歪的。他钉的。家里那个也歪。'])
 yield* lamp(1);e.goal('夜里的影子','别让它们靠近周嫂');e.bark('aunt','这叫屁事没有？！',2.4);yield* wave(e,[['patron',-60,-20],['patron',58,10],['hound',10,-60]],{x:352,y:398});yield* stop(352,404,['me','您没事吧？'],['aunt','我没事。他有事。回去我再问他。'])
 yield* lamp(2);yield* stop(...POSTS[2],['aunt','哎，这不是我那块坐垫吗！我找了两年！他说让狗叼走了！'],['me','你们家有狗？'],['aunt','没有啊！'])
 yield* lamp(3);e.goal('又来了','这一拨多');e.bark('aunt','他回家一个字都没提！',2.6);yield* wave(e,[['patron',-60,10],['hanger',40,-10],['patron',50,40],['hound',-10,60]],{x:470,y:262})
 yield* lamp(4)
 // The last lamp must burn until morning; what comes wants it out.
 const L=e.lamps[4];let fuel=1,next=0,n=0;const from=e.time,LONG=30;e.goal('守住最后一盏灯','守到天亮',L.x-14,L.y+20);zhou.follow=false;e.go(zhou,[[L.x-30,L.y+10]])
 e.bark('aunt','还有这么多？他一个人？',2.6)
 yield ()=>{
  const t=e.time-from;e.meter('天快亮了',t/LONG,'#ffcf73');e.meter('灯油',fuel,'#ff9a4a')
  if(e.time>next&&t<LONG-5){next=e.time+4.2;for(const [x,y] of [[[430,300],[600,250]],[[470,250],[480,330]],[[600,250],[430,300]]][n++%3])e.runner(n%2?'patron':'hound',x,y,L,{pace:44,hits:2.2,reached:v=>{v.eats=true}})}
  for(const v of g.mobs)if(v.eats&&!v.dead&&dst(v,L)<40)fuel=Math.max(.05,fuel-.0012)
  return t>=LONG
 }
 e.meter('天快亮了');e.meter('灯油');for(const v of [...g.mobs])g.fx('smoke',v,{c:'#5b5470',r:30});g.mobs=[];g.threats=[];e.goal();e.quiet=true;e.tone(.7,.68,.86);e.look(L.x-6,L.y+6,1.6,1);yield 1.4
 const pic='talkWall'
 yield e.say(['note','（城角的墙砖上刻满了小字，一行挨着一行。）',{pic}],['note','（“十点一刻，灭灯。”“十点半，灭灯。”“十一点了，还不睡。”）',{pic}],['aunt','这记的什么？哪家的灯？',{pic}],['note','（从这里望下去，只看得见一扇窗。是染坊的。）',{pic}],['note','（周嫂没有说话。她顺着墙，一行一行摸到最底下。）',{pic}],['note','（“十二点。灯还亮着。”）',{pic}],['aunt','……他还有脸说我。',{pic}])
 e.fade(1,1.2);yield 1.4
 zhou.x=-900;e.tone(...NIGHT,true);const nine=e.extra('npc8',{x:480,y:262,name:'陈九',c:'#a9c99a'});Object.assign(p,{x:446,y:300});e.look(534,240,1.6,0);e.fade(0,1.2);e.title('第二天夜里','',2.2,true);e.go(nine,[[536,246]],40);yield 2.6
 yield e.say(['note','（陈九当班。他走到城角，往下看了一眼，掏出小刀。）'],['watch','十点。灭灯。'],['watch','……今天睡得早。'])
 e.fade(.72,2);yield 1.2;yield e.end('灭灯','夜班真没意思。他走了二十年。')
}
export const lights={art:['npcaunt','npc8','talkWall'],*play(e){yield* round(e)}}
