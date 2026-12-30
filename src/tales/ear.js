/** 老铁 · 左耳. The key is somewhere in the slag. The heaps breathe: dig while
 * they glow and the hand comes back empty. Then a door that opens outwards. */
import {BLAZE,port,wave} from './kit.js'
const HEAPS=[{x:2790,y:1692,foes:[['hound',-40,20],['hound',44,10]]},{x:2960,y:1690,foes:[['acolyte',-36,16],['spark',34,-10],['spark',0,-40]]},{x:2900,y:1590,foes:[['acolyte',-40,-10],['acolyte',40,10],['hound',0,46]]}]
function* shop(e){
 port(e,{x:226,y:404,a:3.6},12);e.extra('npc1',{x:200,y:384,name:'老铁',c:'#e0a070'})
 e.look(212,392,1.5,0);e.fade(0,1.5);yield .8;e.title('左耳','港口的人 · 老铁',3);yield 3.1
 yield e.say(['smith','墙那边，天天早上敲三下。咚咚咚。问我起了没有。'],['me','谁敲？'],['smith','老布，修锁的，西边来的。死三年了。'],['smith','我俩合开一扇门。我说往里开，他说往外开。吵了一架，一人装了一副合页。'],['me','那门怎么开？'],['smith','开不了！二十年没开过！'],['smith','他再说话，我就说我左耳聋了。他住我左边。'],['me','……您不聋？'],['smith','啥？大点声！'],['me','我说，钥匙呢？'],['smith','扔了！熔渣坡！'],['note','（他说完，往坡那边看了一眼。）'])
 e.fade(1,.8);yield .9
}
function* slag(e){
 const g=e.stage(1,{x:2830,y:1760,a:2.8});e.tone(.46,.38,.5,true);e.tint=[1,.5,.2]
 const glow=HEAPS.map(h=>e.flare(h.x,h.y,9999,46,.8)),heat=i=>.5+.5*Math.sin(e.time*1.7+i*2.1);e.each=()=>glow.forEach((q,i)=>{q.k=h(i)});const h=i=>.12+.88*heat(i)
 e.look(2880,1650,1,0);e.fade(0,1.1);e.title('熔渣坡','三堆渣，一把钥匙',3.2,true);yield 2.4;e.look(undefined,1);yield .8;e.quiet=false
 for(const [i,b] of HEAPS.entries()){
  e.goal('翻渣堆找钥匙',(i+1)+' / 3',b.x,b.y);e.way={x:b.x,y:b.y};yield ()=>e.near(b.x,b.y,100);e.way=null
  e.goal('赶走它们','渣堆暖和，它们不肯走');yield* wave(e,b.foes,b)
  e.goal('等它暗下去再翻','亮着的时候，烫手',b.x,b.y)
  for(;;){
   const dig=e.press({x:b.x+10,y:b.y+12},'翻一翻',{hint:!i});let hot=1
   yield ()=>{hot=heat(i);e.meter('渣堆',hot,hot<.3?'#8fd0d8':'#ff7a3a');e.hot=hot<.22;return dig()}
   if(hot<.34)break
   g.fx('nova',b,{c:'#ff7a3a',r:50,flash:.3,shake:.4});e.bark('me','烫！',1.4);yield .6
  }
  e.hot=undefined;e.meter('渣堆');glow[i].until=e.time+.6;g.fx('smoke',b,{c:'#5b5470',r:30})
  if(i<2){e.quiet=true;yield e.say(i?['note','（一副合页。新的，没用过。）']:['note','（一把铁勺，柄断了。）']);e.quiet=false}
 }
 e.goal();e.quiet=true;e.look(HEAPS[2].x,HEAPS[2].y,1.5,.8);yield .8
 yield e.say(['note','（第三堆翻到底，你摸到了钥匙。）'],['note','（上面缠着布条。扔的人怕它摔坏了。）'])
 e.fade(1,.8);yield .9
}
function* door(e){
 port(e,{x:226,y:404,a:3.6},12,[.7,.64,.72]);const iron=e.extra('npc1',{x:200,y:384,name:'老铁',c:'#e0a070'})
 e.look(212,392,1.6,0);e.fade(0,1);yield 1
 yield e.say(['smith','……你还真去了。'],['note','（老铁拆了一副合页。拆的是自己那副。）']);e.quiet=false
 e.goal('推开那扇门','往外推');yield e.press({x:236,y:392},'往外推',{hint:false});e.goal();e.quiet=true;e.toll({x:236,y:384},4,50);yield .8
 const pic='talkHorn'
 yield e.say(['note','（门往外开了。）'],['note','（老布的台子上摆着一排铜喇叭，是助听用的。一个比一个小，一个比一个细。）',{pic}],['note','（最后一个底下压着纸条：“老铁，试试这个。左耳用。”）',{pic}],['note','（老铁站了很久，把它塞进了左耳。）',{pic}],['me','听见什么了？',{pic}],['smith','……吵死了。',{pic}])
 e.fade(1,1);yield 1.4
 // Next morning, three knocks on a wall.
 e.tone(1,.94,.84,true);iron.x=196;iron.y=380;e.look(206,388,1.7,0);e.fade(0,1.2);e.title('第二天早上','',2.2,true);yield 2
 for(let i=0;i<3;i++){e.toll({x:180,y:372},2,30);yield .42}
 yield .5;const me=e.hero===BLAZE
 yield e.say(['note','（他朝墙上敲了三下。那边没有人。）'],['note',me?'（这边床上，你翻了个身。）':'（这边床上，裴燃翻了个身。）'],[BLAZE,'起了起了！'])
 e.fade(.72,2);yield 1.2;yield e.end('左耳','他还是说自己左耳不好使。')
}
export const ear={art:['npc1','talkHorn'],*play(e){yield* shop(e);yield* slag(e);yield* door(e)}}
