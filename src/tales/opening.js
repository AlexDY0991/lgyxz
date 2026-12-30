/** 第一章 · 多出来的一下. The first five minutes: hold the gate, follow the slow
 * arrow, guard the girl who rings, bring her home. It teaches walking, striking,
 * a skill, the dodge and the choice of a 钟印, one at a time and in the story.
 *
 * Whoever the player picked speaks their own lines. 龙骁, 黎晓 and 龙小月 are in
 * the story themselves, so for them somebody else fills the empty place. */
const DRAKE=1,LARK=7,WINTER=8,DAWN=9,MELODY=10,CAMELLIA=11,BLAZE=12,LUNA=13
/** What each of them says when they are sent out. */
const answer={
 [LARK]:[['me','行。令爱多高？我好知道往哪儿低头。']],
 [WINTER]:[['me','她今天穿的什么？'],[DRAKE,'……我不知道。']],
 [DAWN]:[['me','我刚下来，腿还没坐热呢。……哪边？']],
 [MELODY]:[['me','晚饭吃了没有？……我问她，没问你。']],
 [CAMELLIA]:[['me','人我带回来。您别离开这扇门。']],
 [BLAZE]:[['me','礼拜堂！包在我身上！……礼拜堂在哪边？']]
}
const lamps=[[352,398],[372,430],[474,432],[378,462],[492,456],[398,484],[508,478],[420,508],[530,504],[446,534],[556,532],[470,560]]
const crowd=['npc3','npc4','npc7','npc5','npc9','npc6','npc8']

function port(e,lit){
 for(const [x,y] of lamps)e.lamp(x,y)
 for(const b of e.lamps.slice(0,lit))b.lit=true
 e.tone(.47,.55,.86,true)
}
/** Somebody runs in over the bridge, and a lamp is lit for them. */
function comes(e,n,from=[520,562],lamp=true){
 const b=e.extra(crowd[n%crowd.length],{x:from[0]+n%3*13-13,y:from[1]})
 const home=[[262,404],[236,430],[288,434],[222,398],[306,418],[256,446],[210,418]][n%7]
 e.go(b,[[470,500],[424,454],[372,418],home],74+n%3*5,()=>{if(lamp)e.light(1)})
 return b
}

/** Before the chapter: 石翁 tells how east and west came to live on one street.
 * The eye goes where his story goes. `leap` skips him and nothing else. */
const told=[
 ['坐，坐，不急。你问这港里的人，怎么长得都不一样？',222,400,1.4,.1],
 ['都是坐船来的嘛。东边来的卖茶，西边来的修钟。碰上大风，全挤到咱们这湾里躲着。',722,426,1.06,3.4],
 ['说好了，风一停就走。',668,404,1.16,5],
 ['风停了，卖茶的欠着修钟的酒钱，修钟的看上了卖茶的闺女。得，谁也没走。',330,372,1.12,3.2],
 ['那修钟的，就是我爷爷。',222,400,1.4,2.4],
 ['哎，说到哪儿了？……对，钟。'],
 ['钟楼上那口大钟，比他们来得都早。敲十二下，一天就过完了。我听了七十年，没错过。',352,118,1.12,3],
 ['大前天夜里，我躺在床上数。十一，十二……十三。',360,96,1.3,4],
 ['我当是自己老糊涂了。披上衣裳出去一看，街上站满了人，都在数。',300,384,1.16,3],
 ['第二天，天没亮。到今天，也没亮。',330,372,1,6]
]
const TWELVE=7
function* sage(e){
 e.stage(8,{x:520,y:562,a:3.8})
 port(e,2)
 e.extra('npc2',{x:262,y:408,tall:1.06,name:'石翁',c:'#8fd0d8'})
 ;[['npc7',292,424],['npc4',312,408],['npc5',338,430],['npc3',300,372],['npc6',372,404]].forEach(([a,x,y])=>e.extra(a,{x,y}))
 let seen=-1,at=0,rung=0,gone=false
 e.leap=()=>{gone=true;e.lines=null}
 e.each=()=>{
  if(!e.lines)return
  const i=e.line,[,x,y,zoom,len]=told[i]
  if(i!==seen){seen=i;at=e.time;if(x)e.look(x,y,zoom,len);
   if(i===told.length-1)e.tone(.3,.36,.66)
   if(i===TWELVE+1)for(const [a,x,y] of [['npc8',418,372],['npc9',236,366],['npc1',392,430],['npc8',206,428]])e.extra(a,{x,y})}
  // Three strokes over the tower, and the last one comes late.
  if(i===TWELVE&&rung<3&&e.time-at>[.5,1.5,3.3][rung])e.toll({x:396,y:118},rung<2?5:13,rung++<2?70:150)
 }
 e.look(222,400,1.4,0);e.fade(0,1.4)
 const from=e.time;yield ()=>gone||e.time-from>1.5
 if(!gone)yield e.say(...told.map(([text])=>['sage',text]))
 e.leap=()=>{};e.fade(1,gone?.3:1.3);yield gone?.35:1.5
}

