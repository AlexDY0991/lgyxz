/** 苏音 · 停在半句的歌. A whale sings from the clouds, always as far as the same
 * note. She sings it back, stone by stone, and then a note nobody taught her. */
import {MELODY,wave,reach} from './kit.js'
const stones=[{x:226,y:190,n:3,c:'#8fd8e8'},{x:334,y:184,n:5,c:'#ffb0c8'},{x:326,y:246,n:6,c:'#ffe08a'},{x:246,y:240,n:8,c:'#b8a8ff'}]
const names=['低音','中音','高音','最高音'],song=[[0,2,1],[0,2,1,3],[0,2,1,3,2]]

export const melody={art:['npc6'],*play(e){
 e.tint=[.5,.72,1];const g=e.stage(5,{x:452,y:352,a:4});e.tone(.4,.5,.78,true)
 e.extra('npc6',{x:476,y:336,name:'云帆船长',c:'#ff9b7a'})
 const whale=e.still('whale',300,200,{scale:.62});Object.assign(whale,{x:92,y:92,a:1.5})
 let swim=0;const drift=()=>{swim+=.004;whale.x=92+26*Math.sin(swim);whale.y=88+8*Math.sin(swim*1.7)};e.each=drift
 e.look(462,344,1.42,0);e.fade(0,1.6);yield .8
 e.title('停在半句的歌','人物章 · 苏音',3);yield 3.1
 yield e.say(['captain','又唱了。每天都是这个时候。'],['captain','船都不敢出去。'],['me','嘘。'],['me','……它在唱歌。'],['captain','那叫唱歌？'],['me','你听。到这儿，停了。'],['me','每次都停在同一句。'])
 e.look(130,130,1.05,2);yield 2.2;e.toll({x:120,y:130},1,150);yield 1.4;e.look(undefined,1.2);yield 1
 e.quiet=false;e.goal('去听星台','那里的石头会应声',300,222)
 yield reach(e,300,222,60)
 const glow=(i,sec=.9)=>{const s=stones[i];e.flare(s.x,s.y,sec,46,.95);g.fx('nova',s,{c:s.c,r:34,flash:.2,toll:s.n});g.fx('rise',s,{c:s.c,r:18})}
 const listen=function*(seq){
  e.quiet=true;e.goal();e.look(284,214,1.16,.7);yield .8;e.title('听','',1,true);yield 1
  for(const i of seq){glow(i);yield .78}
  yield .4;e.look(undefined,.6);e.quiet=false;yield .3
 }
 const foes=[[['ray',0,70,{hits:7}]],[['wing',-60,30,{hits:7}],['bee',60,30],['bee',40,66]],[['ray',-66,30,{hits:6}],['ray',72,10,{hits:6}],['bee',0,76]]]
 for(const [round,seq] of song.entries()){
  if(round)e.bark('me',['','它多唱了一个音。','这就是一整句了。'][round],2.6)
  for(;;){
   yield* listen(seq)
   let at=0,ok=true
   while(at<seq.length&&ok){
    e.goal('照着唱回去',(at+1)+' / '+seq.length);e.answer=seq[at]
    if(!round&&!at)e.hint('use','走到亮过的石头旁，点“互动”','走到亮过的石头旁，按 F')
    yield e.choose(stones.map((s,i)=>[s,names[i]]))
    e.hint();glow(e.picked,1.4);ok=e.picked===seq[at];at++;yield .3
   }
   e.answer=undefined
   if(ok)break
   e.bark('me','不对。再听一遍。',2);g.fx('smoke',e.actor,{c:'#5b6a88',r:20});yield 1.2
  }
  g.fx('nova',{x:284,y:214},{c:'#ffb0c8',r:120,flash:.3});e.goal()
  e.bark('captain',['它……转过来了？','它游近了。它在听你唱。','（脱下了帽子）'][round],2.6);yield 1.4
  if(round<2){e.goal('歌声引来了别的东西','');yield* wave(e,foes[round],{x:284,y:214});yield .6}
 }
 // The line that is always missing.
 e.quiet=true;e.look(120,130,1,2);yield 2;e.title('它又停在这儿了','',2.4,true);yield 2.6
 e.look(284,214,1.3,1);yield 1
 yield e.say(['captain','后面呢？'],['me','没有了。它不会唱后面的。'],['captain','忘词了？'],['me','不是忘了。'],['me','它在等人接。'])
 e.look(undefined,.6);e.quiet=false;e.answer=1
 e.goal('替它唱完','没有人告诉过你下一个音。你来定。');e.hint('use','选哪一块都可以','选哪一块都可以')
 yield e.choose(stones.map(s=>[s,'最后一个音']),{cold:true})
 e.answer=undefined;const own=e.picked;e.hint();e.goal();e.quiet=true;glow(own,3);e.look(200,170,1,1.6);yield 2.2
 // It answers with the player's own note.
 e.toll({x:120,y:130},stones[own].n,190);g.fx('nova',{x:180,y:170},{c:stones[own].c,r:150,flash:.4});yield 1
 for(const i of [0,2,1,3,2,own]){glow(i,1.4);yield .5}
 e.title('它跟着你，唱完了一整句','',3.4,true);yield 2.6
 e.look(undefined,.7);e.quiet=false;e.bark('captain','有东西从它背上掉下来了！',2.4);yield .8
 e.goal('守住听星台','别让它们打断这首歌')
 yield* wave(e,foes[2],{x:284,y:214});e.foe('anchor',284,262,{hits:22,name:'拽着鲸鱼的人'});g.fx('nova',{x:284,y:262},{c:'#8fa0ff',r:80,flash:.3,shake:.6})
 yield ()=>e.clear()
 e.goal();yield 1;e.quiet=true;e.look(284,214,1.36,1);yield 1
 yield e.say(['captain','它唱的到底是什么？'],['me','（没有马上回答）'],['me','好像有一个词。'],['me','“……重。”'],['captain','重？什么重？'],['me','也可能是我听错了。'],['me','（把一只海螺贴在耳边，又放下来）'],['me','晚安。明天我还来接这一句。'])
 e.look(120,130,.96,3);e.toll({x:120,y:130},1,150);e.fade(.72,3);yield 1.8
 yield e.end('停在半句的歌','它背上，到底驮着什么？')
}}
