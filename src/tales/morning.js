/** 第四章 · 藏起来的清晨. All eight together for the first time. The great dragon
 * is beaten the way every dragon is; and then the last thing to do is nothing. */
import {DRAKE,LARK,WINTER,DAWN,MELODY,CAMELLIA,BLAZE,LUNA,reach,port} from './kit.js'
import {topple,breath,slam,spokes,rain,halo} from './moves.js'
import {heroes,dst} from '../core.js'
import {live} from '../combat.js'
const ALL=[DRAKE,CAMELLIA,BLAZE,DAWN,MELODY,WINTER,LARK,LUNA]
/** The hand on the dragon: every one of the eight would say something else. */
const touch={
 [DRAKE]:[DRAKE,'我不拿。……你胳膊酸不酸？'],[CAMELLIA]:[CAMELLIA,'您这一班站得太久了。我来换您。'],[BLAZE]:[BLAZE,'刀扔那边了，你看，没骗你。……你也在等人啊？'],
 [LARK]:['note','（你张了张嘴，没有笑话。你轻轻哼了一段，哼到第七段，停了一停。）'],
 [DAWN]:[DAWN,'谁稀罕你的东西。……就看一眼，行不行？'],[MELODY]:[MELODY,'几天没吃东西了？……松一只手，就一只。'],[WINTER]:[WINTER,'这里疼。我不冻它了。会疼一会儿，我在。'],[LUNA]:[LUNA,'我的铃给你看，你的给我看。看完就还。']
}
function* steps(e){
 const g=e.stage(7,{x:300,y:522,a:2.6});e.tone(.46,.38,.52,true)
 const seat=[[262,534],[334,536],[278,498],[326,500],[250,512],[346,520],[300,548],[290,512]]
 ALL.filter(h=>h!==e.hero).forEach((h,i)=>e.friend(h,{x:seat[i][0],y:seat[i][1],a:2.8}))
 e.look(410,300,1,0);e.fade(0,2);yield .8
 e.title('第四章 · 藏起来的清晨','台阶下面，苏音支起了一口锅',3.2);yield 1.4;e.look(300,516,1.35,3);yield 2.4
 // One of them was not asked along.
 const kid=e.hero===LUNA?null:e.who(LUNA);if(kid)Object.assign(kid,g.grid.nearest(236,470))
 yield e.say([MELODY,'一人一碗，吃完再上去。'],[WINTER,'请各位报一下旧伤。'],[DRAKE,'没有。'],[WINTER,'左膝。'],[DRAKE,'……左膝。'],[LARK,'心伤算不算？'],[WINTER,'哪一侧？'],[BLAZE,'哈哈哈哈！哎，这碗多出来的，归我了啊！'],[MELODY,'放下。我盛惯了的，八碗，不会多。'],[WINTER,'我们是七个人。'],kid?['note','（大家看着那碗粥。大石头后面，有个小影子动了一下。）']:['note','（大家看着那碗粥。你躲在大石头后面，闻到香味了。）'],[LUNA,'……那碗里有红薯吗？'],[DAWN,'把我的给她。'],[MELODY,'你不是说不爱吃，叫我别放？'],[DAWN,'……那你放了没有？'],[MELODY,'放了。'])
 if(kid){Object.assign(kid,{act:'hold',post:g.grid.nearest(282,526)});yield 1.5}
 yield e.say(e.hero===DRAKE?['note','（你走过去。小月把本子抱紧了。你蹲下来，给她系鞋带。）']:kid?['note','（龙骁走过去。小月把本子抱紧了。他蹲下来，给她系鞋带。）']:['note','（龙骁走过来。你把本子抱紧了。他蹲下来，给你系鞋带。）'],[DRAKE,'新鞋，要系两道。'],[LUNA,'你不骂我？'],[DRAKE,'回去骂。'],[CAMELLIA,'龙大哥，城门现在是谁在守？'],[DRAKE,'阿芯。'],[CAMELLIA,'他够得着门闩？'],[DRAKE,'他钉了个梯子。'])
 for(const q of e.crew)q.act='follow'
 e.look(undefined,.8);e.quiet=false
 e.goal('一起冲上去','八个人，一条路',340,440);yield reach(e,340,440,60)
 const mob=list=>{for(const [k,x,y,more] of list)e.foe(k,x,y,{hits:3.4,...more})}
 mob([['drake',330,370],['drake',362,380],['drake',392,360],['spark',310,350],['spark',410,380],['acolyte',360,340]])
 yield ()=>e.clear();e.bark(BLAZE,'八个打一个，它不亏！',2.4);yield .5
 mob([['hound',300,300],['hound',330,290],['hound',420,300],['hound',450,320],['drake',360,290],['drake',390,290],['spark',480,350],['spark',290,330],['acolyte',430,280],['acolyte',310,280]])
 yield ()=>e.clear();e.bark(LARK,'跟着拍子打！一，二，三……裴燃，你抢拍了！',3.6);yield .5
 mob([['devour',400,300,{hits:11,name:'守阶的吞火者',scale:1.15}],['devour',470,330,{hits:11}],['hound',330,300],['hound',360,280],['spark',520,330],['spark',310,320],['acolyte',450,270],['drake',380,320],['drake',430,340]])
 yield ()=>e.clear();yield .8
}
function* altars(e){
 const g=e.g,suns=[{x:287,y:271},{x:573,y:335},{x:464,y:373}],pairs=[[DRAKE,CAMELLIA],[WINTER,MELODY],[BLAZE,LUNA]]
 e.goal();e.quiet=true;e.look(430,300,1.05,1);yield 1.2
 yield e.say([DAWN,'三座都得亮。亮了还得有人看着。'])
 e.look(undefined,.8);e.quiet=false
 for(const [n,sun] of suns.entries()){
  const b={id:'sun'+n,kind:'mechanism',lit:false,marked:true,name:'日坛',...sun};g.points.push(b)
  e.goal('点亮日坛',(n+1)+' / 3 · 站在里面，别离开',sun.x,sun.y);yield reach(e,sun.x,sun.y,34)
  const hot=e.flare(sun.x,sun.y,900,26,.4,[1,.6,.22],0);let warm=0;const from=e.time;let next=e.time+.6,k=0;e.tip=()=>({go:[sun.x,sun.y+6]})
  yield ()=>{
   const near=e.near(sun.x,sun.y,46);warm=Math.max(0,Math.min(1,warm+(near?1/(30*9):-1/(30*14))))
   e.meter('日坛',warm,'#ffb35a');hot.r=26+34*warm;hot.k=.4+.6*warm
   if(e.time>next&&k<7&&warm<.9){next=e.time+1.15;const a=k++*2.4+n,q={x:sun.x+Math.sin(a)*74,y:sun.y+Math.cos(a)*50};if(g.grid.open(q.x,q.y))e.foe(['hound','drake','spark'][k%3],q.x,q.y,{hits:2.6})}
   return warm>=1
  }
  e.tip=null;e.meters.clear();b.lit=true;b.marked=false;hot.r=70;hot.k=.95;g.fx('nova',sun,{c:'#ffc76a',r:130,flash:.5,shake:.5,toll:3+n*2})
  yield ()=>e.clear()
  if(n<2){
   // The player decides who stays behind here.
   const here=pairs.flat().filter(h=>e.who(h)&&h!==e.hero&&e.who(h).act==='follow').slice(0,2)
   e.goal('谁留下来守这里？','走到那个人身边，点“互动”')
   for(const [i,h] of here.entries()){const q=e.who(h);Object.assign(q,{act:'',route:null,input:{}});q.stay={x:sun.x+(i?34:-34),y:sun.y+22};if(g.grid.open(q.stay.x,q.stay.y))Object.assign(q,q.stay)}
   yield .3;yield e.choose(here.map(h=>[{x:e.who(h).x,y:e.who(h).y},heroes[h-1].name]))
   const q=e.who(here[e.picked]);Object.assign(q,{act:'hold',post:{x:q.x,y:q.y}});e.who(here[1-e.picked]).act='follow'
   e.bark(q.hero,{[DRAKE]:'行。你们走你们的。小月，鞋带。',[CAMELLIA]:'我留下。请您回来也从这边走，我好点数。',[MELODY]:'去吧。锅我给你们热着。',[WINTER]:'可以。火要是灭了，我会说灭了。',[BLAZE]:'让我等着？……多久？给个数。……行，那我数着啊。',[LUNA]:'那你们回来得讲给我听。从头讲，不许跳。'}[q.hero],4);yield .6
  }
 }
}
function* dragon(e){
 const g=e.g,at={x:430,y:292};e.goal();e.quiet=true;e.look(at.x,at.y,1.15,1.2);e.tone(.34,.28,.44);yield 1.4
 g.fx('nova',at,{c:'#ff7a3a',r:200,flash:.6,shake:1.2})
 const wyrm=e.boss('wyrm',at.x,at.y,{name:'蚀日古龙',hits:150,mercy:true,reach:70,pace:26,tough:9999,moves:[]});g.fx('smoke',wyrm,{c:'#3a2a30',r:80});yield 1.6
 e.title('蚀日古龙','',2.6,true);yield 2.2;e.look(undefined,.8);e.quiet=false
 wyrm.moves=[breath({harm:.14}),slam({r:42,harm:.13}),spokes({n:6,harm:.12}),rain({n:6,harm:.11,name:'落火'})];wyrm.attackAt=g.t+1
 e.goal('蚀日古龙','大家都在。放手去打')
 const core=e.flare(wyrm.x,wyrm.y,1e5,38,.95,[1.1,.8,.42],0),glow=()=>{const a=wyrm.a||0;core.x=wyrm.x-Math.sin(a)*6;core.y=wyrm.y-Math.cos(a)*4;core.r=38+4*Math.sin(e.time*3)}
 yield ()=>{glow();return wyrm.hp<wyrm.mhp*.62}
 g.fx('nova',wyrm,{c:'#ffb35a',r:160,flash:.5,shake:1});e.bark(LUNA,'它肚子里有光！',2.6)
 wyrm.moves=[halo({r:130,inner:46,harm:.13}),breath({harm:.14}),rain({n:8,harm:.11,name:'落火'}),slam({r:44,harm:.13}),spokes({n:8,r:11,harm:.12})]
 for(const [k,x,y] of [['hound',330,300],['hound',520,340],['spark',350,340],['drake',480,370]])e.foe(k,x,y,{hits:2.6})
 yield ()=>{glow();return wyrm.hp<wyrm.mhp*.32}
 e.bark(WINTER,'它一直背对着我们。',2.6)
 wyrm.pace=0;wyrm.shell=1e9;wyrm.moves=[halo({r:120,inner:48,time:2,harm:.08}),halo({r:150,inner:60,time:2,harm:.08})]
 const since=e.time;let said=false
 yield ()=>{glow();if(!said&&e.time-since>2.6){said=true;e.bark(BLAZE,'它看不起谁呢！',2.4)}return wyrm.spent||wyrm.hp<wyrm.mhp*.12}
 // Enough.
 e.goal();e.quiet=true;g.cancel(wyrm);g.mobs=g.mobs.filter(v=>v===wyrm);wyrm.dummy=true;wyrm.moves=null;wyrm.speed=0;e.look(wyrm.x,wyrm.y,1.3,1)
 for(const q of e.crew)Object.assign(q,{act:'',route:null,lock:0,input:{}})
 yield .6
 yield e.say([MELODY,'停！都停手！'],[BLAZE,'就差一刀！'],[MELODY,'你看它的爪子。'],e.hero===BLAZE?['note','（你看了。你把刀放低了。）']:['note','（裴燃看了。他把刀放低了。）'],[CAMELLIA,'伤都在背上。它一步都没有退过。'],[DRAKE,'把家伙放下。'],[BLAZE,'它要是咬人呢？'],[DRAKE,'先咬我。'])
 e.look(undefined,.8);e.quiet=false
 let trust=0,scold=0;const p=e.actor,near=()=>dst(p,wyrm)
 if(near()<96){const a=Math.atan2(p.x-wyrm.x,(p.y-wyrm.y)/.676);e.quiet=true;g.impel(p,{x:Math.max(300,Math.min(540,wyrm.x+Math.sin(a)*110)),y:Math.max(270,Math.min(385,wyrm.y+Math.abs(Math.cos(a))*110*.676))},60,.5,.2);g.fx('nova',wyrm,{c:'#ff9a5a',r:110,flash:.3,shake:.6});yield .9;e.quiet=false}
 e.goal('慢慢走过去','什么都别按。只是走过去',wyrm.x,wyrm.y+20);e.hint('stick','只推摇杆，不要出手','只用 W A S D，不要出手')
 // A skill still cooling from the fight is no blow struck now.
 e.gentle=true;for(const id of p.book)p.cool[id]=0;e.used={}
 const spot={x:wyrm.x,y:Math.min(390,wyrm.y+34)}
 e.tip=()=>({go:[spot.x,spot.y],stay:true})
 yield ()=>{
  glow();const d=near(),hit=e.struck(0)||e.struck(1)||e.struck(2)||e.struck(3)||e.struck('hold')
  if(hit&&e.time-scold>2.5){scold=e.time;trust=Math.max(0,trust-.3);g.fx('nova',wyrm,{c:'#ff7a3a',r:90,flash:.4,shake:.7});e.bark('note','（它把身子蜷得更紧了）',2.2)}
  trust=Math.max(0,Math.min(1,trust+(d<58&&!hit?1/(30*4.5):d<110?1/(30*16):-1/(30*20))));e.meter('它的戒心',1-trust,'#ff9a5a')
  if(trust>.4&&e.hintNow)e.hint()
  return trust>=1&&d<64
 }
 e.gentle=false;e.tip=null;e.meters.clear();e.hint();e.goal('把手放上去','',spot.x,spot.y)
 yield e.press({x:e.actor.x,y:e.actor.y},'把手放上去',{hint:false})
 e.goal();e.quiet=true;e.look(wyrm.x,wyrm.y+8,1.6,1.2);yield 1.2
 yield e.say(touch[e.hero]||['note','（你把空着的手，轻轻放了上去。）'],['note','（它松开了爪子。）'])
 // Morning.
 let k=0;e.each=()=>{k=Math.min(1,k+1/(30*5));core.x=wyrm.x;core.y=wyrm.y;core.r=40+190*k;core.k=1.1+.5*k;core.c=[1.1,.82,.5]}
 e.tone(1.12,1.02,.9);e.look(400,300,.86,5);g.fx('nova',wyrm,{c:'#ffe9b0',r:120,flash:.5});yield 1.2
 for(let n=0;n<4;n++){e.toll(wyrm,1+n*2,150+60*n);yield .9}
 e.title('天亮了','',4,false);yield 3.6
 e.look(e.actor.x,e.actor.y,1.3,1.6);yield 1.4
 yield e.say(['note','（很久没有人说话。）'],[DAWN,'裴燃怎么不出声了？'],[WINTER,'他在哭。'],[BLAZE,'晃的！'],[LUNA,'爹，你头发怎么白了？'],[DRAKE,'没有。'],[LUNA,'有。一，二，三，四……'],[DRAKE,'……回家数。'])
 e.look(wyrm.x,wyrm.y+6,1.5,1.2);yield 1
 yield e.say(['note','（古龙的眼睛快要闭上了。）'],['dragon','轻点……它刚醒。'],['me','你把它藏起来，是怕谁？'],['dragon','他没有抢。他就坐在那儿，求了我一夜。'],['dragon','想拿它，换一个昨天。'],['dragon','他说，明天再来求我。我心软……再求一回，我就给了。'],['dragon','所以……我就没让明天来。'],['note','（它睡着了。）'])
 e.each=null
}
/** Breakfast at the gate. Two people keep one lie between them, and it is kind. */
function* feast(e){
 e.fade(1,1);yield 1.2;port(e,{x:414,y:494,a:3.4},0,[1.12,1.02,.9]);e.tint=[1,.72,.4]
 const aunt=e.extra('npcaunt',{x:398,y:448,name:'周嫂',c:'#8fb0e0'}),nine=e.extra('npc8',{x:310,y:424,name:'陈九',c:'#a9c99a'}),at={[DRAKE]:[462,470],[WINTER]:[330,470],[BLAZE]:[306,460],[DAWN]:[432,508],[MELODY]:[366,424]}
 for(const h of [DRAKE,WINTER,BLAZE,DAWN,MELODY])if(h!==e.hero)e.friend(h,{x:at[h][0],y:at[h][1],a:3.4},'');else Object.assign(e.actor,{x:at[h][0],y:at[h][1]})
 for(const [a,x,y] of [['npc7',262,404],['npc4',288,434],['npc5',236,430]])e.extra(a,{x,y})
 e.flare(414,446,9999,46,.8,[1,.6,.26],0);e.look(380,446,1.3,0);e.fade(0,1.4);yield .8
 e.title('城门，早晨','周嫂把炉子搬到了街上',3,true);yield 3;const drake=e.hero===DRAKE,dawn=e.hero===DAWN
 e.bark('aunt','下夜班的，都过来吃！',2.4);yield 2.2;e.go(aunt,[[340,428]],60);e.look(330,430,1.5,1);yield 1.2
 yield e.say(['note','（陈九端着空碗，坐得最远。周嫂走过去，给他夹了一张。）'],['aunt','腰好了，就多吃点。'],['watch','嫂子，那天晚上，其实我……'],['aunt','趁热。'])
 e.go(aunt,[[398,448]],64);e.look(416,456,1.5,1);if(!drake)Object.assign(e.who(DRAKE),{act:'hold',post:{x:430,y:462}});yield 1.2
 yield e.say(drake?['note','（你走过去，站在炉子边上。）']:['note','（龙骁走过来，站在炉子边上。）'],['aunt','龙队长。北边那件棉袄，他穿着合身吧？'],[DRAKE,'……合身。'],['aunt','那就好。坐。'])
 e.look(318,462,1.6,1);yield 1;yield e.say([WINTER,'他们说的是假话。'],[BLAZE,'嗯。'],[WINTER,'他们两个都知道。'],[BLAZE,'嗯。吃饼。'])
 e.look(416,474,1.5,1);yield 1
 yield e.say(dawn?['note','（周嫂拿纸包了两张葱多的，递给你。）']:['note','（周嫂拿纸包了两张葱多的，递给黎晓。）'],['aunt','这是你的。老周欠的。'],[DAWN,'谁要他还了。'],
  dawn?['note','（你接过去，吃了一张。另一张包好，揣进怀里。）']:['note','（她接过去，吃了一张。另一张包好，揣进怀里。）'],['aunt','不好吃？'],[DAWN,'……烫。'])
}
function* arrow(e){
 const g=e.g,self=e.hero===DAWN,bow=e.who(DAWN),p=e.actor,mate=self?BLAZE:'me';e.fade(1,.7);yield .8
 if(self)Object.assign(p,{x:462,y:488});else{Object.assign(bow,{x:462,y:488,act:'',post:{x:462,y:488}});Object.assign(p,{x:436,y:484})}
 bow.a=1.2;if(self)Object.assign(e.who(BLAZE),{x:436,y:484,act:'',post:{x:436,y:484}});e.look(bow.x,bow.y,1.4,0);e.fade(0,.8);yield .9
 yield e.say([DAWN,'天亮了，这回总该快了。你帮我数。'])
 const shoot=()=>{g.fx('bolt',bow,{to:{x:bow.x+150,y:bow.y-110},c:'#ffe2a0'});e.look(bow.x+60,bow.y-50,1.05,1.6)};shoot()
 for(const n of ['一','二','三','四','五','六']){e.title(n,'',1.1,true);yield 1}
 yield .4;yield e.say([mate,'六。'],[DAWN,'你数快了。'],[mate,'没有。以前是几？'],[DAWN,'三。']);shoot();yield 1.6
 yield e.say(self?['note','（你又射了一箭。这回数到七。）']:['note','（她又射了一箭。这回数到七。）'],[DAWN,'风大。'],[mate,'没风。'],[DAWN,'……嗯。没风。'])
 e.look(440,470,.9,4);e.fade(.72,3);yield 1.6
 yield e.end('第四章 · 藏起来的清晨','清晨回来了。它在躲谁？')
}
export const morning={art:['npc8','npcaunt','bust1','bust7','bust8','bust9','bust10','bust11','bust12','bust13'],*play(e){yield* steps(e);yield* altars(e);yield* dragon(e);yield* feast(e);yield* arrow(e)}}
