/** 第七章 · 驮着钟楼的鲸. It lifted a town out of the flood once and was told it
 * could put it down at dawn. Four chains to cut; then it is too light, and
 * afraid, and has to be sung to; then one bell has to be found by ear. */
import {ACE,BLAZE,LARK,MELODY,other,stand,reach} from './kit.js'
import {disk} from '../encounters.js'
import {live} from '../combat.js'
import {dst,heroes} from '../core.js'
const SEA={x:2062,y:1926},posts=[[1868,1862],[1914,1824],[1954,1956],[1872,1948]]
/** Where its song lands on the sand, from low to high. */
const notes=[[1866,1902,2,[.45,.62,1]],[1892,1852,4,[.4,.9,.95]],[1944,1840,5,[.5,1,.6]],[1950,1934,7,[1,.86,.4]],[1898,1954,9,[1,.55,.6]]]
const songs=[[0,1,2],[2,1,3,4],[0,3,1,4,2]]

function* arrive(e,ace,b){
 const g=e.stage(40,{x:1800,y:1962,a:1.7});e.tone(.4,.47,.74,true);e.tint=[.4,.58,1]
 const hot=stand(e,ace,{x:1776,y:1948,a:1.6},{follow:true}),B=e.friend(b,{x:1782,y:1974,a:1.6},'follow')
 const whale=e.still('whale',1960,1900,{scale:1.12});Object.assign(whale,{...SEA,a:-1.35,name:''})
 e.tread([[1764,1956],[1830,1936],[1890,1922],[1950,1914],[2006,1908]],{size:1.3,gap:14,c:'#ffcf82',lit:.38})
 // Bells by the dozen on its back.
 const load=[];for(let i=0;i<14;i++)load.push(e.hang(2026+i%7*11+(i>6?5:0),1916+(i>6?7:0),{h:44+12*Math.sin(i%7/6*Math.PI)-(i>6?13:0),size:.8+.25*(i*7%3)/2,swing:.16,lit:.22}))
 e.chains=posts.map(([x,y],i)=>({a:[x,y,5],b:[2030+i*9,1914,36],sag:16,k:1}))
 let swim=0;e.each=()=>{swim+=.03;whale.y=SEA.y+1.6*Math.sin(swim*1.3)}
 e.look(1840,1936,1.2,0);e.fade(0,2);yield .8
 e.title('第七章 · 驮着钟楼的鲸','金色的脚印，走到水边就没有了',3.4);yield 3.4
 yield e.say([ace,'脚印没了。'],[MELODY,'嘘。'])
 e.toll(whale,1,120);e.look(2000,1902,1.12,2);yield 2.2
 yield e.say(['whale','九万七千三百……零一。'],[ace,'它数羊呢？'],b===LARK?[LARK,'听见没有？它在数数，调子可是哭的调子。']:[MELODY,'它在哭。']);e.toll(whale,1,120);yield 1
 yield e.say([ace,'哪有边数边哭的？'],[MELODY,'有。我弟弟发烧那回，我就这么数到天亮。数着，就不敢睡。'])
 e.look(undefined,.8);e.quiet=false;e.goal('走到它身边去','',1956,1904);yield reach(e,1956,1904,38);e.goal();e.quiet=true
 e.look(2006,1890,1.35,1);yield .7
 yield e.say(['whale','又来了。今天挂几口？'],['me','挂什么？'],['whale','……你走路没有声音。你不是他。'])
 e.look(2050,1872,1.5,1.4);yield 1
 yield e.say(['me','你背上是什么？'],['whale','钟楼。水上来那晚，我驮的。他说，天亮就放下。'],['whale','他每天来，挂一口。说是先替他们收着。'],['whale','沉。'],[MELODY,'那就放下吧。'],['whale','答应过的。天亮才放。'],[ace,'我们来砍链子。算我们砍的，不算你放的。'],['note','（鲸想了很久。）'],['whale','……那行。'])
 e.look(undefined,.8);return {g,whale,load,hot,B}
}

