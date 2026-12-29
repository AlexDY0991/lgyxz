/** 第六章 · 只进不出的脚印. Somebody takes a blow meant for the player, and by
 * morning nobody knows it happened, not even he. The player has to go and look
 * at a night that will never change again: it can be learned by heart. */
import {ACE,BLAZE,CAMELLIA,DRAKE,MELODY,WINTER,LUNA,other,stand,walk,moveTo,reach} from './kit.js'
import {charge,sweep,slam,halo,topple} from './moves.js'
import {heroes,dst,dir} from '../core.js'
import {live} from '../combat.js'
const rocks=[{x:1080,y:2074},{x:820,y:2246},{x:1262,y:2150}]
const keep={
 [DRAKE]:'那我来记。记性不好的人，得有人替他记着。',7:'我给它编成一段词。唱过的事，就丢不掉了。',[WINTER]:'疼过的人忘了，没疼的人记得。……总得有人记得。',
 9:'你那一下，我看见了。我眼神好，不会看错。',[MELODY]:'我记得声音。你当时喊了一句，好大声。',[CAMELLIA]:'下一次，换我站在你前面。',
 [BLAZE]:'欠你一次。你忘了没关系，我没忘。',[LUNA]:'我帮你记在本子上！还画了画。',3:'那一下，挡得漂亮。真的。'
}
function* night(e,ace,a,b){
 const g=e.stage(40,{x:1036,y:2262,a:3.4}),name=heroes[ace-1].name;e.tone(.36,.42,.74,true)
 const hot=stand(e,ace,{x:976,y:2226,a:1.6}),A=e.friend(a,{x:1052,y:2222,a:4.6}),B=e.friend(b,{x:1010,y:2262,a:3.2})
 const fire=e.flare(1012,2232,9999,58,1,[1,.62,.26]),base=fire.k;let k=0;e.each=()=>{k+=.13;fire.k=base+.08*Math.sin(k)+.05*Math.sin(k*2.7)}
 e.extra('npc9',{x:936,y:2262,name:'潮生婆婆',c:'#9fc3cf'})
 e.look(1010,2236,1.35,0);e.fade(0,2);yield .8
 e.title('第六章 · 只进不出的脚印','云海退了潮，底下是一片沉了很久的岛',3.4);yield 3.4
 yield e.say([ace,'别睡啊。我还没讲完呢。'],[a,'你讲了三遍了。'],[ace,'第三遍，才讲到最精彩的地方。'],[b,'嘘。'],[b,'雾里，有东西在走路。'])
 e.toll({x:1010,y:2040},1,150);e.look(1010,2090,1.05,1.2);yield 1.4
 const stag=e.boss('stag',1010,2066,{name:'雾里的鹿王',hits:44,mercy:true,reach:44,pace:40,tough:150,moves:[]});g.fx('smoke',stag,{c:'#8aa0c0',r:90});g.fx('nova',stag,{c:'#a9c4ff',r:90,flash:.3,shake:.6});yield 1.6
 e.look(undefined,.7);e.quiet=false;A.act='follow';B.act='follow'
 stag.moves=[charge({posts:()=>rocks,crash:(b,v)=>{topple(g,v,3);g.fx('burst',b,{c:'#b9c6d8',r:46,shake:.8})},len:190,harm:.14}),sweep({r:78,harm:.12}),slam({r:38,harm:.12})]
 e.goal('雾里的鹿王','引它撞上礁石，它会晕一会儿');stag.attackAt=g.t+1.2
 yield ()=>stag.spent||stag.hp<stag.mhp*.4
 // It lowers its head at the player, and there is no time.
 g.cancel(stag);e.goal();e.quiet=true;stag.moves=null;stag.dummy=true;stag.stagger=0;stag.speed=0;const p=e.actor
 for(const q of [A,B])Object.assign(q,{act:'',route:null,lock:0,input:{}})
 const s={x:Math.max(860,Math.min(1160,p.x)),y:Math.max(2130,Math.min(2270,p.y+10))};Object.assign(p,s)
 Object.assign(stag,{x:s.x+(s.x>1010?-116:116),y:s.y-34});stag.a=dir(stag,p);p.a=dir(p,stag)
 e.look((s.x+stag.x)/2,s.y-14,1.5,.6);e.tone(.3,.3,.5);e.bark('me','（来不及躲了）',1.8);yield 1.5
 e.slow=.35;moveTo(hot,s.x+(stag.x-s.x)*.24+6,s.y-9);g.fx('dash',{x:hot.x+40,y:hot.y+20},{to:{x:hot.x,y:hot.y},c:'#8ff0c8'});e.bark(ace,'后面还有人呢，躲什么！',2.4)
 g.impel(stag,{x:hot.x+(stag.x-s.x)*.2,y:hot.y-6},60,.4,.1);yield .42
 g.fx('nova',hot,{c:'#8ff0c8',r:120,flash:.7,shake:1.4});g.fx('slash',hot,{r:80,a:dir(hot,stag),angle:1.7,c:'#d8ffe9',heavy:true});e.slow=1;yield .5
 g.impel(stag,{x:stag.x+(stag.x-s.x)*.5,y:stag.y-30},90,.6,.1);yield .8;g.fx('smoke',stag,{c:'#8aa0c0',r:80});g.mobs=[];yield 1
 e.title('他替你，挡下了那一撞','',2.8,true);yield 2.6
 yield e.say(['me','你的手……'],[ace,'小伤。'],[ace,'刚才那招，看清楚了没有？'],['me','看清楚了。'],[ace,'那你得记住啊。'],[ace,'明天早上，你讲。我来听。'])
 e.fade(1,1.6);yield 1.8
 return name
}
function* morning(e,ace,a,b,name){
 const g=e.stage(40,{x:1036,y:2262,a:4.2});e.tone(.74,.78,.86,true);const mine=sands(e)
 const hot=stand(e,ace,{x:976,y:2230,a:1.6});e.friend(a,{x:1052,y:2222,a:4.6});e.friend(b,{x:1006,y:2266,a:3.2});e.extra('npc9',{x:936,y:2262,name:'潮生婆婆',c:'#9fc3cf'})
 e.look(1010,2240,1.4,0);e.fade(0,1.8);yield 1.2
 yield e.say([ace,'昨晚睡得真香。'],['me','手还疼吗？'],[ace,'手？'],[ace,'……咦，我袖子怎么破了。'],['me','你昨晚替我挡了一下。鹿王那一下。'],[ace,'我？'],[a,'昨晚什么都没有发生呀。'],[b,'我守的夜。一点声音也没有。'],['me','……'],[ace,'哈，你是不是做梦了？'],[ace,'不过梦里的我，还挺帅的吧？'])
 e.look(936,2256,1.6,1);yield 1
 yield e.say(['granny','又一个。'],['me','又一个什么？'],['granny','丢了昨天的人。'],['granny','那晚的钟敲了十三下。多出来的一下，是跟明天借的。'],['granny','借了，就要还。'],['granny','先还回去的，就是昨天。'],['granny','你去滩上看看。脚印都是往雾里走的。'],['granny','没有一行，是走回来的。'])
 e.look(990,2130,1.02,2.2);yield 2.6;e.look(undefined,.9);e.quiet=false
 return mine
}
const JADE=[.42,1,.72],PALE=[.34,.64,1.3]
const prints=[[1006,2196],[962,2164],[930,2120],[944,2070],[986,2036],[1040,2016]]
/** The beach by daylight: a dozen people walked north, nobody walked south. */
function sands(e){
 for(const [path,more] of [
  [[[1052,2250],[1030,2190],[990,2150],[966,2100],[980,2044],[1050,1996]],{size:1.12}],[[[930,2290],[912,2220],[900,2150],[914,2070],[950,2010]],{size:.95}],
  [[[1100,2280],[1120,2200],[1150,2120],[1150,2040],[1120,1990]],{size:1.05}],[[[968,2200],[940,2140],[926,2090],[950,2030],[1000,1990]],{size:.66,gap:8}],
  [[[1070,2210],[1030,2150],[1010,2100],[1020,2040]],{size:1,gap:14}],[[[880,2130],[900,2080],[940,2050],[1010,2020]],{size:.9}]])e.tread(path,more)
 return e.tread([[1024,2240],...prints],{size:1.04,cut:true,c:'#a9ccff'})
}
function* trail(e,ace,mine){
 const g=e.g,p=e.actor
 e.tone(.44,.5,.66);e.goal('跟着脚印，走进雾里','',...prints[0]);yield reach(e,...prints[0],34);e.tone(.26,.31,.48);e.tint=[.3,.44,.8]
 for(const q of [...e.crew])e.away(q)
 e.title('站着别动，脚印会自己亮','也别挡他们的路',3.4,true)
 // Yesterday walks the same way every night. It minds nobody who keeps out of its path.
 const way=[[1040,2262],...prints.map(([x,y])=>[x+34,y+14]),[1130,1996]]
 const line=[['npcforge',1.05],['npcmother',1],['npcahe',.74],['npc4',1],['npcgong',1],['npc3',.98]].map(([art,tall],i)=>e.extra(art,{x:1040,y:2262,tall,ghost:PALE,fadeTo:0,leg:5.9-i*1.02,moving:true,pace:i*1.7}))
 let bumped=0
 e.each=()=>{
  for(const v of line){
   if(v.woken)continue
   if((v.leg+=1/30/4.4)<0)continue
   const n=Math.floor(v.leg)%(way.length-1),[x0,y0]=way[n],[x1,y1]=way[n+1],f=v.leg%1
   v.x=x0+(x1-x0)*f;v.y=y0+(y1-y0)*f;v.fadeTo=Math.min(1,n+f,(way.length-1-n-f)*.9)
   if(dst(v,p)<13&&!e.lines&&!e.quiet&&bumped<4){
    v.woken=true;v.fadeTo=0;bumped++;const q=e.foe('echoes',v.x,v.y,{hits:3,name:'被撞醒的影子'});q.ghost=PALE;g.fx('nova',q,{c:'#9fc4ff',r:44,flash:.3,shake:.4});e.bark('none',['……昨天？','别……叫醒我。','我的……还我。'][bumped%3],2)
   }
  }
 }
 const said=['有大人的，也有小孩的。','这一双，走得很急。','这个人边走边倒退。……他想把前面的，都踩成回来的样子。','越走越浅。像是走着走着，人就轻了。']
 const near=(i,j)=>mine.filter(q=>q[1]<=prints[i][1]+6&&q[1]>=prints[j][1]-4)
 for(const q of mine)if(q[1]>prints[0][1])q[5]=.5
 for(let n=0;n<prints.length-1;n++){
  const [x,y]=prints[n],next=near(n,n+1).sort((a,b)=>b[1]-a[1]);e.flare(x,y,60,15,.5,[.24,.4,.8],2);e.goal('站着别动','等下一段脚印亮起来',x,y);let calm=0,last={x:p.x,y:p.y};e.tip=()=>g.mobs.some(v=>live(v)&&!v.dummy)?null:{go:[x,y],stay:true}
  yield ()=>{const moved=Math.hypot(p.x-last.x,p.y-last.y)>.4;last={x:p.x,y:p.y};calm=e.near(x,y,34)&&!moved?calm+1/30:Math.max(0,calm-1/30);const k=calm/1.3*next.length;next.forEach((q,i)=>{q[5]=Math.max(0,Math.min(.95,k-i))});return calm>=1.3}
  next.forEach(q=>q[5]=.7);e.toll({x:prints[n+1][0],y:prints[n+1][1]},2+n,26)
  if(said[n])e.bark('me',said[n],3)
  yield .3
 }
 const [x,y]=prints.at(-1);e.goal('最后一个脚印','',x,y);e.tip=()=>({go:[x,y],stay:true});yield reach(e,x,y,30);e.tip=null
 e.goal();e.quiet=true;e.each=null;line.forEach(v=>v.fadeTo=0);g.mobs=[];e.look(x-14,y+6,1.9,1);yield 1.2
 yield e.say(['me','这一行……'],['me','左脚的鞋底，缺了一个角。'],['me','（你抬起左脚看了看）'],['me','是我的。'],['me','（可是，我今天是第一次来这里。）'])
 e.look(1046,2060,1.3,1);yield .8
}
function* again(e,ace,name){
 const g=e.g,at={x:1000,y:2096},p=e.actor;e.tone(.36,.43,.68);yield e.say(['none','——看好了啊，就一遍！'],['me','……'+name+'？'])
 // His yesterday wears the body of a swordsman until he has one of his own.
 const v=e.boss('echoes',at.x,at.y,{name:'昨天的'+name,hits:46,mercy:true,reach:40,pace:44,tough:9999,moves:[]});Object.assign(v,{model:ace===ACE?BLAZE:ace,ghost:JADE,scale:1.12});g.fx('nova',v,{c:'#8ff0c8',r:90,flash:.4})
 const glow=e.flare(v.x,v.y,9999,46,.5,[.2,.62,.42],0);e.each=()=>{glow.x=v.x;glow.y=v.y}
 e.look(at.x,at.y,1.35,.8);yield 1.4
 yield e.say(['me','是昨晚的他。'],['me','他把昨晚那几招，一遍一遍地打给没有人看。'])
 e.look(undefined,.7);e.quiet=false;e.title('昨天不会变','他只会这四下，顺序永远一样',4,true);e.goal('昨天的'+name,'他打完第四下，会停下来等人喝彩')
 let rounds=0;v.shell=1e9
 v.moves=[charge({len:120,time:.95,harm:.11,rest:.5,name:'第一下'}),sweep({r:74,time:.85,harm:.1,rest:.5,name:'第二下'}),charge({len:120,time:.75,harm:.11,rest:.5,name:'第三下'}),halo({r:108,inner:34,time:1.4,harm:.12,rest:.2,name:'第四下'}),
  (G,q)=>{topple(G,q,3.6);e.bark('none',['怎么样！……有人看见吗？','怎么样！……有人在吗？','怎么样！……'][rounds++%3],2.4)}]
 yield ()=>{v.shell=v.stagger>g.t?0:1e9;return !!v.spent}
 // He and his yesterday stand face to face. The player steps aside.
 e.goal();e.quiet=true;g.cancel(v);v.moves=null;v.dummy=true;v.spent=false;v.stagger=0;v.speed=0;v.boss=v.elite=false;v.name=''
 e.fade(1,.35);yield .4;const c={x:1000,y:2130};Object.assign(v,c);v.a=-1.57;Object.assign(p,{x:c.x+64,y:c.y+30,speed:0});p.a=dir(p,v)
 const hot=stand(e,ace,{x:c.x-150,y:c.y+34,a:1.57});e.look(c.x-14,c.y,1.55,0);e.fade(0,.5);walk(e,hot,[[c.x-56,c.y+12]],80);yield 1.9
 yield e.say([ace,'我追着你出来的。你一个人往雾里走，叫你也不……'],[ace,'……'],[ace,'那个人，怎么有点眼熟？'],['me','是你。昨晚的你。'],[ace,'他在干什么？'],['me','替我挡了一下。然后，等着我夸他。'])
 for(const [r,a] of [[70,1.4],[84,1.9],[104,6.28]]){v.anim='attack';v.animEnd=g.t+.5;g.fx('slash',v,{r,a:v.a,angle:a,c:'#9fffd2',heavy:true});e.toll(v,3+Math.round(r/30),r);yield .62}
 yield .5;yield e.say([ace,'……好看。'],[ace,'原来我昨天，这么厉害。'],['me','特别厉害。'],[ace,'可惜了。'],[ace,'我自己没看着。'],['me',keep[e.hero]])
 g.fx('nova',v,{c:'#8ff0c8',r:70,flash:.5});g.fx('rise',v,{c:'#8ff0c8',r:40});g.mobs=[];e.each=null;glow.until=e.time+.8;e.flare(c.x,c.y,7.4,16,.6,[1,.74,.34],0);const own=e.hang(c.x,c.y+2,{lit:.7,size:1.15});e.toll(c,8,30);yield 1
 e.title('影子散了，地上多了一口很小的钟','钟身上刻着一个名字：'+name,3.8,true);yield 3.6
 e.bark(ace,'我的名字？',1.8);yield 1.2
 // Somebody else has come for it.
 e.tone(.26,.3,.5);e.bark(ace,'……谁在那儿？',2);const in_=[[c.x+150,c.y-128],[c.x+120,c.y-84],[c.x+66,c.y-34],[c.x+12,c.y-8]],who=e.extra('npckeeper',{x:in_[0][0],y:in_[0][1],tall:1.42})
 const steps=e.tread(in_,{size:1.3,gap:14,c:'#ffcf82'}),out=[in_[3],[c.x+84,c.y-22],[c.x+150,c.y-60],[c.x+230,c.y-104]],back=e.tread(out,{size:1.3,gap:14,c:'#ffcf82'});for(const q of [...steps,...back])q[4]=.001
 e.each=()=>{for(const q of [...steps,...back])if(q[4]<1&&(who.home?back:steps).includes(q)&&dst({x:q[0],y:q[1]},who)<12){q[4]=1.3;q[5]=.55}}
 g.fx('smoke',who,{c:'#39425e',r:60});e.look(c.x+34,c.y-34,1.32,1.6);yield 1.2
 e.go(who,in_.slice(1),46);for(let n=0;n<8;n++){e.toll(who,[2,5,3,6,4,7,5,8][n],20);yield .5}
 g.fx('rise',c,{c:'#ffd482',r:24});e.bells=e.bells.filter(b=>b!==own);e.toll(c,9,34);yield 1.3
 who.home=true;e.go(who,out.slice(1),46);e.look(c.x+70,c.y-44,1.2,2.6);for(let n=0;n<8;n++){e.toll(who,5+n*3%5,18);yield .55}
 g.fx('smoke',who,{c:'#39425e',r:70});g.points=g.points.filter(b=>b!==who);e.extras=e.extras.filter(b=>b!==who);yield .9
 yield e.say([ace,'他身上，挂满了那种小钟。'],['me','你看他的脚印。'],['me','一行进来。'],['me','一行出去。'],[ace,'整片滩上，只有他能走回来？'])
 e.fade(.7,3);yield 1.8
 yield e.end('第六章 · 只进不出的脚印','他把别人的昨天，都捡到哪里去了？')
}
export const shore={art:['npcace','npckeeper','npc9','npcforge','npcmother','npcahe','npcgong'],*play(e){
 const ace=e.hero===ACE?BLAZE:ACE,a=other(e,CAMELLIA,DRAKE),b=other(e,MELODY,WINTER)
 const name=yield* night(e,ace,a,b);const mine=yield* morning(e,ace,a,b,name);yield* trail(e,ace,mine);yield* again(e,ace,name)
}}