function* gate(e){
 const drake=e.hero===DRAKE,luna=e.hero===LUNA,keeper=drake?CAMELLIA:DRAKE
 e.stage(8,{x:306,y:404,a:1.2})
 port(e,3)
 const guard=e.cast(keeper,{x:440,y:476},{guard:true})
 e.cast('wick',{x:398,y:440})
 e.look(506,540,1.3,0);e.fade(0,1.6)
 comes(e,0);comes(e,1)
 yield .7
 // From here on the button skips the whole chapter.
 e.leap=null
 e.title('第一章 · 多出来的一下','钟停在第十三下。天，三天没亮了。')
 e.look(438,470,1.24,3.4)
 yield 2.1
 comes(e,2)
 yield 2.4
 e.look(undefined,1.3)
 yield 1.2
 // Walk.
 e.quiet=false
 e.goal('去桥头帮忙','守门的人只有一个',430,462)
 e.hint('stick','推动摇杆，跑到桥头','按 W A S D，跑到桥头')
 yield ()=>e.near(430,462,62)
 yield luna||drake?e.say([DRAKE,'别跑。一跑就有人摔。']):e.say([DRAKE,'别跑。一跑就有人摔。'],[DRAKE,'你，会使家伙？'],['me','会一点。'],[DRAKE,'会一点的站右边。'],['wick','昨天站右边的那个，也说会一点。'],[DRAKE,'阿芯。'],['wick','他没事！他就是回家了。跑着回的。'])
 comes(e,3);comes(e,4)
 // Strike.
 e.bark(DRAKE,'打腿。它没脖子。',2)
 e.goal('守住桥头','别让它们过桥')
 for(const [x,y] of [[498,522],[520,538],[482,536]])e.foe('moss',x,y,{hits:3})
 e.hint(7,'按住不放，连续攻击','对准它们，按住鼠标左键')
 yield ()=>e.clear()
 e.hint();comes(e,5);comes(e,6)
 yield .9
 // A skill.
 e.used[0]=false
 for(const [x,y] of [[500,520],[524,536],[486,540],[508,552]])e.foe('hound',x,y,{hits:3.4})
 e.hint(0,'点这里放招','按 Q 放招');e.bark('wick','八盏了！婆婆您慢慢走，门不关！',3.4)
 yield ()=>e.used[0]||e.clear()
 e.hint()
 yield ()=>e.clear()
 comes(e,7);yield .7
 // The dodge: the world holds its breath the first time.
 const crab=e.foe('iron',512,534,{hits:15,name:'撞门的铁背蟹'})
 e.goal('拦住铁背蟹','它想撞开城门')
 if(!drake)e.bark(DRAKE,'大的那只归我。……行，归你。',3.4)
 crab.attackAt=e.g.t+.5
 yield ()=>e.danger()||e.clear()
 if(!e.clear()){
  e.slow=.16;e.hint(4,'红色是它要打的地方，点这里翻滚','红色是它要打的地方，按空格翻滚')
  const from=e.time
  yield ()=>!e.danger()||e.clear()||e.time-from>1.1
  e.slow=1;e.hint()
 }
 yield ()=>e.clear()
 e.light(Math.max(0,11-e.lit));e.goal()
 yield 1.3
 e.quiet=true
 guard.guard=false;e.look(412,446,1.42,1)
 yield 1
 // Somebody is still out there on the bridge.
 const late=function*(){e.look(500,526,1.35,.8);yield .5;e.bark('runner','别关门！我娘还在后头！',2.8);yield 2.6;e.look(412,446,1.42,.9);yield .8}
 if(luna){
  yield e.say(['wick','十一盏。差你，小月。'],[LUNA,'我在这儿呀。'],['wick','你的灯点不着。我点了三回。'],[LUNA,'那是它弄错了。礼拜堂有人学我摇铃，我去问问是不是它干的。'],[DRAKE,'明天我带你去。'],[LUNA,'明天是什么时候？']);yield* late()
  yield e.say(['note','（龙骁回头去拉人。等他再转过来，你已经在桥上了。）']);e.bark('wick','你的鞋！那是去年的！',2.6);yield 2
 }else{
  yield e.say(['wick','十一盏了，龙叔。'],[DRAKE,'嗯。去歇会儿。'],['wick','灯有十二盏。'],[DRAKE,'我知道有几盏灯。'],['wick','我去您家送油，小月没在。'],[DRAKE,'睡了。鞋在门口摆着。'],['wick','那是去年的鞋。'],['note','（龙骁没说话。）'],[DRAKE,'往哪边去了？'],['wick','礼拜堂。她说有人学她摇铃，她要去跟人家讲讲道理。']);yield* late()
  yield drake?e.say([CAMELLIA,'门交给我。'],[DRAKE,'城外还有人。'],[CAMELLIA,'我听见了。您家里那一位，也在外头。'],[DRAKE,'门闩左边重，往上抬一点，再推。'],[CAMELLIA,'您说过三遍了。']):e.say(['note','（他往桥上走了两步，站住，又走了回来。）'],[DRAKE,'不关。'],[DRAKE,'你替我走一趟。'],...(answer[e.hero]||[['me','人我带回来。您别离开这扇门。']]),[DRAKE,'外头黑。她会说她不怕，你就当是真的。'])
 }
 e.fade(1,.9);yield 1
}

