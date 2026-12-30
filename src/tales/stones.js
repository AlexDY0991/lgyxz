/** 第九章 · 七把凿子. Eight stones in a ring, seven with a name. What walks among
 * them goes for whatever rings, so the bells by the stones are both the bait
 * and the key: it breaks them open itself, one letter at a time. */
import {ACE,BLAZE,LARK,MELODY,stand,reach,wave} from './kit.js'
import {sweep,slam,topple} from './moves.js'
import {disk} from '../encounters.js'
import {live} from '../combat.js'
import {dst} from '../core.js'
/** Under each stone, where its little bell hangs. */
const STONES=[[1727,394],[1942,450],[2086,404],[1808,214]],FLAT={x:1612,y:436},HOME={x:1822,y:330}
const LETTERS=[
 ['“老八敲钟，总比我们慢半拍。”','“问他，他说在等走得慢的。”'],
 ['“大潮那晚，他多敲了一下。一个镇子没有沉。”','“我们去给他喝彩，喝空了三坛。”'],
 ['“后来天短了。我们去劝他。”','“他问，里头要是有你家里人呢？没有人接话。”'],
 ['“有人说，把他的楼封了吧。我想不起来是谁说的了。”','“我希望不是我。”']
]
function* ring(e,ace,b){
 const g=e.stage(40,{x:1652,y:556,a:-1});e.tone(.5,.52,.74,true);e.tint=[.62,.66,1]
 const hot=stand(e,ace,{x:1628,y:566,a:-1},{follow:true}),B=e.friend(b,{x:1660,y:586,a:-1},'follow')
 e.look(1830,350,.95,0);e.fade(0,2);yield .8;e.title('第九章 · 七把凿子','八块石头，围成一圈',3.4);yield 3.4
 e.look(1690,500,1.25,1.4);yield 1
 yield e.say([ace,'上面刻的什么？'],b===MELODY?[MELODY,'名字。七个人写的，七种字。']:[LARK,'名字。七个。'],[ace,'那块平的呢？'],[LARK,'歌里没唱。'])
 e.look(undefined,.8);e.quiet=false;e.goal('走进石头圈里','',1712,420);yield reach(e,1712,420,34);e.goal();e.quiet=true;e.look(1727,372,1.5,.8);yield .7
 yield e.say(['note','（石头下面都挂着一口小钟。你碰了碰第一口。）'],['none','“我守第一座。我女儿让我早点回家。”'])
 // Chisels, a long way off in time.
 for(let i=0;i<7;i++){const [x,y]=STONES[i%4];g.fx('hit',{x:x-18,y:y-30},{c:'#ffe2ad',r:12});e.toll({x,y:y-20},9+i*.4,16);yield .34}
 yield e.say([ace,'谁在凿石头？'],['me','没有人。是里面的声音。'])
 e.look(undefined,.7);e.quiet=false;e.goal('守名人','它们不让人看石头上的字');e.bark('none','不许看。',2.4)
 yield* wave(e,[['verger',60,30,{hits:6}],['echoes',-40,60],['echoes',90,-10]],{x:1760,y:430});yield .6
 return {g,hot,B}
}

function* giant(e,ace,b,{g}){
 const p=e.actor;e.quiet=true;e.goal();e.look(HOME.x,HOME.y,1.05,1.2);yield 1
 g.fx('nova',HOME,{c:'#cdbb9a',r:130,flash:.4,shake:1.4});e.toll(HOME,0,160)
 const v=e.boss('warden',HOME.x,HOME.y,{name:'守碑的石像',model:'warden.stone',hits:34,mercy:true,reach:58,pace:30,tough:9999,moves:[]});g.fx('smoke',v,{c:'#8d8270',r:80});yield 1.4
 e.look(undefined,.8);e.quiet=false;e.bark(ace,'我砍了它半天，它看都不看我一眼！',2.8);yield 2.7;b===MELODY?e.bark(MELODY,'它没有眼睛呀，你冲它摆什么姿势。',2.8):e.bark(LARK,'它没有眼睛。',2);yield 2.2;e.bark(ace,'那它也太不给面子了！',2.4);yield 2.2;e.bark('me','它是听的。敲钟，让它自己来砸！',3);e.title('哪里响，它就砸哪里','站到石头下的小钟旁边把它碰响，然后快跑',4.6,true)
 const bells=STONES.map(([x,y])=>e.hang(x,y-12,{h:26,size:1,lit:.5,swing:.1})),open=new Set();let call=null,k=0
 v.shell=1e9
 const mild=[sweep({r:92,time:1.15,harm:.1,rest:1.4,name:'横扫'}),slam({r:36,time:1.2,harm:.1,rest:1.6,name:'重踏'})]
 const smash=n=>{
  const [x,y]=STONES[n],at={x,y},far=dst(v,at);g.cancel(v);v.step=0
  const from={x:v.x,y:v.y},s=Math.max(0,far-34)/far;g.impel(v,from,Math.min(230,far*s),.55,.1);const land={x:v.x+(x-v.x)*s,y:v.y+(y-v.y)*s};call={n,at}
  g.strikeWind(v,1.55,'循声',false,[disk(at,58,{cue:'fall'})],h=>{
   g.harmful(v,h,.2,{physical:true,stun:.5});g.grid.move(v,land.x-v.x,land.y-v.y,false);call=null;topple(g,v,4.6);g.fx('nova',at,{c:'#ffdf9c',r:96,flash:.5,shake:1.6});g.fx('smoke',at,{c:'#8d8270',r:60});e.toll(at,2,120)
   if(!open.has(n)){open.add(n);bells[n].lit=0;bells[n].swing=0;const [x,y]=STONES[n];e.flare(x,y-26,9999,30,.7,[1,.78,.36],0);e.letter=LETTERS[open.size-1]}
  },.2)
 }
 v.moves=mild
 e.tip=()=>{if(v.stagger>g.t)return null;if(call)return {go:[HOME.x+(p.x>HOME.x?-20:20),HOME.y+30],stay:true};const n=[0,1,2,3].filter(i=>!open.has(i)).sort((i,j)=>dst(p,{x:STONES[i][0],y:STONES[i][1]})-dst(p,{x:STONES[j][0],y:STONES[j][1]}))[0]??0;return {go:STONES[n],stay:true}}
 while(!v.spent){
  e.goal('让它把石头砸开',Math.min(4,open.size)+' / 4 封信')
  yield ()=>{
   const soft=v.stagger>g.t;v.shell=soft&&v.hp>v.mhp*(1-open.size/4)?0:1e9
   const n=soft||call?-1:STONES.findIndex(([x,y],i)=>(!open.has(i)||open.size===4)&&e.near(x,y,20))
   if(n>=0){k+=1/30/.7;e.meter('碰响它',k,'#ffd482');if(k>=1){k=0;e.meter('碰响它');e.toll({x:STONES[n][0],y:STONES[n][1]},8+n,60);smash(n)}}else if(k){k=0;e.meter('碰响它')}
   return !!e.letter||!!v.spent
  }
  if(e.letter){const lines=e.letter;e.letter=null;const last=open.size;yield .3;for(const s of lines){e.bark('note',s,3.4);yield 3.1}
   if(last===2)for(const [x,y] of [[1760,300],[1880,300]])e.foe('verger',x,y,{hits:4})
   if(last===4){const hp=v.mhp*.16;if(!v.spent&&v.hp>hp)v.hp=Math.max(hp,1)}}
 }
 e.tip=null;e.letter=null;e.meters.clear();g.cancel(v);g.mobs=g.mobs.filter(q=>q===v);e.goal();e.quiet=true;for(const c of bells){c.lit=0;c.swing=0}
 return v
}

