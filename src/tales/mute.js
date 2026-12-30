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
 yield e.say([ace,'这地方怎么连个——'],['note','（咔。头顶的雪，裂开了一道缝。）'],
  ...(b===BLAZE?[['note','（你捂住了他的嘴。）'],['note','（裴燃自己捂住了自己的嘴，两只手。）'],['note','（你蹲下来，用手指在雪上写字。）']]:[['note','（顾山茶捂住了他的嘴。）'],['note','（她蹲下来，用手指在雪上写字。）']]),
  [CAMELLIA,'（写）有风的时候，再走。'],[ace,'（写）放心！我能憋住！'],['note','（他感叹号写得太用力。咔。）'])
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
 yield e.say(['note','（石阶上放着一只碗。碗里的饭，冻成了冰。）'],['note','（碗底下压着一张字条：“他今天也没有吃。”）'],['note','（底下还有一张。再底下，还有。厚厚一摞，都是这一句。）']);e.fade(1,.8);yield 1
}

function* keeper(e,ace,b){
 const g=e.stage(60,{x:440,y:510,a:3.1}),p=e.actor;e.tone(.54,.58,.74,true);e.tint=[.6,.8,1]
 const hot=stand(e,ace,{x:404,y:520,a:3.1},{follow:true}),B=e.friend(b,{x:478,y:522,a:3.1},'follow')
 const v=e.boss('mute',450,336,{name:'哑钟守',hits:36,mercy:true,reach:48,pace:34,tough:9999,moves:[]});e.look(450,300,1.1,0);e.fade(0,1.2);yield 1.4
 yield e.say(['note','（他背着一口钟，从雪里走出来。）'],['note','（他看着你们，竖起了一根手指。）'])
 e.look(undefined,.7);e.quiet=false;e.title('他竖起手指，就停手','动手的人，会把雪震下来',4.4,true);e.goal('哑钟守','看他的手')
 // The finger goes up: three seconds in which nobody may strike.
 let quiet=0,hp=0,hushes=0;const finger=(G,q)=>{G.cancel(q);quiet=e.time+3;hp=q.hp;q.attackAt=G.t+3.3;B.act='';B.route=null;G.fx('nova',q,{c:'#bfe4ff',r:230,flash:.3});G.fx('number',q,{text:'别出声',style:'word',c:'#bfe4ff'});e.bark('note','（他竖起手指。都别动。）',2);e.tone(.28,.34,.62)}
 v.moves=[sweep({r:94,time:1.1,harm:.07,rest:.7,name:'拖钟'}),finger,halo({r:126,inner:42,time:1.6,harm:.06,rest:.7,name:'雪落'}),spokes({n:5,len:180,r:11,time:1.4,harm:.06,rest:.6,name:'裂冰'}),finger];v.attackAt=g.t+1
 e.tip=()=>quiet>e.time?(p.route=null,{go:[p.x,p.y],stay:true}):null
 const half=v.mhp
 yield ()=>{
  if(quiet){
   const rest=quiet-e.time;e.meter('别出声',Math.max(0,rest/3),'#bfe4ff')
   if(v.hp<hp-1&&rest>0&&rest<2.4){quiet=0;e.meter('别出声');v.hp=hp;B.act='follow';e.tone(.54,.58,.74);g.strikeWind(v,1,'雪崩',false,[{shape:'circle',x:p.x,y:p.y,r:86,cue:'fall'}],h=>{g.harmful(v,h,.18,{physical:true,stun:.4});g.fx('nova',h,{c:'#eaf4ff',r:110,flash:.5,shake:1.4})},.6)}
   else if(rest<=0){quiet=0;e.meter('别出声');B.act='follow';e.tone(.54,.58,.74);topple(g,v,3.6);e.bark('note',['（他把手放下来了。）','（他的手在抖。）'][hushes++%2],2)}
  }
  return v.spent||v.hp<v.mhp*.24
 }
 e.tip=null;e.meters.clear();g.cancel(v);g.mobs=g.mobs.filter(q=>q===v);v.shell=1e9;v.dummy=true;v.moves=null;v.speed=0;e.goal();e.quiet=true;e.tone(.54,.58,.74)
 e.fade(1,.5);yield .7;g.mobs=[];const old=e.still('mute',450,322,{name:'',scale:.95});old.a=0;Object.assign(p,{x:488,y:350,speed:0});p.a=-1.9;Object.assign(B,{x:520,y:372,act:'hold',post:{x:520,y:372}});B.path=[];if(hot.kind==='extra')Object.assign(hot,{x:404,y:364,follow:false,path:[]});else Object.assign(hot,{x:404,y:364,act:'hold',post:{x:404,y:364}})
 e.look(462,318,1.6,0);e.fade(0,1);yield 1.2
 yield e.say(['note','（他坐在雪里，抱着那口钟。他用手指写字。）'],['mute','（写）我是第四个。'],['mute','（写）那天他们说，把老八的名字凿了吧。'],['mute','（写）我说，不。'],['mute','（写）声音小。他们以为，我点头了。'],['me','（写）第八副碗筷，是你摆的？'],['note','（他点点头。）'],['mute','（写）他也要吃饭啊。'],['mute','（写）我每天给他送，送到楼底下。'],b===BLAZE?[BLAZE,'（写）那你上去啊！']:[CAMELLIA,'（写）为什么不上去？'],['note','（他的手指停了很久。）'],['mute','（写）我怕他问我，那天怎么不大点声。'])
 return {g,old,B,hot}
}