function* road(e){
 const dawn=e.hero===DAWN
 e.stage(1,{x:1700,y:2150,a:3.1})
 e.tone(.58,.63,.92,true)
 if(!dawn)e.friend(DAWN,{x:1676,y:2118,a:2.6},'')
 e.look(1698,2110,1.3,0);e.fade(0,1.2)
 e.title('旧驿道','三天没有亮，路标都看不清了',3.6,true)
 yield 1.9
 const bow=e.who(DAWN);e.g.fx('bolt',bow,{to:{x:1700,y:2060},c:'#ffd98a'});yield .7
 yield dawn?e.say([DAWN,'一，二，三，四……'],[DAWN,'风大。'],['note','（路边的草，一动不动。）'])
  :e.hero===DRAKE?e.say([DAWN,'老龙？你不守门，跑这儿来干吗？'],[DRAKE,'找小月。'],[DAWN,'……她说大人在后头。'],[DRAKE,'我在后头。'],[DAWN,'我不是那个意思。'],[DRAKE,'走吧。']):e.hero===LUNA?e.say([DAWN,'你家大人呢？'],[LUNA,'在后头。'],[DAWN,'后头没人。'],[LUNA,'我没说多后头。'],[DAWN,'……跟着我。别跑到光前头去。']):e.say([DAWN,'别动。一，二，三，四……'],['me','你在数什么？'],[DAWN,'没数。你谁啊？'],['me','找个小姑娘，带铃的。'],[DAWN,'过去了。我问她大人呢，她说在后头。'],['me','后头没人。'],[DAWN,'现在知道了。要骂边走边骂。'])
 e.guide([[1700,2070],[1692,1990],[1660,1900],[1622,1800],[1575,1690],[1525,1590],[1492,1540]])
 e.look(undefined,1);e.quiet=false
 if(!dawn){bow.act='follow'}
 e.goal('跟着光箭走','它会等你',1492,1540)
 if(!dawn){e.bark(DAWN,'跟着光走，别跑到它前头去。',2.6);yield ()=>e.actor.y<2066;if(e.hero!==LUNA){e.bark('me','你这箭，是不是有点慢？',2);yield 1.9;e.bark(DAWN,'风大。',1.4);yield 1.3;e.bark('me','没风。',1.2);yield 1.2;e.bark(DAWN,'看路。',1.4)}}
 yield ()=>e.actor.y<2010
 for(const [x,y] of [[1668,1935],[1700,1925],[1640,1950]])e.foe('hound',x,y,{hits:3.6})
 e.foe('bee',1690,1905,{hits:3})
 yield ()=>e.clear()
 yield ()=>e.actor.y<1850
 const mute=[[1590,1770],[1628,1752]].map(([x,y])=>e.foe('soldier',x,y,{hits:6}))
 e.foe('moth',1604,1735,{hits:4})
 e.bark(DAWN,'是夜班的。老周！换班了，老周！',3)
 const from=e.time;let told=false
 yield ()=>{if(!told&&e.time-from>3.2){told=true;e.bark(DAWN,'……他听不见。',2.4)}return e.clear()&&mute.every(v=>v.dead)}
 yield .6;e.bark(DAWN,'他还欠我一顿早饭呢。',2.8);yield 2.8;e.bark(DAWN,'别看我。三天没有早上了，谁都欠着。',3.6)
 e.g.fx('ping',{x:1492,y:1540},{c:'#8ef6c9',r:16})
 yield ()=>e.near(1492,1540,120)
}