function* cut(e,ace,b,{g,whale,load}){
 e.quiet=false;const p=e.actor,said=['“娘，我回来啦。”','“等雨停了，我就去跟她说。”','“给他留一碗，他晚上回来吃。”','“明天教你。明天一定教。”']
 const from=[[1796,1968],[1990,1790],[2020,1880],[1806,1920]]
 e.title('砍断四条锁链','站在链子边上砍。它们会来把链子挂回去',4,true)
 let done=0;const left=new Set([0,1,2,3])
 while(left.size){
  e.goal('砍断锁链  '+done+' / 4','站到系链子的地方');const open=[...left];let at=-1,k=0,came=false
  for(const i of open)e.chains[i].hot=true
  const near=[...open].sort((i,j)=>dst({x:posts[i][0],y:posts[i][1]},p)-dst({x:posts[j][0],y:posts[j][1]},p))[0];e.goalNow.x=posts[near][0];e.goalNow.y=posts[near][1];e.goalNow.id='goal'
  e.tip=()=>g.mobs.some(v=>live(v)&&!v.dummy)?null:{go:posts[at<0?near:at],stay:true}
  yield ()=>{
   const i=open.find(i=>e.near(...posts[i],26));if(i!==at){at=i??-1;k=at<0?0:k*.0}
   if(at>=0){
    k+=1/30/2.2;e.meter('锁链',k,'#ffce7a');if(Math.floor(k*6)!==Math.floor((k-1/30/2.2)*6)){const q={x:posts[at][0],y:posts[at][1]};g.fx('hit',q,{c:'#ffcf82',r:16,heavy:true});g.fx('slash',q,{r:26,a:p.a,angle:1.4,c:'#ffe2a8',heavy:true})}
    if(!came&&k>.22){came=true;const [x,y]=from[(at+done)%4];const two=done>1?3:2;for(let n=0;n<two;n++)e.foe(n===2?'lantern':'drowned',x+n*15,y-n*9,{hits:3})}
   }else e.meter('锁链')
   return k>=1
  }
  e.meter('锁链');const c=e.chains[at];left.delete(at);done++;c.k=0;e.toll({x:posts[at][0],y:posts[at][1]},3+done,70);g.fx('nova',{x:posts[at][0],y:posts[at][1]},{c:'#ffcf82',r:64,flash:.4,shake:.8});e.chains[at]={...c,k:0}
  // What it held rolls down the flank and rings once.
  for(let n=0;n<3;n++){const q=load.pop();if(q){q.h=0;q.x=1988+done*8+n*13;q.y=1880+done*12+n*5;q.lit=.6;e.toll(q,6+n,20)}}
  e.bark('none',said[done-1],2.6);e.tip=null;yield .5;yield ()=>e.clear();if(done===1){yield .8;e.bark(ace,'谁在说话？',1.8);yield 1.6;e.bark(MELODY,'钟里的。别踩着他们。',2.4)}
 }
 e.goal();yield 1.2
}

function* sing(e,ace,b,{g,whale}){
 e.quiet=true;e.chains=[];e.toll(whale,1,190);g.fx('nova',whale,{c:'#8fb8ff',r:170,flash:.5,shake:1.6});e.look(2020,1894,1.15,.7);e.tone(.3,.34,.58);yield 1.3
 yield e.say(['whale','……别走。'],[ace,'都断了，它还抖什么？'],b===LARK?[LARK,'一下子没人压着它了，它不会唱了。']:[MELODY,'背惯了。一下子轻了，站不稳。'],['me','它唱一句，我们跟一句。'])
 const lamps=notes.map(([x,y,,c])=>e.flare(x,y,9999,16,.62,c,2)),p=e.actor
 const ring=(i,strong=1)=>{const [x,y,n,c]=notes[i],hex='#'+c.map(v=>Math.round(120+v*135).toString(16).padStart(2,'0')).join('');e.toll({x,y},n,26);g.fx('nova',{x,y},{c:hex,r:34*strong,flash:.2});e.flare(x,y,1.1,24,1,c,0)}
 e.title('听它唱，再照着还给它','它唱过的地方，按顺序踩一遍',4.4,true);e.look(1920,1896,1.06,.9);yield 2.2
 for(const [round,song] of songs.entries()){
  for(let ok=false;!ok;){
   e.quiet=true;e.look(1920,1896,1.06,.6);e.goal('听它唱','第 '+(round+1)+' 句');yield .7
   for(const i of song){ring(i,1.25);yield .82-.08*round}
   yield .35;e.look(undefined,.5);e.quiet=false;e.goal('还给它','照刚才的顺序踩');let step=0,inside=-1,stay=0,wrong=false,fall=g.t+2.4-.4*round
   e.tip=()=>({go:notes[song[step]]?.slice(0,2)||[1910,1900],stay:true})
   yield ()=>{
    e.meter('歌声',step/song.length,'#9fd0ff')
    // Bells shake loose while it trembles.
    if(round&&g.t>fall&&!g.threats.length){fall=g.t+3.4-.5*round;const spots=[disk({x:p.x,y:p.y},22),disk({x:p.x+(p.x>1910?-66:66),y:p.y+(p.y>1896?-34:34)},22)];g.strikeWind(whale,1.35,'坠钟',false,spots,h=>{g.fx('burst',h,{c:'#ffcf82',r:24,shake:.4});e.toll(h,8,20);g.harmful(whale,h,.08,{physical:true})},.2)}
    const at=notes.findIndex(([x,y])=>e.near(x,y,15));if(at!==inside){inside=at;stay=0}
    if(at>=0&&stay>=0&&(stay+=1/30)>.16){stay=-1;if(at===song[step]){ring(at);step++}else if(at!==song[step-1]){wrong=true}}
    return wrong||step>=song.length
   }
   e.tip=null;ok=!wrong
   if(wrong){g.fx('nova',whale,{c:'#ff9a7a',r:110,shake:.8});e.bark(MELODY,'不对，再来。慢一点。',2.4);yield 1.2}
  }
  if(round<2)e.bark(...[['whale','这一句……我会。',2.6],[MELODY,'它跟上来了！',2.2]][round]);e.toll(whale,3+round,130);yield 1.5
 }
 e.meters.clear();e.goal();for(const q of lamps)q.until=e.time+.6;e.tone(.5,.56,.8);yield .6
}

