/** 红绫 · 零头. Somebody comes for his money on the first of every month and
 * today he is late. A road by night, read by what he left on it. */
import {port,wave,reach} from './kit.js'
const MOON=[.42,.5,.82]
function* late(e){
 port(e,{x:246,y:372,a:3.8},12);e.extra('npc3',{x:226,y:350,name:'红绫',c:'#ff8f8f'})
 e.look(236,360,1.5,0);e.fade(0,1.5);yield .8;e.title('零头','港口的人 · 红绫',3);yield 3.1
 yield e.say(['trader','初一收账，他晌午准到。今天都掌灯了。'],['me','不来收还不好？'],['trader','好什么好！最后一笔，我钱都数好了！'],['trader','……你去看看，别是掉海里了。'])
 e.fade(1,.8);yield .9
}
const SIGNS=[{x:1500,y:1606,line:'（一串脚印，左脚深，右脚浅。左脚那只，鞋底是破的。）',foes:[['patron',-60,-20],['patron',56,14]]},{x:1330,y:1610,line:'（路边一只空面碗，还是温的。碗底压着账单，写着“已付”。）',foes:[['patron',-56,20],['hanger',-10,-46],['patron',60,-10]]},{x:1180,y:1618,line:'（一颗算盘珠子。前面有光。）',foes:[['hanger',-50,-30],['patron',50,24],['patron',-40,36],['hanger',40,-40]]}]
function* road(e){
 const g=e.stage(1,{x:1690,y:1600,a:4.7});e.tone(...MOON,true);e.tint=[1,.78,.42]
 e.tread([[1640,1600],[1500,1606],[1330,1610],[1180,1618],[1080,1622]],{gap:13,size:.95,c:'#cdbf9c',cut:true,wander:4,lit:.35})
 e.look(1600,1600,1.05,0);e.fade(0,1.2);e.title('旧驿道','他每个月都走这条路',3.2,true);yield 2.4;e.look(undefined,1);yield .8;e.quiet=false
 for(const [i,s] of SIGNS.entries()){
  const lamp=e.flare(s.x,s.y,9999,40,.7);e.goal('沿着路找人',(i+1)+' / 3',s.x,s.y);yield reach(e,s.x,s.y,70)
  e.goal('拦路的影子','它们也在等收账的人');yield* wave(e,s.foes.map(([k,x,y])=>[k,x,y,{name:'拦路的影子',hits:4.4}]),s)
  e.goal('看看这是什么','',s.x,s.y);yield e.press({x:s.x,y:s.y+6},'看一看',{hint:!i});e.quiet=true;e.look(s.x,s.y,1.5,.6);yield .6;yield e.say(['note',s.line]);lamp.until=e.time+.5;e.look(undefined,.6);e.quiet=false
 }
 const old=e.extra('npctally',{x:1064,y:1612,name:'老秤',c:'#c9bda0',tall:.96});e.flare(1080,1618,9999,52,.9)
 e.goal('影子围上去了','它们也听见了钱响',1096,1626);e.way={x:1110,y:1626};yield ()=>e.near(1110,1626,110);e.way=null
 yield* wave(e,[['patron',40,-30],['hanger',96,10],['patron',70,44],['hound',20,50],['patron',110,-34]].map(([k,x,y])=>[k,x,y,{name:'拦路的影子',hits:3.6}]),{x:1070,y:1616})
 e.goal('去有光的地方','',1096,1626);yield reach(e,1096,1626,34);e.goal();e.quiet=true;e.look(1078,1614,1.7,.9);yield .9
 yield e.say(['note','（收账的老秤坐在路边，鞋底磨穿了。身边搁着一只大口袋。）'],['tally','铺子前年就关了。东家没了，没人要这笔钱。'],['me','那您每个月还来？'],['tally','她给我留茶。别家看见我，都关门。'],['note','（口袋里全是她还过的钱，一文没动。）'])
 e.look(undefined,.6);e.quiet=false;e.goal('跟他怎么说','');yield e.choose([[{x:1090,y:1636},'“您自己跟她说。”'],[{x:1124,y:1626},'“我替您说。”']]);e.goal();e.quiet=true
 const pick=e.picked;old.name='';e.fade(1,.9);yield 1;return pick
}
function* count(e,pick){
 port(e,{x:252,y:376,a:3.8},12);e.extra('npc3',{x:222,y:350,name:'红绫',c:'#ff8f8f'});e.extra('npctally',{x:264,y:356,name:'老秤',c:'#c9bda0',tall:.96})
 e.look(242,360,1.7,0);e.fade(0,1.1);yield 1;const pic='talkCoins'
 yield e.say(pick?['me','铺子前年就关了。这些是你还过的钱，他一文没动。']:['tally','红掌柜，铺子前年就关了。钱都在这儿，一文没动。'],['note','（红绫没说话。）'],['note','（她把口袋往柜上一倒，一个一个数。数了半个时辰。）',{pic}],['trader','少两个铜板。',{pic}],['tally','……路上吃了碗面。',{pic}],['trader','亲兄弟明算账！两个铜板，拿什么还？',{pic}],['tally','我就会记账。',{pic}],['note','（她把账本推了过去。）',{pic}],['trader','先记上。茶钱另算。',{pic}])
 e.fade(.72,2);yield 1.2;yield e.end('零头','第二天，柜台后面多了一把椅子。')
}
export const coins={art:['npc3','npctally','talkCoins'],*play(e){yield* late(e);const p=yield* road(e);yield* count(e,p)}}