function* chapel(e){
 const self=e.hero===LUNA,dawn=e.hero===DAWN,at={x:1478,y:1522},g=e.g
 g.star=null;e.pilot=null
 const girl=self?e.actor:e.cast(LUNA,at)
 if(!self)yield ()=>e.near(at.x,at.y,72)
 e.quiet=true;e.goal();e.look(at.x,at.y+4,1.5,1)
 yield .9
 yield self?e.say([LUNA,'你踩着我的线了。'],[DAWN,'什么线？'],[LUNA,'站这儿摇，它答得最清楚。挪一步就不行。我试了两天。'],[DAWN,'谁答？'],[LUNA,'我要是知道，还用试吗？'],[LUNA,'那你听一遍再走。两个人听见，他就得认了。'])
  :e.hero===DRAKE?e.say([LUNA,'你踩着我的线了。……你怎么不守门？'],[DRAKE,'山茶在。'],[LUNA,'站这儿摇，它答得最清楚。挪一步就不行。我试了两天。'],[DAWN,'谁答？'],[LUNA,'我要是知道，还用试吗？'],[LUNA,'那你能听完吗？听完再说“先吃饭”。'],[DRAKE,'听完。']):e.say([LUNA,'你踩着我的线了。'],['me','什么线？'],[LUNA,'站这儿摇，它答得最清楚。挪一步就不行。我试了两天。'],[DAWN,'谁答？'],[LUNA,'我要是知道，还用试吗？'],['me','你爹让我来接你。'],[LUNA,'他自己怎么不来？'],['me','守着门呢。'],[LUNA,'哦。'],[LUNA,'那你听一遍再走。两个人听见，他就得认了。'])
 e.look(undefined,.9);e.quiet=false
 const waves=[
  [['moss',-62,48],['hound',58,44],['hound',-20,74]],
  [['soldier',70,30],['bee',-66,20],['bee',-40,66],['hound',26,76]],
  [['spike',10,80,{hits:14,name:'循声而来的狼王'}],['hound',-70,36],['hound',72,40]]
 ],count=['一','二','三']
 for(let i=0;i<3;i++){
  if(self){
   // The one who rings is the player.
   const b={id:'ring',kind:'mechanism',lit:true,marked:true,touch:true,name:'摇铃',...at};g.points.push(b);e.touched=null
   e.goal('摇铃','再摇三下给它听',at.x,at.y);e.hint('use','走到光圈里，点“互动”','走到光圈里，按 F')
   yield ()=>e.touched==='ring'
   g.points=g.points.filter(q=>q!==b);e.hint()
  }
  g.fx('rise',girl,{c:'#8ef6c9',r:30});e.toll(girl,12.9,48);e.title(count[i],'',1.5,true)
  e.bark(LUNA,['一！……它们也是来听的？','二！别踩我的本子！','三。都别出声。'][i],2.8)
  e.goal(self?'守住礼拜堂':'护住龙小月','第 '+(i+1)+' / 3 下')
  yield .8
  for(const [kind,x,y,more] of waves[i])e.foe(kind,at.x+x,at.y+y,{hits:3.6,...more})
  yield ()=>e.clear()
  yield .8
 }
 // The answer.
 e.quiet=true;e.goal();e.look(at.x,at.y-10,1.5,2);e.tone(.3,.35,.68);e.omen(1,1.8)
 yield 2.6
 for(const [i,n] of ['一','二','三','四'].entries()){
  if(i===3)yield 1.5
  e.toll({x:at.x,y:at.y-20},i===3?13:4,i===3?170:110);e.title(n,'',i===3?2.4:1.2,true)
  yield i===3?2.2:1.15
 }
 e.look(at.x,at.y+4,1.5,0);e.omen(0,1.4);yield 1.1
 yield e.say([DAWN,'回声。'],[LUNA,'回声怎么会多一下？'],[self?DAWN:'me','最后那下，隔了一会儿。'],[LUNA,'对吧！它想了想！'])
 g.fx('nova',{x:at.x+8,y:at.y+30},{c:'#9f8cff',r:60,flash:.5,shake:1});e.toll(at,2,60);yield .8
 yield e.say([LUNA,'它给我扔东西了。'],[DAWN,'那不叫扔给你。躲开！'])
 e.look(undefined,.7)
 yield .6
 yield e.offer()
 e.quiet=false;yield .7
 const last=e.foe('anchor',at.x+8,at.y+78,{hits:30,name:'多出来的那一声'})
 g.fx('nova',last,{c:'#9f8cff',r:80,flash:.4,shake:.8})
 e.goal('挡住它','试试刚拿到的钟印')
 yield ()=>e.clear()
 e.tone(.58,.63,.92);e.goal()
 yield 1.5
 e.quiet=true;e.look(at.x,at.y+6,1.45,1);yield .8
 yield e.say([LUNA,'它刚才还挺好的。'],[DAWN,'你管那叫挺好的？'],[LUNA,'它等我摇完了才敲。大人都不等我说完。'],...(self?[['note','（黎晓没接话。她把本子捡起来，拍了拍灰，还给你。）']]:dawn?[['note','（你没接话。你把本子捡起来，拍了拍灰，还给她。）']]:[['note','（黎晓没接话。她把本子捡起来，拍了拍灰，还给小月。）']]),
  ...(e.hero===DRAKE?[[DRAKE,'走吧。']]:[[DAWN,'走了。你爹该急了。'],[LUNA,'他急的时候，你看不出来的。']]))
 e.fade(1,.9);yield 1
}

