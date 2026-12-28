/** 尾声 · 灯是谁点的. No fight at all. Everybody is happy, and one is missing,
 * and nobody but the player knows it. */
import {DRAKE,WINTER,DAWN,CAMELLIA,BLAZE,LUNA,LARK,MELODY,port,other} from './kit.js'
const still={
 [DRAKE]:'……是我把门交给他的。我怎么会忘。',[LARK]:'这么好的一个人，怎么会没有一句词。',[WINTER]:'原来忘掉一个人，是一点都不疼的。',
 [DAWN]:'灯有人点，天才亮得起来。我记得。',[MELODY]:'我记得你。你听，我说出声了。',[CAMELLIA]:'他答应过我们守着门。他做到了。',
 [BLAZE]:'我的刀，你的灯。……我们两个，都是没人认识的铺子。',[LUNA]:'我知道你在。就像那时候，他们都说云里没有人。'
}
export const lamp={art:['npc3','npc9','bustwick','bust1','bust11'],*play(e){
 port(e,{x:500,y:534,a:3.9},0,[1.1,1.02,.92]);const g=e.g
 const drake=other(e,DRAKE,CAMELLIA),gate=e.cast(drake,{x:440,y:480})
 e.extra('npc3',{x:330,y:420,name:'红绫',c:'#ff8f8f'});const gran=e.extra('npc9',{x:376,y:486,name:'潮生婆婆',c:'#9fc3cf'})
 ;[['npc4',262,404],['npc7',290,440],['npc5',236,430],['npc2',306,404],['npc1',256,452]].forEach(([a,x,y])=>e.extra(a,{x,y}))
 const kids=['npc10','npc7'].map((a,i)=>e.extra(e.hero===LUNA&&!i?'npc7':a,{x:300+i*20,y:470,tall:.86}))
 const round=(b,n)=>e.go(b,[[330+n*12,484],[360,452],[318,436],[296,462]],70,()=>round(b,n));kids.forEach(round)
 e.look(400,452,1.05,0);e.fade(0,2);yield .8
 e.title('尾声 · 灯是谁点的','天亮了。你去找一个人',3.2);yield 3
 e.look(undefined,1.2);yield .6;e.quiet=false
 e.bark('me','阿芯！天亮了！……阿芯？',3);e.goal('找阿芯','他应该在灯下面',398,440);yield ()=>e.near(398,440,50)
 e.goal('问一问','他总站在这儿的')
 const ask=[
  [{x:352,y:430},'问红绫',[['me','看见阿芯了吗？'],['trader','哪个阿芯？'],['me','点灯的那个。'],['trader','点灯？'],['trader','灯不是一直自己亮的吗？']]],
  [{x:392,y:500},'问潮生婆婆',[['granny','十二盏灯，我每晚都数一遍。'],['me','是谁点的？'],['granny','天一黑，它们就亮了呀。'],['granny','……你这孩子，是不是没睡好？']]],
  [{x:462,y:492},drake===DRAKE?'问龙骁':'问顾山茶',drake===DRAKE?
   [['me','你走之前，把门交给了谁？'],[DRAKE,'交给……'],[DRAKE,'（他摸出一把钥匙，看了很久）'],['me','另一把呢？'],[DRAKE,'什么另一把？'],[DRAKE,'……算了。门还开着就好。']]:
   [['me','我走的时候，把门交给了谁？'],[CAMELLIA,'你？你谁都没交给呀。'],['me','（口袋里只剩一把钥匙。另一把，是你亲手给出去的。）'],[CAMELLIA,'门还开着就好。对吧？']]]
 ]
 const left=ask.map(([at,name],n)=>{const b={id:'ask'+n,kind:'mechanism',lit:true,marked:true,touch:true,name,...at};g.points.push(b);return b})
 while(left.length){
  yield ()=>left.some(b=>b.id===e.touched)
  const b=left.find(q=>q.id===e.touched);e.touched=null;left.splice(left.indexOf(b),1);g.points=g.points.filter(q=>q!==b)
  yield e.say(...ask[+b.id.slice(3)][2]);e.goal('问一问',(3-left.length)+' / 3');yield .3
 }
 // Where the twelfth lamp stands there is a small ladder.
 const last={x:470,y:560};e.goal('去看看第十二盏灯','',last.x+16,last.y+4);yield ()=>e.near(last.x+16,last.y+4,34)
 e.goal();e.quiet=true;e.look(last.x,last.y-6,1.5,1);yield 1
 yield e.say(['me','（灯柱后面，靠着一架很矮的小梯子。）'],['me','（大人用不着这么矮的梯子。）'])
 e.look(undefined,1);e.tone(.86,.62,.66);yield 1.6;e.title('天快黑了','',2.4,true);yield 2;e.tone(.5,.52,.82);e.look(430,480,.96,2);yield 1.6
 // Eleven of them come on by themselves.
 for(let n=0;n<11;n++){e.light(1);yield n<3?.7:.32}
 e.bark('trader','看，亮了。每天都这么准。',2.6);yield 2.4;e.look(last.x,last.y-6,1.45,1.4);yield 1.6
 yield e.say(['me','十一盏。'],['me','（没有人回头。没有人发现，少了一盏。）'],['me','（口袋里，有什么东西硌了一下。）'])
 e.look(undefined,.8);e.quiet=false
 const at={x:last.x+16,y:last.y+6};e.goal('点灯','“哪天我的灯灭了，你替我点。”',at.x,at.y)
 for(const [n,name] of ['擦打火石','再擦一下','再一下'].entries()){
  yield e.press(at,name,{hint:!n});g.fx('burst',{x:last.x+4,y:last.y-4},{c:'#ffd27a',r:14+n*8,flash:.3});e.flare(last.x,last.y-6,.7+n*.3,24+n*8,.9,[1,.62,.24])
  if(n<2){e.bark('me',['手有点抖。','没有风。再来。'][n],1.8);yield .8}
 }
 e.goal();e.quiet=true;yield .5;e.light(1);e.flare(last.x,last.y-6,40,60,1,[1,.66,.26]);e.look(last.x,last.y-4,1.6,1);yield 1.5
 const boy=e.extra('npcwick',{x:last.x-26,y:last.y+2,tall:.86});g.fx('rise',boy,{c:'#ffcf73',r:26,flash:.2});yield 1.4
 yield e.say(['wick','说好了啊。'])
 yield .5;g.fx('rise',boy,{c:'#ffcf73',r:20});g.points=g.points.filter(b=>b!==boy);e.extras=e.extras.filter(b=>b!==boy);yield 1.4
 yield e.say(['me','……阿芯？'],[drake,'你在跟谁说话？'],['me','一个点灯的。'],[drake,'……'],[drake,'灯，不是一直自己亮的吗？'],['me',still[e.hero]])
 e.tone(.44,.5,.8);e.look(440,480,.86,6);yield 2.6;e.fade(.76,3.4);yield 2
 yield e.end('第一卷 · 完','十二盏灯都亮着。只有你知道，是谁点的。')
}}
