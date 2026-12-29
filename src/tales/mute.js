/** 第十三章 · 那一声“不”. Up to the fourth tower without a sound: walk while the
 * wind blows, stand while it is still. At the top a man who raises a finger,
 * and nobody may strike until he lowers it. */
import {ACE,BLAZE,CAMELLIA,DRAKE,DAWN,LARK,MELODY,WINTER,LUNA,stand,walk} from './kit.js'
import {sweep,halo,spokes,topple} from './moves.js'
import {live} from '../combat.js'
import {dst} from '../core.js'
const BELL={x:462,y:262},NIGHT=[.56,.6,.76]

function* hush(e,ace,b){
 const g=e.stage(59,{x:205,y:478,a:1.6}),p=e.actor;e.tone(...NIGHT,true);e.tint=[.62,.78,1]
 const hot=stand(e,ace,{x:170,y:470,a:1.6},{follow:true}),B=e.friend(b,{x:196,y:500,a:1.6},'follow')
 e.look(440,320,.88,0);e.fade(0,2);yield .8;e.title('第十三章 · 那一声“不”','钟楼就在上面。没有人敢出声',3.4);yield 3.4
 e.look(210,466,1.45,1.2);yield 1
 yield e.say([ace,'这儿怎么连——'],['none','（咔。）'],['me','（头顶上，一整片雪，裂开了一道缝。）'],['me','（有人拉住你的袖子，冲你摇了摇头。）'],['me','（不能出声。）'],['me','（风吹过来，满树的小钟都在晃。风停了，它们也停。）'],['me','（……有风的时候，就听不见脚步了。）'])
 e.look(undefined,.8);e.quiet=false;e.title('有风才走，风停站住','走到东北角的台阶上',4.4,true)
 const goal={x:716,y:178};e.goal('趁着风走','风停了就别动',goal.x,goal.y);let wind=true,turn=e.time+4,slip=0,calm=0,from={x:p.x,y:p.y};e.hint('stick','看上面的风：有风再推摇杆','看上面的风：有风再走')
 const bells=[];for(const [x,y] of [[165,256],[452,168],[632,274],[442,348],[160,408],[780,396],[512,544]])for(const [dx,dy] of [[-22,-44],[18,-56]])bells.push(e.hang(x+dx,y+dy,{h:30,size:.8,lit:.2,swing:.9}))
 e.gentle=true
 e.tip=()=>wind&&turn-e.time>.5?{go:[goal.x,goal.y],stay:true}:(p.route=null,p.input={},{go:[p.x,p.y],stay:true})
 yield ()=>{
  const rest=turn-e.time
  if(rest<=0){wind=!wind;turn=e.time+(wind?4:2.6);calm=e.time;from={x:p.x,y:p.y};for(const c of bells)c.swing=wind?.9:0;if(wind){g.fx('nova',p,{c:'#dcecff',r:200,flash:.14});e.tone(...NIGHT)}else e.tone(.42,.46,.66)}
  e.meter(wind?'有风':'风停了，别动',wind?rest/4:rest/2.6,wind?'#bfe4ff':'#ff9a7a');e.meter(wind?'风停了，别动':'有风')
  // Half a second to stop, then every step is heard.
  if(!wind&&e.time-calm<.6)from={x:p.x,y:p.y}
  if(!wind&&e.time-calm>.6&&dst(from,p)>16&&e.time-slip>2){slip=e.time;from={x:p.x,y:p.y};e.toll(p,4,150);g.fx('nova',p,{c:'#ff9a7a',r:120,flash:.4,shake:1});e.bark('none','（咔——）',1.6);if(e.g.mobs.filter(live).length<4)e.foe('hanger',p.x+70,Math.min(500,p.y+30),{hits:2.4})}
  return e.near(goal.x,goal.y,34)
 }
 e.gentle=false;e.tip=null;e.hint();e.meters.clear();e.goal();for(const c of bells)c.swing=.2
 if(g.mobs.some(live)){e.goal('挂钟人','它们听见你了');yield ()=>e.clear();e.goal()}
 e.quiet=true;e.look(708,166,1.5,.8);yield .8
 yield e.say(['me','（台阶上，放着一只碗。）'],['me','（碗里结了冰。看不出放了多少年。）'],['me','（碗边上，压着一张字条。）'],['none','“他今天也没有吃。”'],['me','……'],['me','（这是谁，给谁送的饭？）']);e.fade(1,.8);yield 1
}

