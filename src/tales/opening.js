/** 第一章 · 多出来的一下. The first five minutes: hold the gate, follow the slow
 * arrow, guard the girl who rings, bring her home. It teaches walking, striking,
 * a skill, the dodge and the choice of a 钟印, one at a time and in the story.
 *
 * Whoever the player picked speaks their own lines. 龙骁, 黎晓 and 龙小月 are in
 * the story themselves, so for them somebody else fills the empty place. */
const DRAKE=1,LARK=7,WINTER=8,DAWN=9,MELODY=10,CAMELLIA=11,BLAZE=12,LUNA=13
const answer={
 [LARK]:'我唱一路。她听见歌，就知道往哪儿跑。',
 [WINTER]:'我走过的地方会结霜。跟着霜印，就不会迷路。',
 [DAWN]:'我来指路。光照得到的地方，就走得回来。',
 [MELODY]:'别担心。她要是磕了碰了，有我。',
 [CAMELLIA]:'我答应你。花还没落，我就不会空手回来。',
 [BLAZE]:'交给我。我跑得比麻烦快。'
}
const heard={
 [DRAKE]:'小月，到爹身后来。',
 [LARK]:'三拍的曲子，被人接上了第四拍。',
 [WINTER]:'最后这一下，比前三下都冷。',
 [MELODY]:'那不是回声。回声不会停下来想一想。',
 [CAMELLIA]:'都退到我的盾后面来。',
 [BLAZE]:'好家伙，还会多敲一下。'
}
const lamps=[[352,398],[372,430],[474,432],[378,462],[492,456],[398,484],[508,478],[420,508],[530,504],[446,534],[556,532],[470,560]]
const crowd=['npc3','npc4','npc7','npc5','npc9','npc2','npc8']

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

function* gate(e){
 const drake=e.hero===DRAKE,luna=e.hero===LUNA,keeper=drake?CAMELLIA:DRAKE
 e.stage(8,{x:306,y:404,a:1.2})
 port(e,3)
 const guard=e.cast(keeper,{x:440,y:476},{guard:true})
 e.cast('wick',{x:398,y:440})
 e.look(506,540,1.3,0);e.fade(0,1.6)
 comes(e,0);comes(e,1)
 yield .7
 e.title('第一章 · 多出来的一下','钟停在第十三下。天，已经三天没有亮。')
 e.look(438,470,1.24,3.4)
 yield 2.1
 comes(e,2)
 e.bark(keeper,drake?'快进来。门有我和龙骁。':'都进来，别挤。门我看着。')
 yield 2.4
 e.look(undefined,1.3)
 yield 1.2
 // Walk.
 e.quiet=false
 e.goal('去桥头帮忙','守门的人只有一个',430,462)
 e.hint('stick','推动摇杆，跑到桥头','按 W A S D，跑到桥头')
 yield ()=>e.near(430,462,62)
 comes(e,3);comes(e,4)
 // Strike.
 e.bark(keeper,'有东西跟着他们进来了。')
 e.goal('守住桥头','别让它们过桥')
 for(const [x,y] of [[498,522],[520,538],[482,536]])e.foe('moss',x,y,{hits:3})
 e.hint(7,'按住不放，连续攻击','对准它们，按住鼠标左键')
 yield ()=>e.clear()
 e.hint();comes(e,5);comes(e,6)
 yield .9
 // A skill.
 e.used[0]=false
 for(const [x,y] of [[500,520],[524,536],[486,540],[508,552]])e.foe('hound',x,y,{hits:3.4})
 e.hint(0,'点这里放招','按 Q 放招')
 yield ()=>e.used[0]||e.clear()
 e.hint()
 yield ()=>e.clear()
 e.bark('wick','九盏了！后面还有人！')
 comes(e,7);yield .7
 // The dodge: the world holds its breath the first time.
 const crab=e.foe('iron',512,534,{hits:15,name:'撞门的铁背蟹'})
 e.goal('拦住铁背蟹','它想撞开城门')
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
 yield e.say(['wick','十二盏灯，亮了十一盏。'],[keeper,'差谁？'],
  ['wick',luna?'……差你，小月。':'……小月。'],
  ...(luna?[['wick','你明明就站在这儿，你的灯就是不亮。'],['me','礼拜堂那边，有人在学我摇铃。'],['me','我去看一眼。说不定，它也回不了家。'],[DRAKE,'（看了看门，没动）……早点回来。灯给你留着。']]
   :drake?[['me','（看了看门，没动）'],[CAMELLIA,'去吧。她是你女儿。'],[CAMELLIA,'门我替你看着。花没落，我不退。'],['wick','她往礼拜堂去了。她说，那边有人学她摇铃。'],['me','……很快回来。灯给她留着。']]
   :[[DRAKE,'（看了看门，没动）'],[DRAKE,'我走不开。你跑得快，替我去一趟。'],['wick','她往礼拜堂去了。她说，那边有人学她摇铃。'],['me',answer[e.hero]||'交给我。'],[DRAKE,'带她回家。灯给她留着。']]))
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
 yield dawn?e.say(['me','天不亮，路就得有人照着。'],['me','（一箭射出去，光落得很慢）'],['me','……今天怎么飞得这么慢。'])
  :e.say([DAWN,'路标看不清了。跟着光走。'],[DAWN,'（一箭射出去，光落得很慢）'],[DAWN,'它今天飞得慢。别问我为什么。'])
 const bow=e.who(DAWN);e.g.fx('bolt',bow,{to:{x:1700,y:2060},c:'#ffd98a'})
 e.guide([[1700,2070],[1692,1990],[1660,1900],[1622,1800],[1575,1690],[1525,1590],[1492,1540]])
 e.look(undefined,1);e.quiet=false
 if(!dawn){bow.act='follow'}
 e.goal('跟着光箭走','它会等你',1492,1540)
 yield ()=>e.actor.y<2010
 for(const [x,y] of [[1668,1935],[1700,1925],[1640,1950]])e.foe('hound',x,y,{hits:3.6})
 e.foe('bee',1690,1905,{hits:3})
 yield ()=>e.clear()
 yield ()=>e.actor.y<1850
 const mute=[[1590,1770],[1628,1752]].map(([x,y])=>e.foe('soldier',x,y,{hits:6}))
 e.foe('moth',1604,1735,{hits:4})
 e.bark(DAWN,'别喊他们。钟停了以后，他们就听不见了。',4.4)
 yield ()=>e.clear()&&mute.every(v=>v.dead)
 e.bark(DAWN,'前面就是礼拜堂。……你听见铃声了吗？',4)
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
 yield self?e.say(['me','嘘。'],['me','你听，它会学我。'],[DAWN,'谁？'],['me','云里的那个。我摇几下，它就回几下。'])
  :e.say([LUNA,'嘘。'],[LUNA,'你听，它会学我。'],[dawn?'me':DAWN,'谁？'],[LUNA,'云里的那个。我摇几下，它就回几下。'],[LUNA,'我再摇三下给你听。'])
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
  if(!i)e.bark(DAWN,dawn?'铃声把它们引来了。':'铃声把它们引来了。护住她！')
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
 yield e.say([LUNA,'不对呀。'],[LUNA,'我只摇了三下。'],['me',self?'那第四下，是谁的？':dawn?'……云里有东西，在看我们。':heard[e.hero]||'小心，有东西下来了。'],
  ...(self||dawn?[]:[[DAWN,'……云里有东西，在看我们。']]),[LUNA,'它丢东西下来了。快接住！'])
 e.look(undefined,.7)
 yield .6
 yield e.offer()
 e.quiet=false;yield .7
 const last=e.foe('anchor',at.x+8,at.y+78,{hits:30,name:'多出来的那一声'})
 g.fx('nova',last,{c:'#9f8cff',r:80,flash:.4,shake:.8})
 e.goal('挡住它','多出来的那一声');e.bark('me','来得正好，试试刚拿到的钟印。')
 yield ()=>e.clear()
 e.tone(.58,.63,.92);e.goal()
 yield 1.5
 e.quiet=true;e.look(at.x,at.y+6,1.45,1);yield .8
 yield e.say([LUNA,'它不坏的。'],[LUNA,'它就是……想有人答应它一声。'],[dawn?'me':DAWN,'先回家。你爹的灯还亮着。'].map((s,i)=>i&&e.hero===DRAKE?'先回家。灯还给她留着。':s))
 e.fade(1,.9);yield 1
}