function* listen(e,ace,b,{g,whale,hot},name){
 e.quiet=true;e.look(2004,1896,1.3,1.2);yield 1
 yield e.say(['whale','从前陪我唱的，是八个人。'],['me','后来呢？'],['whale','七个不来了。剩下那个不唱，光数。'],['note','（满滩的小钟，长得一模一样。）'],[ace,'这怎么找？'],[MELODY,'闭上眼睛。我认我弟弟妹妹，从来不看脸，听脚步。'])
 e.look(undefined,.8);e.quiet=false;e.bells=[];const spots=[[1874,1870],[1936,1852],[1952,1922],[1890,1946]],line=['“慢点跑！鞋带！”','“再讲一遍嘛，就一遍。”','“船靠岸，我就回家。”','“看好了啊，就一遍！”'],who=['是个当爹的。','是个孩子。','……出海的。','这还用听？']
 const bells=spots.map(([x,y])=>e.hang(x,y,{size:1.3,lit:.45}));e.goal('找到'+name+'的那口','一口一口听过去');let left=[0,1,2,3],found=false
 while(!found){
  const list=left.map(i=>[{x:spots[i][0],y:spots[i][1]},'听一听']);yield e.choose(list);const i=left[e.picked];bells[i].lit=1;bells[i].swing=.35;e.toll(bells[i],5+i,34);yield .5;e.bark('none',line[i],2.4);yield 2.1;e.bark(MELODY,who[i],1.8);yield 1.2;bells[i].swing=0;bells[i].lit=.2;left=left.filter(j=>j!==i);found=i===3
 }
 e.goal();e.quiet=true;const at=bells[3],p=e.actor;at.lit=.8;e.bells=[at];e.fade(1,.3);yield .35;Object.assign(p,{x:at.x+34,y:at.y+4,speed:0});p.a=-1.5;hot.follow=false
 const bb=e.who(b);Object.assign(bb,{act:'',x:at.x+4,y:at.y-24});bb.path=[];if(hot.kind==='extra')Object.assign(hot,{x:at.x-36,y:at.y+4});else Object.assign(hot,{act:'',x:at.x-36,y:at.y+4});e.look(at.x+4,at.y-8,1.8,0);e.fade(0,.5);yield .7
 g.fx('hit',at,{c:'#8a7a60',r:12});at.swing=.12;yield 1
 yield e.say([ace,'哑的。'],[MELODY,'一个人敲不响。来，一块儿。'],['note','（三个人的手，一起敲下去。）'])
 at.swing=.4;at.lit=1.6;for(const n of [5,7,9]){e.toll(at,n,46);yield .34}g.fx('nova',at,{c:'#8ff0c8',r:110,flash:.6});e.tone(.72,.84,.8);yield .7
 yield e.say(['none','“后头还有人呢，躲什么！”'],[ace,'……这是我说的？'],['me','嗯。'],[ace,'我还会说这种话？'],[MELODY,'像。'],[ace,'后面呢？再敲一下。'])
 at.lit=.15;at.swing=0;e.tone(.44,.5,.76);yield 1
 yield e.say(['note','（哑了。）'],['whale','三个人，就够一句。'],['me','那天晚上，敲钟的有几个？'],['whale','一个。'],['note','（他把小钟系在腰上。）'],[ace,'一句也行。够我吹半年的。'])
 e.bells=[]
 yield e.say(['me','挂钟的那个人，上哪儿去了？'],['whale','天一黑就下去。水底下。'],['whale','他们那儿，又该吃晚饭了。'])
 // Lamps under the water, one after another.
 e.look(2150,1944,1.1,2.4);e.tone(.3,.36,.6);whale.x+=0;yield 1.6
 const under=[[2120,1962],[2148,1974],[2176,1958],[2106,1984],[2162,1990],[2194,1976],[2136,1992]];for(const [i,[x,y]] of under.entries()){e.flare(x,y,9999,20,.8,[1,.62,.26],0);e.flare(x,y,9999,5,.6,[1,.7,.34],1);e.toll({x,y},4+i%4,12);yield .55}
 yield e.say([b,'有人在点灯。'],['me','点两盏，跑几步。'],[b,'你认识？'],['note','（你已经往水里走了。）'])
 e.fade(.72,3);yield 1.8
 yield e.end('第七章 · 驮着钟楼的鲸','水底下的灯，是谁点的？')
}
export const whale={art:['npcace','bust10'],*play(e){
 const ace=e.hero===ACE?BLAZE:ACE,b=other(e,MELODY,LARK),name=heroes[ace-1].name,s=yield* arrive(e,ace,b)
 yield* cut(e,ace,b,s);yield* sing(e,ace,b,s);yield* listen(e,ace,b,s,name)
}}
