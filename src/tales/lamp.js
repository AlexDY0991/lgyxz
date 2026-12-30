/** 尾声 · 灯是谁点的. No fight at all. Everybody is happy, and one is missing,
 * and nobody but the player knows it. */
import {DRAKE,WINTER,DAWN,CAMELLIA,BLAZE,LUNA,LARK,MELODY,port,other,knock} from './kit.js'
/** The last word of the first volume belongs to whoever lit the lamp. */
const still={
 [DRAKE]:[[DRAKE,'行。那我等到明天。']],[CAMELLIA]:[['note','（你摸了摸盾的里衬。）'],['me','这个名字，先不缝。']],[BLAZE]:[[BLAZE,'说好了啊，明天。……别跟我爹似的。']],
 [LARK]:[['note','（你编了半天的词，只编出两个字。）'],['me','阿芯。']],
 [DAWN]:[[DAWN,'谁管你来不来。……明天我早点过来看看。']],[MELODY]:[[MELODY,'九碗。从明天起，煮九碗。']],[WINTER]:[[WINTER,'他说明天。我没有听错。']],[LUNA]:[[LUNA,'“阿芯说明天来。”……这回写大一点。']]
}
export const lamp={art:['npc3','npc9','bustwick','bust1','bust11'],*play(e){
 port(e,{x:500,y:534,a:3.9},0,[1.1,1.02,.92]);const g=e.g
 const drake=other(e,DRAKE,CAMELLIA),gate=e.cast(drake,{x:440,y:480})
 e.extra('npc3',{x:330,y:420,name:'红绫',c:'#ff8f8f'});const gran=e.extra('npc9',{x:376,y:486,name:'潮生婆婆',c:'#9fc3cf'})
 ;[['npc4',262,404],['npc7',290,440],['npc5',236,430],['npc2',306,404],['npc1',256,452]].forEach(([a,x,y])=>e.extra(a,{x,y}))
 const kids=['npc10','npc7'].map((a,i)=>e.extra(e.hero===LUNA&&!i?'npc7':a,{x:300+i*20,y:470,tall:.86}))
 const round=(b,n)=>e.go(b,[[330+n*12,484],[360,452],[318,436],[296,462]],70,()=>round(b,n));kids.forEach(round)
 e.look(400,452,1.05,0);e.fade(0,2);yield .8
 e.title('尾声 · 灯是谁点的','天亮了。所有人都很高兴',3.2);yield 3
 e.look(undefined,1.2);yield .6;e.quiet=false
 e.bark('me','阿芯！天亮了！……阿芯？',3);e.goal('找阿芯','他应该在灯下面',398,440);yield ()=>e.near(398,440,50)
 e.goal('问一问','他总站在这儿的')
 const ask=[
  [{x:352,y:430},'问红绫',()=>[['me','看见阿芯了吗？'],['trader','谁？'],['me','点灯的。天天来你这儿买灯油。'],['trader','灯是自己亮的，买什么灯油？你自己看账……'],['note','（她翻着账本，慢了下来。）'],['trader','“灯油，抹零。”“灯油，抹零。”……我给谁抹过零？'],['me','一个孩子。'],['trader','不可能。孩子我也不抹。']]],
  [{x:392,y:500},'问潮生婆婆',()=>[['granny','十二盏，我天天数。天一黑，它们就亮了。'],['me','是谁点的？'],['granny','我小时候住的地方，倒是有个点灯的。点两盏，跑几步。叫什么来着……'],['granny','孩子，你吃过了吗？']]],
  [{x:462,y:492},drake===DRAKE?'问龙骁':'问顾山茶',()=>drake===DRAKE?
   [['me','去找龙那天，城门谁守的？'],[DRAKE,'我锁了才走的。'],['me','门闩在里头。'],['note','（龙骁看着门闩。他伸手在门上敲了一下，停了停，又敲了两下。然后站着听。）'],[DRAKE,'……我在等什么来着？']]:
   [[DRAKE,'我走的时候，把门交给谁了？'],[CAMELLIA,'您没有交给谁。您锁好了才走的。'],['note','（你摸了摸口袋。两把钥匙，只剩一把。你在门上敲了一下，停了停，又敲了两下。）'],[CAMELLIA,'您又在门上敲什么？']]]
 ]
 const left=ask.map(([at,name],n)=>{const b={id:'ask'+n,kind:'mechanism',lit:true,marked:true,touch:true,name,...at};g.points.push(b);return b})
 while(left.length){
  yield ()=>left.some(b=>b.id===e.touched)
  const b=left.find(q=>q.id===e.touched);e.touched=null;left.splice(left.indexOf(b),1);g.points=g.points.filter(q=>q!==b)
  if(b.id==='ask2'){yield* knock(e,{x:440,y:470},40);yield .5}yield e.say(...ask[+b.id.slice(3)][2]());e.goal('问一问',(3-left.length)+' / 3');yield .3
 }
 // Where the twelfth lamp stands there is a small ladder.
 const last={x:470,y:560};e.goal('去看看第十二盏灯','',last.x+16,last.y+4);yield ()=>e.near(last.x+16,last.y+4,34)
 e.goal();e.quiet=true;e.look(last.x,last.y-6,1.5,1);yield 1
 const girl=e.hero===LUNA?null:e.cast(LUNA,{x:440,y:540});e.go(gate,[[446,552]],110);yield 1.2
 yield e.say(['note','（灯柱后面，靠着一架小梯子，踏板磨得很光。）'],[drake,'谁家孩子的？天天踩，才磨得成这样。'],[LUNA,'我查查本子。……“第三天。阿芯欠我两个铜板。”'],[drake,'阿芯是谁？'],[LUNA,'不知道。可这是我的字。我记账没有错过。'])
 e.look(undefined,1);e.tone(.86,.62,.66);yield 1.6;e.title('天黑了','',2.4,true);yield 2;e.tone(.5,.52,.82);e.look(430,480,.96,2);yield 1.6
 // Eleven of them come on by themselves.
 for(let n=0;n<11;n++){e.light(1);yield n<3?.7:.32}
 yield .6;e.look(346,426,1.4,1);yield 1;yield e.say(['trader','瞧，亮了吧。'],['me','十一盏。'],['trader','十一盏，不少了。']);e.look(last.x,last.y-6,1.45,1.4);yield 1.6
 yield .6
 e.look(undefined,.8);e.quiet=false
 const at={x:last.x+16,y:last.y+6};e.goal('点灯','“哪天我没来，你帮我点一下。”',at.x,at.y)
 for(const [n,name] of ['擦打火石','再擦一下','再一下'].entries()){
  yield e.press(at,name,{hint:!n});g.fx('burst',{x:last.x+4,y:last.y-4},{c:'#ffd27a',r:14+n*8,flash:.3});e.flare(last.x,last.y-6,.7+n*.3,24+n*8,.9,[1,.62,.24])
  if(n<2){e.bark('me',['手抖。','再来。'][n],1.8);yield .8}
 }
 e.goal();e.quiet=true;yield .5;e.light(1);e.flare(last.x,last.y-6,40,60,1,[1,.66,.26]);e.look(last.x,last.y-4,1.6,1);yield 1.5
 const boy=e.extra('npcwick',{x:last.x-26,y:last.y+2,tall:.86});g.fx('rise',boy,{c:'#ffcf73',r:26,flash:.2});yield 1.4
 yield e.say(['wick','就今天啊。明天我自己来。'])
 yield .5;g.fx('rise',boy,{c:'#ffcf73',r:20});g.points=g.points.filter(b=>b!==boy);e.extras=e.extras.filter(b=>b!==boy);yield 1.4
 yield e.say(['note','（你回过头。没有人。）'],[drake,'跟谁说话呢？'],['me','阿芯。'],...(drake===DRAKE?[[DRAKE,'哦。他吃饭了没有？'],['note','（他自己愣住了。）']]:[[drake,'哦。他穿得够不够？'],['note','（她自己愣住了。）']]),[drake,'……我刚才问谁？'],...(still[e.hero]||[['me','行。那我等到明天。']]),
  e.hero===DRAKE?['note','（你把梯子扶正，没有收走。）']:drake===DRAKE?['note','（龙骁把梯子扶正，没有收走。）']:['note','（顾山茶把梯子扶正，没有收走。）'])
 e.tone(.44,.5,.8);e.look(440,480,.86,6);yield 2.6;e.fade(.76,3.4);yield 2
 yield e.end('第一卷 · 完','第二天傍晚，第十二盏灯没有亮。你又去点了一次。')
}}