function* keeper(e,ace,b){
 const g=e.stage(60,{x:440,y:510,a:3.1}),p=e.actor;e.tone(.54,.58,.74,true);e.tint=[.6,.8,1]
 const hot=stand(e,ace,{x:404,y:520,a:3.1},{follow:true}),B=e.friend(b,{x:478,y:522,a:3.1},'follow')
 const v=e.boss('mute',450,336,{name:'哑钟守',hits:36,mercy:true,reach:48,pace:34,tough:9999,moves:[]});e.look(450,300,1.1,0);e.fade(0,1.2);yield 1.4
 yield e.say(['me','（他背着一口钟。）'],['me','（他看着你，慢慢竖起一根手指。）'],['mute','……'],[ace,'（用口型）他说什么？'],['me','（他说，别出声。）'])
 e.look(undefined,.7);e.quiet=false;e.title('他竖起手指，就停手','动手的人，会把雪震下来',4.4,true);e.goal('哑钟守','看他的手')
 // The finger goes up: three seconds in which nobody may strike.
 let quiet=0,hp=0,hushes=0;const finger=(G,q)=>{G.cancel(q);quiet=e.time+3;hp=q.hp;q.attackAt=G.t+3.3;B.act='';B.route=null;G.fx('nova',q,{c:'#bfe4ff',r:230,flash:.3});G.fx('number',q,{text:'别出声',style:'word',c:'#bfe4ff'});e.tone(.28,.34,.62)}
 v.moves=[sweep({r:94,time:1.1,harm:.07,rest:.7,name:'拖钟'}),finger,halo({r:126,inner:42,time:1.6,harm:.06,rest:.7,name:'雪落'}),spokes({n:5,len:180,r:11,time:1.4,harm:.06,rest:.6,name:'裂冰'}),finger];v.attackAt=g.t+1
 e.tip=()=>quiet>e.time?(p.route=null,{go:[p.x,p.y],stay:true}):null
 const half=v.mhp
 yield ()=>{
  if(quiet){
   const rest=quiet-e.time;e.meter('别出声',Math.max(0,rest/3),'#bfe4ff')
   if(v.hp<hp-1&&rest>0&&rest<2.4){quiet=0;e.meter('别出声');v.hp=hp;B.act='follow';e.tone(.54,.58,.74);g.strikeWind(v,1,'雪崩',false,[{shape:'circle',x:p.x,y:p.y,r:86,cue:'fall'}],h=>{g.harmful(v,h,.18,{physical:true,stun:.4});g.fx('nova',h,{c:'#eaf4ff',r:110,flash:.5,shake:1.4})},.6)}
   else if(rest<=0){quiet=0;e.meter('别出声');B.act='follow';e.tone(.54,.58,.74);topple(g,v,3.6);e.bark('me',['（他把手放下来了。）','（他松了一口气。）','（他的手在抖。）'][hushes++%3],2)}
  }
  return v.spent||v.hp<v.mhp*.24
 }
 e.tip=null;e.meters.clear();g.cancel(v);g.mobs=g.mobs.filter(q=>q===v);v.shell=1e9;v.dummy=true;v.moves=null;v.speed=0;e.goal();e.quiet=true;e.tone(.54,.58,.74)
 e.fade(1,.5);yield .7;g.mobs=[];const old=e.still('mute',450,322,{name:'',scale:.95});old.a=0;Object.assign(p,{x:488,y:350,speed:0});p.a=-1.9;Object.assign(B,{x:520,y:372,act:'hold',post:{x:520,y:372}});B.path=[];if(hot.kind==='extra')Object.assign(hot,{x:404,y:364,follow:false,path:[]});else Object.assign(hot,{x:404,y:364,act:'hold',post:{x:404,y:364}})
 e.look(462,318,1.6,0);e.fade(0,1);yield 1.2
 yield e.say(['me','（他坐在雪里，抱着那口钟，像抱着一个孩子。）'],['me','（他用手指，在雪上写字。）'],['none','“我是第四个。”'],['none','“那天在庭上，他们说，凿掉他的名字。”'],['none','“我说了：不。”'],['me','……'],['none','“声音太小。没有人听见。”'],['none','“他们以为，我点了头。”'])
 yield e.say(['me','第八副碗筷，是你摆的。'],['none','“他也是要吃饭的。”'],['none','“我每天给他送。送到楼底下。”'],['none','“我不敢上去。”'],[b,'你为什么把钟埋了？'],['none','“我只说过一次不。”'],['none','“钟一响，我就想起来，我没有说第二次。”'],['me','……'],['me','那，我们替你说。'])
 return {g,old,B,hot}
}

