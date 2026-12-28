/** 第三章 · 第八个名字. A library where somebody would rather not be remembered:
 * first keep out of its sight, then read what was cut away, then fight someone
 * who takes the names of your friends. Calling a name is the strongest blow. */
import {DRAKE,LARK,WINTER,DAWN,MELODY,CAMELLIA,BLAZE,LUNA,port,other,reach} from './kit.js'
import {topple,spokes,rain,halo} from './moves.js'
import {disk} from '../encounters.js'
import {heroes,dst} from '../core.js'
import {live} from '../combat.js'
const alone={
 [DRAKE]:'（手里有盾。盾后面……本来有谁？）',[LARK]:'（歌唱到一半，忘了是唱给谁听的。）',[WINTER]:'（手很冷。原来手是会冷的。）',
 [DAWN]:'（箭搭在弦上，不知道该照给谁看。）',[MELODY]:'（有人叫过你。用的是哪两个字？）',[CAMELLIA]:'（你答应过谁一件事。是谁，什么事？）',
 [BLAZE]:'（你一直在跑。可是要跑到谁那里去？）',[LUNA]:'（铃在手里。你忘了怎么摇。）'
}
function* door(e,a,b){
 const g=e.stage(6,{x:447,y:534,a:3.1});e.tone(.36,.42,.72,true)
 e.friend(a,{x:424,y:544,a:3.1});e.friend(b,{x:472,y:544,a:3.1})
 e.look(400,400,1,0);e.fade(0,1.8);yield .8
 e.title('第三章 · 第八个名字','八位守钟人，只有七页',3);yield 1.2;e.look(447,520,1.4,2.4);yield 2
 yield e.say([b,'这里收着所有守钟人的歌？'],[a,'收着他们的名字。'],[b,'好安静。连脚步声都没有。'],[a,'书蕴说，馆长不让任何人进来。'],['me','那就别让他看见。'])
 e.look(undefined,.8);e.quiet=false;e.tint=[.72,.78,1.15]
 // The eyes: pools of light that walk up and down the shelves.
 const eyes=[{path:[[330,330],[470,330]],v:46},{path:[[250,370],[250,470]],v:40},{path:[[560,390],[700,390]],v:52},{path:[[400,250],[400,440]],v:44}].map((q,n)=>({...q,x:q.path[0][0],y:q.path[0][1],to:1,n,light:e.flare(q.path[0][0],q.path[0][1],900,42,1.15,[.72,.78,1.15],2)}))
 let safe=0,seen=0
 const watch=()=>{
  for(const q of eyes){
   if(e.time>safe&&!e.quiet){const [x,y]=q.path[q.to],d=dst(q,{x,y}),k=Math.min(1,q.v/30/Math.max(d,.01));q.x+=(x-q.x)*k;q.y+=(y-q.y)*k;if(d<4)q.to=1-q.to}
   q.light.x=q.x;q.light.y=q.y
   if(e.time>safe&&!e.quiet&&!e.lines&&dst(q,e.actor)<31){
    safe=e.time+4;seen++;const p=e.actor;g.fx('nova',p,{c:'#c8d0ff',r:60,flash:.5,shake:.6});e.bark('none',['有人来过这里吗？','没有。没有人来过。','你没有来过。'][seen%3],2.4)
    e.foe('scribe',q.x+34,q.y-18,{hits:3.4});if(seen>1)e.foe('scribe',q.x-34,q.y-18,{hits:3.4})
   }
  }
 }
 e.each=watch
 e.tip=()=>null
 const pages=[[{x:250,y:432},'第三页','守雪钟的人，一辈子没有见过海。'],[{x:640,y:392},'第五页','守沙钟的人，每天把自己的影子扶正。'],[{x:440,y:236},'第七页','守潮钟的人，走的时候门没有关。']]
 e.goal('找回散掉的书页','光是他的眼睛。别走进去。')
 e.bark(a,'光扫过来的时候，等一等。',3)
 const left=pages.map(([at,name],n)=>{const b={id:'page'+n,kind:'mechanism',lit:true,marked:true,touch:true,name,...at};g.points.push(b);return b})
 // The hand of the test walks when the light is elsewhere.
 e.tip=()=>{const b=left.slice().sort((u,v)=>dst(u,e.actor)-dst(v,e.actor))[0];if(!b||g.mobs.some(live))return null;return eyes.some(q=>dst(q,e.actor)<58&&dst(q,b)<dst(e.actor,b))?{go:[e.actor.x,e.actor.y+30],stay:true}:{use:b.id}}
 while(left.length){
  yield ()=>left.some(b=>b.id===e.touched)
  const b=left.find(q=>q.id===e.touched);e.touched=null;left.splice(left.indexOf(b),1);g.points=g.points.filter(q=>q!==b);g.fx('rise',b,{c:'#cfd8ff',r:26,flash:.2})
  const [,name,line]=pages[+b.id.slice(4)];e.goal('找回散掉的书页',(3-left.length)+' / 3');e.title(name,line,3.2,true);yield .6
 }
 e.tip=null;e.goal('把书页放回去','',385,300);yield ()=>!g.mobs.some(live);yield reach(e,385,300,44)
 e.each=null;for(const q of eyes)q.light.until=e.time+.8;return g
}
function* cut(e,a,b){
 const g=e.g,desk={x:385,y:284};e.quiet=true;e.goal();const A=e.who(a),B=e.who(b)
 Object.assign(A,{x:356,y:308,a:2.4});Object.assign(B,{x:414,y:308,a:3.8});e.look(desk.x,desk.y,1.5,1);yield 1.2
 for(let i=0;i<7;i++){e.toll(desk,1+i%5,34+i*5);e.flare(320+i*21,258+(i%2)*10,60,18,.7,[1,.75,.4],0);yield .24}
 yield .8
 yield e.say([a,'七页。齐了。'],[b,'……不对。你摸这里。'],[b,'第七页后面，纸是毛的。'],['me','撕掉了一页？'],[b,'不是撕的。是一笔一笔，凿掉的。'],[a,'凿得很轻。像是舍不得。'])
 e.look(undefined,.6);e.quiet=false
 e.goal('用阿芯的打火石照一照','凿痕在光底下，也许还看得见',desk.x,desk.y)
 yield e.press(desk,'擦亮打火石',{hint:false,as:'page'})
 e.goal();e.quiet=true;e.tone(.2,.22,.36);e.look(desk.x,desk.y,1.7,1);g.fx('burst',desk,{c:'#ffcf73',r:30,flash:.4});const fire=e.flare(desk.x,desk.y,900,40,1,[1,.62,.24]);yield 1.6
 e.title('别找他。','',2.6,true);yield 3
 e.title('他会听见。','',2.8,true);yield 3
 yield e.say(['me','……'],[a,'这不是书上的字。这是写给我们的。'],[b,'嘘。'],[b,'灯灭了。'])
 fire.until=e.time+.2;g.fx('nova',{x:385,y:360},{c:'#8f86c9',r:140,flash:.6,shake:.9});e.tone(.36,.38,.7);yield .6
}
function* master(e,a,b){
 const g=e.g,A=e.who(a),B=e.who(b),names=new Map([[A,heroes[a-1].name],[B,heroes[b-1].name]])
 A.act='follow';B.act='follow'
 const boss=e.boss('curator',400,380,{name:'无面馆长',hits:60,mercy:true,reach:56,pace:34,tough:9999,moves:[]})
 e.look(400,372,1.4,.6);yield 1
 yield e.say(['curator','守钟人，一共七位。'],['me','书上写的是八位。'],['curator','七位。'],['curator','这里从来没有第八个。'],['curator','再过一会儿，也没有你们。'])
 e.look(undefined,.6);e.quiet=false
 const lost=[];let warned=false
 /** Takes somebody out of everyone's memory. */
 const erase=(G,v)=>{
  const q=[A,B].filter(q=>!q.gone&&!q.dead)[Math.floor(e.rng()*2)]||[A,B].find(q=>!q.gone);if(!q)return
  G.strikeWind(v,2,'抹去名字',true,[disk(q,30,{follow:q.id,freeze:G.t+1.7})],()=>{
   if(q.gone||e.lines||e.ending)return
   const at={x:q.x,y:q.y},id='call'+e.alloc(),point={id,kind:'mechanism',lit:true,marked:true,touch:true,name:'喊他的名字',...at}
   G.fx('smoke',q,{c:'#8f86c9',r:34});G.fx('nova',q,{c:'#c8c0ff',r:50,flash:.4});e.away(q)
   if(!G.grid.open(at.x,at.y))Object.assign(point,{x:400,y:380})
   G.points.push(point);lost.push({q,id,point});e.title([A,B].every(q=>q.gone)?'这里一直只有一个人':'这里一直只有两个人','',2,true)
   if(!warned){warned=true;e.hint('use','刚才那里还有人。走过去，点“互动”','刚才那里还有人。走过去，按 F');e.goal('把名字喊回来','被喊到名字的人，抹不掉')}
  },1.6)
 }
 boss.moves=[spokes({n:5,harm:.13}),erase,rain({n:4,harm:.11}),halo({r:104,inner:36,harm:.14}),erase,spokes({n:7,r:11,harm:.13})]
 boss.shell=1e9;boss.attackAt=g.t+1.4;e.goal('无面馆长','名字，是他唯一怕的东西')
 e.tip=()=>lost.length?{use:lost[0].id}:null
 yield ()=>{
  const n=lost.findIndex(l=>l.id===e.touched)
  if(n>=0){
   const {q,point}=lost.splice(n,1)[0];e.touched=null;e.hint();g.points=g.points.filter(b=>b!==point);e.back(q,point);e.title(names.get(q)+'！','',1.7,true)
   e.bark(q.hero,q.hero===a?['我在。','……我刚才，去了哪儿？'][+(e.rng()<.5)]:['听见了！','谢谢你还记得。'][+(e.rng()<.5)],2)
   e.toll(q,6,90);g.fx('beam',q,{c:'#ffe2a0',to:{x:boss.x,y:boss.y}});topple(g,boss,4.2);boss.hp=Math.max(1,boss.hp-boss.mhp*.09)
  }
  boss.shell=boss.stagger>g.t?0:1e9
  return !!boss.spent
 }
 // The last name he reaches for is the player's own.
 e.tip=null;e.hint();e.goal();for(const l of lost){g.points=g.points.filter(b=>b!==l.point);e.back(l.q,l.point)}
 boss.moves=null;boss.dummy=true;boss.stagger=0;boss.spent=false;g.cancel(boss);e.quiet=true;const p=e.actor
 e.look(p.x,p.y,1.6,.8);e.tone(.2,.2,.34);yield 1
 const own=[...e.actor.name];yield e.say(['curator','那么，你呢？'],['curator','你叫什么？'])
 e.title(own.join(''),'',1.4,true);yield .9
 for(let n=own.length-1;n>=0;n--){e.title(own.map((c,i)=>i<n?c:'　').join('')||'　','',1.2,true);yield Math.min(.5,2.4/own.length)}
 yield .8;yield e.say(['me','……'],['me',alone[e.hero]])
 yield .5;e.bark(a,own.join('')+'！',1.6);e.toll(A,5,70);yield 1.1;e.bark(b,own.join('')+'——！',1.8);e.toll(B,6,90);yield 1
 e.title(own.join(''),'',2.6,true);e.tone(.6,.6,.86);g.fx('nova',p,{c:'#ffe2a0',r:190,flash:.6,shake:1});g.fx('beam',p,{c:'#ffe2a0',to:{x:boss.x,y:boss.y}});yield 1.4
 g.fx('break',boss,{c:'#c8c0ff',r:70,flash:.5,shake:.8});e.look((p.x+boss.x)/2,(p.y+boss.y)/2,1.4,1);yield 1.2
 yield e.say(['curator','……你们，把名字记得太牢了。'],['me','第八页，是谁让你凿的？'],['curator','有人求我。'],['curator','他说，忘了他，你们才睡得着。'],['me','（他没有脸。可是你觉得，他在哭。）'])
 g.fx('smoke',boss,{c:'#8f86c9',r:60});g.mobs=[];yield 1.4
}
function* last(e,a,b){
 const g=e.g,p=e.actor,at={x:385,y:290};e.look(undefined,.6);e.quiet=false
 e.goal('看看书的最后一页','',at.x,at.y);yield e.press(at,'翻到最后',{hint:false,as:'page'})
 e.goal();e.quiet=true;e.look(at.x,at.y,1.6,1);const f=e.flare(at.x,at.y,900,46,1,[1,.42,.16]);yield 1.4
 yield e.say(['me','最后一页没有字。只有一幅画。'],[b,'一轮黑掉的太阳。'],[a,'守钟人的书里，画太阳做什么？'],[b,'……你把书转过来。'],[b,'那不是太阳。它有尾巴。'],['me','是一条龙。蜷成一团。'],[a,'它抱着什么？'],['me','光。'])
 f.k=1.4;e.look(at.x,at.y,1.2,4);e.fade(.72,3);yield 1.6
 yield e.end('第三章 · 第八个名字','是龙吃掉了清晨，还是它抱着清晨？')
}
export const eighth={art:['bust7','bust10','bust9','bust8'],*play(e){
 const a=other(e,LARK,DAWN),b=other(e,MELODY,WINTER)
 yield* door(e,a,b);yield* cut(e,a,b);yield* master(e,a,b);yield* last(e,a,b)
}}