function* name(e,ace,b,{g,hot,B},v){
 const p=e.actor;e.fade(1,.6);yield .8;g.mobs=[];e.each=null
 const old=e.still('warden',FLAT.x+62,FLAT.y+4,{name:'',scale:.72,model:'warden.stone'});old.a=Math.PI
 Object.assign(p,{x:FLAT.x+42,y:FLAT.y+52,speed:0});p.a=-1.9;for(const [q,x,y] of [[hot,FLAT.x+76,FLAT.y+72],[B,FLAT.x+14,FLAT.y+74]]){Object.assign(q,{x,y});q.path=[];q.follow=false;if(q.kind!=='extra'){q.act='hold';q.post={x,y}}}
 e.look(FLAT.x+34,FLAT.y+20,1.35,0);e.tone(.6,.5,.56);e.tint=[1,.72,.5];e.fade(0,1);yield 1
 yield e.say([ace,'它怎么不打了？'],['me','它身上这些石头，是从这块碑上凿下来的。'])
 g.fx('nova',old,{c:'#ffdf9c',r:80,flash:.3});g.fx('smoke',old,{c:'#cdbb9a',r:70});g.mobs=[];e.toll(old,1,90);yield 1.3
 yield e.say(['note','（石像散了。最里面，是第五封信。）'],['note','“七个人，七把凿子。我手抖，我看见老二的手也抖。谁也没有说停。”'],['note','“晚上开饭，桌上摆了八副碗筷。没有人问，是谁摆的。”'],['note','“看见这封信的人，替我们去敲一下他的门吧。”'])
 e.look(hot.x-14,hot.y-10,1.6,1);yield .9
 yield e.say([ace,'凿掉一个名字，得多久？'],b===MELODY?[MELODY,'名字长短有什么要紧，又没人要凿你的。']:[LARK,'看名字长短。'],...(ace===ACE?[[ace,'我三个字呢。']]:[]),['note','（没有人笑。）'],[ace,'……你们可别凿啊。'],['me','不凿。'],[ace,'说好了。'])
 e.look(FLAT.x,FLAT.y+4,1.7,1);e.quiet=false;e.quiet=true
 yield e.say(b===LARK?['note','（柳行歌的手放在第八块石头上，摸那些凿痕。）']:['note','（你的手放在第八块石头上，摸那些凿痕。）'],[LARK,'两个字。'],[ace,'你摸得出来？念念看！你不是找了一辈子？'],b===LARK?['note','（柳行歌把手收了回来。）']:['note','（你把手收了回来。）'],[LARK,'得他自己来报。哪有报幕的抢了角儿的话。'])
 e.quiet=false;yield e.press({x:FLAT.x+22,y:FLAT.y+26},'敲一下');e.quiet=true;yield .3
 e.toll(FLAT,4,36);yield .6;yield e.say(['note','（你想起那封信，在石头上敲了一下。）']);yield 2.4;e.toll(FLAT,1,60);g.fx('ping',FLAT,{c:'#ffe2ad',r:20});yield .8;yield e.say(['note','（等了很久。石头里面，咚。有人敲了回来。）'],[ace,'……里头有人？'],['me','在家。'])
 e.look(1830,340,.9,3);yield 1.6;e.fade(.74,2.4);yield 1.4
 yield e.end('第九章 · 七把凿子','被凿掉的那两个字，是谁的名字？')
}
export const stones={art:['npcace'],*play(e){
 const ace=e.hero===ACE?BLAZE:ACE,b=e.hero===LARK?MELODY:LARK
 const s=yield* ring(e,ace,b),v=yield* giant(e,ace,b,s);yield* name(e,ace,b,s,v)
}}