function* home(e){
 const drake=e.hero===DRAKE,self=e.hero===LUNA,keeper=drake?CAMELLIA:DRAKE
 e.stage(8,{x:500,y:534,a:3.8})
 port(e,11)
 e.cast(keeper,{x:428,y:462});e.cast('wick',{x:392,y:436})
 ;[[262,404],[236,430],[288,434],[222,398],[306,418],[256,446],[330,440]].forEach(([x,y],i)=>e.extra(i===5?'npc2':crowd[i],{x,y}))
 const girl=self?null:e.cast(LUNA,{x:512,y:548},{follow:true})
 e.fade(0,1.2);yield .8
 e.quiet=false
 e.goal('回家','最后一盏灯还没亮',424,452)
 yield ()=>e.near(424,452,54)
 e.quiet=true;e.goal();if(girl){girl.follow=false;e.go(girl,[[402,458]])}
 e.look(414,452,1.36,1.2);yield 1.2
 yield e.say([DRAKE,'鞋呢？'],[LUNA,'跑掉了。反正也小了。'],self?['note','（龙骁看着你脚上剩下的那只。）']:drake?['note','（你看着她脚上剩下的那只。）']:['note','（龙骁看着她脚上剩下的那只。）'],[DRAKE,'明天去买。'],[LUNA,'天都不亮，哪来的明天？'],[DRAKE,'铺子开门就算。'],[LUNA,'爹，它回了四下。他们都听见了。'],[DRAKE,'先吃饭。'],[LUNA,'你又这样。'])
 if(girl)e.go(girl,[[372,418],[306,418]],60)
 yield 1.2
 yield self?e.say(['note','（你进了屋，把耳朵贴在门上。）'],[DRAKE,'真是四下？'],[DAWN,'四下。你也听见过？'],[DRAKE,'没有。'],['note','（你翻开本子，记了一行。）'],[LUNA,'“爹说没有。他停了一会儿才说的。”'])
  :drake?e.say(['note','（她光着一只脚进了屋。门关上了。）'],[CAMELLIA,'真是四下？'],['me','四下。'],[CAMELLIA,'你也听见过？'],[DRAKE,'没有。'])
  :e.say(['note','（她光着一只脚进了屋。龙骁等门关上。）'],[DRAKE,'真是四下？'],['me','四下。'],[DRAKE,'最后一下，隔得久？'],['me','你也听见过？'],[DRAKE,'没有。'])
 yield .4;e.light(1);e.g.fx('rise',{x:470,y:520},{c:'#ffcf73',r:60,flash:.4});e.tone(.6,.62,.86);yield 1.4
 yield e.say(['wick','十二盏。齐了。'],['me','哪盏是你的？'],['wick','我？我是点灯的呀。'],['wick','这块打火石给你。哪天我没来，你帮我点一下。'],['wick','就一天。第二天我自己来。'])
 e.g.fx('rise',e.actor,{who:e.actor.id,c:'#ffcf73',r:34,flash:.3});yield .4
 yield 1.6
 e.look(452,500,.9,4);e.fade(.72,3)
 yield 1.4
 yield e.end('第一章 · 多出来的一下','十二盏灯，都亮着。')
}
export const opening={
 name:'第一章 · 多出来的一下',art:['omen','npc2','bustwick','bust1','bust9','bust13','bust11'],
 *play(e){yield* sage(e);yield* gate(e);yield* road(e);yield* chapel(e);yield* home(e)}
}
