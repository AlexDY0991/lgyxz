/** 第三章 · 第八个名字. A library where somebody would rather not be remembered:
 * first keep out of its sight, then read what was cut away, then fight someone
 * who takes the names of your friends. Calling a name is the strongest blow. */
import {DRAKE,LARK,WINTER,DAWN,MELODY,CAMELLIA,BLAZE,LUNA,port,other,reach} from './kit.js'
import {topple,spokes,rain,halo} from './moves.js'
import {disk} from '../encounters.js'
import {heroes,dst} from '../core.js'
import {live} from '../combat.js'
/** What goes when the name goes. */
const alone={
 [DRAKE]:'家里有双新鞋。……我是给谁买的？',[CAMELLIA]:'十七个名字，我都背得出。……还有一个，是谁？',[BLAZE]:'别擦！你擦了，他回来喊谁啊？',[LARK]:'下一个上台的是……报幕的，你倒是念啊。',[DAWN]:'明天早上我有事。有人等我。……等谁？',[MELODY]:'我盛了八碗。……这一碗，是谁的？',[WINTER]:'我不知道我叫什么。手在抖。这里不冷。',[LUNA]:'我写下来了的。第一页第一行。……第一页是空的。'
}
function* door(e,a,b){
 const g=e.stage(6,{x:447,y:534,a:3.1});e.tone(.36,.42,.72,true)
 e.friend(a,{x:424,y:544,a:3.1});e.friend(b,{x:472,y:544,a:3.1})
 e.look(400,400,1,0);e.fade(0,1.8);yield .8
 e.title('第三章 · 第八个名字','八位守钟人，只有七页',3);yield 1.2;e.look(447,520,1.4,2.4);yield 2
 yield e.say([MELODY,'进去啊，站着干吗？'],[LARK,'您先请。'],[MELODY,'欠人家什么了？'],[LARK,'一本书。'],[MELODY,'借多久了？'],[LARK,'这么说吧，那会儿我还没门槛高。'],[MELODY,'……待会儿我陪你一块儿道歉。'])
 e.look(undefined,.8);e.quiet=false;e.tint=[.72,.78,1.15]
 // The eyes: pools of light that walk up and down the shelves.
 const eyes=[{path:[[330,330],[470,330]],v:46},{path:[[250,370],[250,470]],v:40},{path:[[560,390],[700,390]],v:52},{path:[[400,250],[400,440]],v:44}].map((q,n)=>({...q,x:q.path[0][0],y:q.path[0][1],to:1,n,light:e.flare(q.path[0][0],q.path[0][1],900,42,1.15,[.72,.78,1.15],2)}))
 let safe=0,seen=0
 const watch=()=>{
  for(const q of eyes){
   if(e.time>safe&&!e.quiet){const [x,y]=q.path[q.to],d=dst(q,{x,y}),k=Math.min(1,q.v/30/Math.max(d,.01));q.x+=(x-q.x)*k;q.y+=(y-q.y)*k;if(d<4)q.to=1-q.to}
   q.light.x=q.x;q.light.y=q.y
   if(e.time>safe&&!e.quiet&&!e.lines&&dst(q,e.actor)<31){
    safe=e.time+4;seen++;const p=e.actor;g.fx('nova',p,{c:'#c8d0ff',r:60,flash:.5,shake:.6});e.bark('curator',['这里没有人。','您没有来过。'][seen%2],2.4)
    e.foe('scribe',q.x+34,q.y-18,{hits:3.4});if(seen>1)e.foe('scribe',q.x-34,q.y-18,{hits:3.4})
   }
  }
 }
 e.each=watch
 e.tip=()=>null
 const pages=[[{x:250,y:432},'第三页，雪钟','炉子坏了，老八来修。炉子修好了，棉袄烧了。'],[{x:640,y:392},'第五页，沙钟','老八寄茶来，路上进了沙子。喝完了，没告诉他。'],[{x:440,y:236},'第七页，潮钟','女儿满月。老八替我值夜，叫我回家。欠他一回。']]
 e.goal('找回三页值班记录','光是他的眼睛。别走进去。')
 e.bark('curator','闭馆了。请慢慢走，不要跑。',3.2)
 const left=pages.map(([at,name],n)=>{const b={id:'page'+n,kind:'mechanism',lit:true,marked:true,touch:true,name,...at};g.points.push(b);return b})
 // The hand of the test walks when the light is elsewhere.
 e.tip=()=>{const b=left.slice().sort((u,v)=>dst(u,e.actor)-dst(v,e.actor))[0];if(!b||g.mobs.some(live))return null;return eyes.some(q=>dst(q,e.actor)<58&&dst(q,b)<dst(e.actor,b))?{go:[e.actor.x,e.actor.y+30],stay:true}:{use:b.id}}
 while(left.length){
  yield ()=>left.some(b=>b.id===e.touched)
  const b=left.find(q=>q.id===e.touched);e.touched=null;left.splice(left.indexOf(b),1);g.points=g.points.filter(q=>q!==b);g.fx('rise',b,{c:'#cfd8ff',r:26,flash:.2})
  const [,name,line]=pages[+b.id.slice(4)];e.goal('找回三页值班记录',(3-left.length)+' / 3');e.title(name,line,4.6,true);yield .6;if(left.length===1)e.bark(LARK,'我这辈子头一回，盼着没人看我。',3.2)
 }
 e.tip=null;e.goal('把书页放回去','',385,300);yield ()=>!g.mobs.some(live);yield reach(e,385,300,44)
 e.each=null;for(const q of eyes)q.light.until=e.time+.8;e.goal();yield e.say([MELODY,'这个老八，人缘真好。'],[LARK,'是啊。那怎么没有一个人写他姓什么？']);return g
}
function* cut(e,a,b){
 const g=e.g,desk={x:385,y:284};e.quiet=true;e.goal();const A=e.who(a),B=e.who(b)
 Object.assign(A,{x:356,y:308,a:2.4});Object.assign(B,{x:414,y:308,a:3.8});e.look(desk.x,desk.y,1.5,1);yield 1.2
 for(let i=0;i<7;i++){e.toll(desk,1+i%5,34+i*5);e.flare(320+i*21,258+(i%2)*10,60,18,.7,[1,.75,.4],0);yield .24}
 yield .8
 yield e.say(b===WINTER?[WINTER,'这里是毛的。后面还有一页。']:[MELODY,'这儿是毛的。后头还有一页。'],[LARK,'刀刮的。一个字一个字刮。'],...(a===DAWN?[[DAWN,'刮成这样，得多恨他啊。'],[MELODY,'恨他，就一刀划掉了。']]:[]),b===WINTER?[WINTER,'刀在这里停了很久。比别的地方都久。']:[MELODY,'刮得真慢。你看，这个地方，刀停了好久。'],a===DAWN?['note','（你没说话。）']:['note','（柳行歌没说话。）'],[MELODY,'小柳？'],[LARK,'……谁带火了？'])
 e.look(undefined,.6);e.quiet=false
 e.goal('用阿芯的打火石照一照','纸上也许还留着印子',desk.x,desk.y)
 yield e.press(desk,'擦亮打火石',{hint:false,as:'page'})
 e.goal();e.quiet=true;e.tone(.2,.22,.36);e.look(desk.x,desk.y,1.7,1);g.fx('burst',desk,{c:'#ffcf73',r:30,flash:.4});const fire=e.flare(desk.x,desk.y,900,40,1,[1,.62,.24]);yield 1.6
 e.title('别找他。','',2.6,true);yield 3
 e.title('他会听见。','',2.8,true);yield 3
 yield e.say([MELODY,'小柳，你说句笑话。'],[LARK,'嘘。'])
 fire.until=e.time+.2;g.fx('nova',{x:385,y:360},{c:'#8f86c9',r:140,flash:.6,shake:.9});e.tone(.36,.38,.7);yield .8;yield e.say(['note','（灯灭了。）'])
}
function* master(e,a,b){
 const g=e.g,A=e.who(a),B=e.who(b),names=new Map([[A,heroes[a-1].name],[B,heroes[b-1].name]])
 A.act='follow';B.act='follow'
 const boss=e.boss('curator',400,380,{name:'无面馆长',hits:60,mercy:true,reach:56,pace:34,tough:9999,moves:[]})
 e.look(400,372,1.4,.6);yield 1
 yield e.say(['curator','晚上好。三位，请登记。'],['me','第八页在哪儿？'],['curator','本馆名册，共七页。'],[MELODY,'第七页上还写着老八呢，就这儿，第三行！'],['note','（第三行不见了。）'],['curator','谢谢您。我漏了一处。'],...(a===DAWN?[[DAWN,'谁都别说名字！'],['curator','不用麻烦了，黎小姐。'],['curator','还有您，柳先生。《八钟谣》，一册。逾期十九年。']]:[[LARK,'别登记。谁都别告诉他名字。'],['curator','不用麻烦了，柳先生。'],[LARK,'……我没说过我姓柳。'],['curator','借书证上有。《八钟谣》，一册。逾期十九年。']]))
 e.look(undefined,.6);e.quiet=false
 const lost=[];let warned=false,calls=0
 /** Takes somebody out of everyone's memory. */
 const erase=(G,v)=>{
  const q=[A,B].filter(q=>!q.gone&&!q.dead)[Math.floor(e.rng()*2)]||[A,B].find(q=>!q.gone);if(!q)return
  G.strikeWind(v,2,'抹去名字',true,[disk(q,30,{follow:q.id,freeze:G.t+1.7})],()=>{
   if(q.gone||e.lines||e.ending)return
   const at={x:q.x,y:q.y},id='call'+e.alloc(),point={id,kind:'mechanism',lit:true,marked:true,touch:true,name:'喊他的名字',...at}
   G.fx('smoke',q,{c:'#8f86c9',r:34});G.fx('nova',q,{c:'#c8c0ff',r:50,flash:.4});e.away(q)
   if(!G.grid.open(at.x,at.y))Object.assign(point,{x:400,y:380})
   G.points.push(point);lost.push({q,id,point});e.bark('curator',[A,B].every(q=>q.gone)?'一位。':'两位。',2)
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
   e.bark(q.hero,q.hero===a?a===DAWN?'在！……谁怕了？我没怕。':['在！……刚才谁把灯吹了？','在呢。那边真安静，没一个听歌的。'][calls++%2]:b===WINTER?'我在。你的手比我凉。':['在呢在呢！你手怎么这么凉？','别哭，我就走开了一下。'][calls++%2],2.6)
   e.toll(q,6,90);g.fx('beam',q,{c:'#ffe2a0',to:{x:boss.x,y:boss.y}});topple(g,boss,4.2);boss.hp=Math.max(1,boss.hp-boss.mhp*.09)
  }
  boss.shell=boss.stagger>g.t?0:1e9
  return !!boss.spent
 }
 // The last name he reaches for is the player's own.
 e.tip=null;e.hint();e.goal();for(const l of lost){g.points=g.points.filter(b=>b!==l.point);e.back(l.q,l.point)}
 boss.moves=null;boss.dummy=true;boss.stagger=0;boss.spent=false;g.cancel(boss);e.quiet=true;const p=e.actor
 e.look(p.x,p.y,1.6,.8);e.tone(.2,.2,.34);yield 1
 const own=[...e.actor.name];yield e.say(['curator','最后一位。贵姓？'])
 e.title(own.join(''),'',1.4,true);yield .9
 for(let n=own.length-1;n>=0;n--){e.title(own.map((c,i)=>i<n?c:'　').join('')||'　','',1.2,true);yield Math.min(.5,2.4/own.length)}
 yield .8;yield e.say(['me',alone[e.hero]||'……'])
 yield .5;e.bark(a,a===DAWN?e.actor.name+'！你再不出来，我走了啊！':e.actor.name+'！下一句该你了！',2.6);e.toll(A,5,70);yield 2.2;e.bark(b,b===WINTER?e.actor.name+'。我在这里。我不会走。':e.actor.name+'！吃饭了！',2.6);e.toll(B,6,90);yield 1.6
 e.title(own.join(''),'',2.6,true);e.tone(.6,.6,.86);g.fx('nova',p,{c:'#ffe2a0',r:190,flash:.6,shake:1});g.fx('beam',p,{c:'#ffe2a0',to:{x:boss.x,y:boss.y}});yield 1.4
 g.fx('break',boss,{c:'#c8c0ff',r:70,flash:.5,shake:.8});e.look((p.x+boss.x)/2,(p.y+boss.y)/2,1.4,1);yield 1.2
 yield e.say(['me','第八页，谁让你刮的？'],['curator','他本人来办的。手续齐全。'],b===WINTER?[WINTER,'没有人会替自己来办这个。']:[MELODY,'哪有人自己来办这个的！'],['curator','他填了一上午的表。“事由”那一栏，改了三回。'],[LARK,'最后写的什么？'],['curator','“省得他们睡不着。”'],['note','（没有人说话。）'],[MELODY,'那你的脸呢？'],['curator','我先拿自己练了练手。他那一页，我怕刮坏了。'],['note','（他越来越淡。）'],['curator','书蕴说话，还压着嗓子吗？'],['me','嗯。'],['curator','请转告她，闭馆了，可以大声一点。'])
 g.fx('smoke',boss,{c:'#8f86c9',r:60});g.mobs=[];yield 1.4
}
function* last(e,a,b){
 const at={x:385,y:290},lark=e.hero===LARK,mel=e.hero===MELODY;e.quiet=true
 yield e.say(lark?['note','（你从怀里掏出一本旧歌谱，放回架子上。）']:['note','（柳行歌从怀里掏出一本旧歌谱，放回架子上。）'],[MELODY,'不看了？'],[LARK,'会背了。七段。'],[MELODY,'不是八口钟吗？'],[LARK,'我师父每回唱完第七段，都要停一停。我小时候还当他忘词了。'],[MELODY,'他停下来干吗？'],[LARK,'等着看有没有人会往下接。没人接，他就鞠个躬，收摊。'],
  lark?['note','（苏音把歌谱抽出来，塞回你怀里。）']:mel?['note','（你把歌谱抽出来，塞回他怀里。）']:['note','（苏音把歌谱抽出来，塞回他怀里。）'],[MELODY,'再借一回。'],[LARK,'逾期十九年，谁还肯借我？'],[MELODY,'我去跟书蕴说。'])
 e.look(undefined,.6);e.quiet=false
 e.goal('看看名册的最后一页','',at.x,at.y);yield e.press(at,'翻到最后',{hint:false,as:'page'})
 e.goal();e.quiet=true;e.look(at.x,at.y,1.6,1);const f=e.flare(at.x,at.y,900,46,1,[1,.42,.16]);yield 1.4
 yield e.say(['note','（最后一页没有字，只有一幅画。）'],[LARK,'一个黑太阳。'],b===WINTER?[WINTER,'太阳没有尾巴。']:[MELODY,'太阳哪有尾巴？你拿倒了。'],['note','（你把书转过来。是一条龙，蜷成一团，怀里有光。）'],[LARK,'好嘛，早上是让它给叼走了。'],[MELODY,'叼来的东西，哪有这么抱着的？'])
 f.k=1.4;e.look(at.x,at.y,1.2,4);e.fade(.72,3);yield 1.6
 yield e.end('第三章 · 第八个名字','龙是吃掉了清晨，还是抱着它？')
}
export const eighth={art:['bust7','bust10','bust9','bust8'],*play(e){
 const a=other(e,LARK,DAWN),b=other(e,MELODY,WINTER)
 yield* door(e,a,b);yield* cut(e,a,b);yield* master(e,a,b);yield* last(e,a,b)
}}