function* no(e,ace,b,{g,old,B,hot}){
 const p=e.actor,rest=[DRAKE,CAMELLIA,BLAZE,LARK,MELODY,DAWN,WINTER,LUNA].filter(h=>h!==e.hero&&h!==ace&&h!==b).slice(0,5),at=[[352,420],[392,446],[440,456],[490,448],[540,428]]
 e.look(450,410,1.1,1.2);const five=rest.map((h,i)=>stand(e,h,{x:400+i*26,y:528}));five.forEach((q,i)=>walk(e,q,[at[i]],92));yield 2.4
 // One after another, each a little louder. The one who is played speaks last.
 const said={[ACE]:'那我先来。他们说，后排没人，随便打打就行了。不行！',[DRAKE]:'六年前，他们说，雾大，关门吧。……不关！',[CAMELLIA]:'他们说，人都没了，名字就别缝了。不！',[BLAZE]:'他说，你在这儿等着。我说，好。……不好！',[LARK]:'师父说，就唱到第七段吧，收摊了。……不收！',[DAWN]:'他们说天都不亮了，还射什么箭。我说，哦。……哦什么哦！不！',[MELODY]:'歌院来信那年，家里问我，是不是不想去。我说，是。……不是！',[WINTER]:'他们都夸我，说雀不疼了，你做得对。……不对。',[LUNA]:'大人都说是回声。不——是——！'}
 e.quiet=false;e.look(undefined,.7);e.goal('把钟敲响','扶着他的手，一起',BELL.x,BELL.y+18);yield e.press({x:BELL.x,y:BELL.y+20},'敲钟');e.goal();e.quiet=true;e.look(456,280,1.6,.8);e.toll(BELL,3,200);g.fx('nova',BELL,{c:'#eaf6ff',r:200,flash:.5,shake:.6});yield 1.8
 yield e.say(['note','（钟响了。雪没有塌。）'],[ace,'……能说话了？'],[ACE,said[ACE]])
 e.look(450,380,1.2,.8);for(const [i,h] of [...rest,b,...(ace===ACE?[]:[ace])].entries()){const q=[...five,B,hot][i];e.flare(q.x,q.y,9,34,.9,[1,.72,.36],1);e.toll(BELL,4+i*.6,50+i*16);yield e.say([h,said[h]])}
 if(e.hero!==ACE)yield e.say(['me',said[e.hero]])
 e.look(456,290,1.7,.8);yield .7
 yield e.say(['note','（大家都看着他。）'],['mute','不。'],b===BLAZE?[BLAZE,'大点声！我帮你一块儿喊！']:[CAMELLIA,'再大一点。'],['mute','不。'],[ace,'后排听不见！'],['mute','不——！'])
 e.slow=.4;e.title('不','',3.2);e.toll(BELL,0,340);g.fx('nova',BELL,{c:'#eaf6ff',r:340,flash:1,shake:1.8});yield 1.2;e.slow=1;yield 1.4
 // The snow stops, and for the first time there is a horizon.
 e.tone(1.02,.86,.74);e.tint=[1,.8,.56];e.look(450,300,.86,3.4);for(let i=0;i<4;i++){e.toll(BELL,2+i*2,170+50*i);yield .8}
 e.title('雪，静静地落下来了','',2.8,true);yield 2.4;e.look(462,316,1.7,1.4);yield 1.3
 yield e.say(['mute','……塌了吗？'],[CAMELLIA,'没有。'],['mute','这么大声，没有塌？'],[ace,'再喊一句都没事。'],['note','（他想了很久。他站起来，朝着海的那一边。）'],['mute','老八——！吃饭了——！']);e.toll(BELL,3,300);yield 1.6;yield e.say(['note','（山把这句话，送出去很远。）'])
 e.look(620,260,1,2.4);yield 1.4
 yield e.say(['note','（山底下，有一片金色。）'],[CAMELLIA,'那边是什么地方？'],['mute','沙海。老五在那儿。他从小睡觉，不肯吹灯。'],['mute','有个点灯的孩子上来过。看见我那只碗，把冰倒了，换了碗热的。'],['me','他说什么了？'],['mute','问我，哪儿还缺灯。'])
 e.fade(.74,2.8);yield 1.6
 yield e.end('第十三章 · 那一声“不”','那天要是有第二个人开口呢？')
}
export const mute={art:['npcace','filmmute'],*play(e){
 const ace=e.hero===ACE?LARK:ACE,b=e.hero===CAMELLIA?BLAZE:CAMELLIA
 yield* hush(e,ace,b);const s=yield* keeper(e,ace,b);yield* no(e,ace,b,s)
}}