function* no(e,ace,b,{g,old,B,hot}){
 const p=e.actor,rest=[DRAKE,CAMELLIA,BLAZE,LARK,MELODY,DAWN,WINTER,LUNA].filter(h=>h!==e.hero&&h!==ace&&h!==b).slice(0,5),at=[[352,420],[392,446],[440,456],[490,448],[540,428]]
 e.look(450,410,1.1,1.2);const five=rest.map((h,i)=>stand(e,h,{x:400+i*26,y:528}));five.forEach((q,i)=>walk(e,q,[at[i]],92));yield 2.4
 yield e.say([rest[0],'上山的路上，我们都听见了。'],[rest[1],'你写字的声音，挺大的。'],['mute','……？'],['me','大家都有一句，当时没说出口的。'])
 // One after another, each a little louder.
 const said={[DRAKE]:'那天他们叫我去守城门，别管城外的人。……不！',[CAMELLIA]:'他们说花早就落了，让我把盾收起来。——不！',[BLAZE]:'他们说没有这间铺子，没有这个人。我说，不！',[LARK]:'他们让我把第八段删了。嘿。不！',[MELODY]:'他们说，唱到这里就好。……不。不！',[DAWN]:'他们说天不会亮了，别射了。不。',[WINTER]:'他们说救不过来了，放手吧。不！',[LUNA]:'他们说云里没有人！不——！',[ACE]:'有人说，忘了就算了。——不！'}
 e.look(450,380,1.2,.8);for(const [i,h] of [...rest,b,ace].entries()){const q=[...five,B,hot][i];e.flare(q.x,q.y,9,34,.9,[1,.72,.36],1);e.toll(BELL,4+i*.6,50+i*16);yield e.say([h,said[h]])}
 e.quiet=false;e.look(undefined,.7);e.goal('把那个字，敲出来','扶着他的手，一起',BELL.x,BELL.y+18);yield e.press({x:BELL.x,y:BELL.y+20},'敲钟');e.goal();e.quiet=true;e.look(456,280,1.7,.8);yield .7
 yield e.say(['me',said[e.hero]],['me','到你了。'],['mute','……'],['mute','……'],['mute','……不。'],['me','大点声。']);yield .4
 e.slow=.4;e.title('不','',3.2);e.toll(BELL,0,340);g.fx('nova',BELL,{c:'#eaf6ff',r:340,flash:1,shake:1.8});yield 1.2;e.slow=1;yield 1.4
 // The snow stops, and for the first time there is a horizon.
 e.tone(1.02,.86,.74);e.tint=[1,.8,.56];e.look(450,300,.86,3.4);for(let i=0;i<4;i++){e.toll(BELL,2+i*2,170+50*i);yield .8}
 e.title('雪停了','',2.8,true);yield 2.4;e.look(462,316,1.7,1.4);yield 1.3
 yield e.say(['mute','……听见了吗？'],['me','听见了。整座山都听见了。'],['mute','……'],['mute','原来，这么大声。'],['mute','我还以为，会把天震塌。'],[b,'没塌。你看，亮了。'],['mute','……'],['mute','那天，要是有第二个人开口……'],['me','今天有八个。'])
 e.look(620,260,1,2.4);yield 1.4
 yield e.say([ace,'那边是什么？山底下，全是金色的。'],['mute','沙海。'],['mute','雪盖着的时候，我都忘了，它在那儿。'],['mute','老五在那边。他最怕一件事。'],['me','怕什么？'],['mute','怕时间，会用完。'],['mute','有个点灯的孩子，也往那边去了。'],['mute','他路过的时候，上来看过我。'],['mute','他什么都没说。把碗里的冰倒了，给我添了一碗热的。'])
 e.fade(.74,2.8);yield 1.6
 yield e.end('第十三章 · 那一声“不”','要是那天，多一个人开口，会怎么样？')
}
export const mute={art:['npcace','filmmute'],*play(e){
 const ace=e.hero===ACE?LARK:ACE,b=e.hero===CAMELLIA?BLAZE:CAMELLIA
 yield* hush(e,ace,b);const s=yield* keeper(e,ace,b);yield* no(e,ace,b,s)
}}