function* home(e){
 const drake=e.hero===DRAKE,self=e.hero===LUNA,keeper=drake?CAMELLIA:DRAKE
 e.stage(8,{x:500,y:534,a:3.8})
 port(e,11)
 e.cast(keeper,{x:428,y:462});e.cast('wick',{x:392,y:436})
 ;[[262,404],[236,430],[288,434],[222,398],[306,418],[256,446],[330,440]].forEach(([x,y],i)=>e.extra(crowd[i],{x,y}))
 const girl=self?null:e.cast(LUNA,{x:512,y:548},{follow:true})
 e.fade(0,1.2);yield .8
 e.quiet=false
 e.goal('回家','最后一盏灯还没亮',424,452)
 yield ()=>e.near(424,452,54)
 e.quiet=true;e.goal();if(girl){girl.follow=false;e.go(girl,[[402,458]])}
 e.look(414,452,1.36,1.2);yield 1.2
 e.light(1);e.g.fx('rise',{x:470,y:520},{c:'#ffcf73',r:60,flash:.4});e.tone(.6,.62,.86)
 yield 1.3
 yield e.say(['wick','十二盏。'],[keeper,drake?'两个都回来了。门还在。':'回来就好。'],
  ...(drake?[['me','路上遇见谁了？']]:[[DRAKE,'路上遇见谁了？']]),
  [LUNA,'没有人。'],[LUNA,'可是，有人回我。'],[DRAKE,'（抬头，看了很久的云）'],
  ['wick','这个给你。'],['wick','是我的打火石。哪天我的灯灭了，你替我点。'])
 e.g.fx('rise',e.actor,{who:e.actor.id,c:'#ffcf73',r:34,flash:.3});e.bark('wick','说好了啊。',3)
 yield 1.6
 e.look(452,500,.9,4);e.fade(.72,3)
 yield 1.4
 yield e.end('第一章 · 多出来的一下','云里是谁，回了那一下？')
}
export const opening={
 name:'第一章 · 多出来的一下',art:['omen','bustwick','bust1','bust9','bust13','bust11'],
 *play(e){yield* gate(e);yield* road(e);yield* chapel(e);yield* home(e)}
}
