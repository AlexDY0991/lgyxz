/** 龙小月 · 月蛾认得路. The road cannot be seen. A bell shows it for a few
 * seconds at a time, and later something else has to. */
import {DRAKE,LUNA,port,reach,knock,wave} from './kit.js'
const road=[[1180,1560],[1100,1548],[1030,1470],[1012,1390],[940,1320],[985,1235],[1060,1170],[1080,1110]]
const TREE={x:1080,y:1100}

function* out(e){
 e.tint=[.34,.92,.62];const g=e.stage(1,{x:1196,y:1566,a:4.5})
 e.tone(.17,.2,.4,true);e.look(1180,1560,1.5,0);e.fade(0,1.8)
 yield 1
 e.title('月蛾认得路','人物章 · 龙小月',3)
 yield 3.1
 yield e.say(['me','（小声）爹说，天不亮，不许出门。'],['me','我没有出门。我是送它回家。'],['me','（最小的那只月蛾趴在她手背上，翅膀一明一暗）'],['me','它还不会飞直线呢。'])
 e.look(undefined,1);e.quiet=false
 // The bell shows the next stretch of road.
 e.goal('送月蛾回古树坡','路看不见。摇铃，它会亮一会儿')
 e.hint(1,'点这里摇铃，看清前面的路','按 '+e.key(1)+' 摇铃，看清前面的路')
 e.used[1]=false;let at=0,since=e.time,first=true
 const show=()=>{
  let [x,y]=road[at]
  for(let i=at+1;i<Math.min(road.length,at+3);i++){
   const [X,Y]=road[i];for(let k=0;k<4;k++)e.flare(x+(X-x)*k/4,y+(Y-y)*k/4,5+k*.25+(i-at)*.5,26,.62)
   x=X;y=Y
  }
  g.fx('rise',e.actor,{who:e.actor.id,c:'#a8f0c4',r:26});e.toll(e.actor,8,60)
 }
 const steps={2:'它又飞歪啦。这边，这边。',4:'前面黑黑的那个……是石头，对吧？',6:'快到了。我闻到树的味道了。'}
 while(at<road.length-1){
  const [x,y]=road[at+1];e.way={x,y}
  yield ()=>{
   if(e.used[1]){e.used[1]=false;show();if(first){first=false;e.hint()}since=e.time}
   // Nobody is left alone in the dark for long: the moth shows a little itself.
   if(e.time-since>9){since=e.time;e.flare(x,y,4,30,.6);g.fx('ping',{x,y},{c:'#a8f0c4',r:14})}
   return e.near(x,y,48)
  }
  at++;if(steps[at])e.bark('me',steps[at],3)
  if(at===3||at===5){
   e.bark('me',at===3?'有东西在听我的铃。':'别学我摇铃，学也没有用！')
   yield* wave(e,at===3?[['hound',-40,-34],['hound',44,-24]]:[['bee',-46,-20],['bee',40,-30],['hound',0,-56]],{x,y})
  }
 }
 e.way=null;e.goal();e.hint()
 yield* tree(e,g)
}

function* tree(e,g){
 e.quiet=true;e.look(TREE.x,TREE.y,1.4,1.4);yield 1.3
 const wings=Array.from({length:9},(_,i)=>[TREE.x+Math.sin(i*2.4)*(18+i*7),TREE.y+Math.cos(i*2.4)*(12+i*4)])
 yield e.say(['me','到了。'],['me','（树上停满了月蛾。没有一只在动）'],['me','它们都睡着了吗？'],['me','……没有睡。钟停的时候，它们正好在扇翅膀。'])
 // The little one comes home, and for a moment everything moves again.
 for(const [i,[x,y]] of wings.entries()){e.flare(x,y,7-i*.2,34,.72);g.fx('ping',{x,y},{c:'#b8ffd2',r:10});e.toll({x,y},5+i%5,20);yield .2}
 e.tone(.42,.56,.52);yield .9
 yield e.say(['me','（它落在最边上的空位里，翅膀亮了一下）'],['me','到家啦。'],['me','不许再走丢了哦。'])
 e.tone(.1,.12,.26);e.flares=[]
 yield 2
 yield e.say(['me','……'],['me','那，我怎么回去？'])
 e.look(undefined,1);yield .8
 yield* back(e,g)
}

function* back(e,g){
 // The moths stay. The bell shows nothing any more.
 e.quiet=false;e.goal('摇铃','也许还会有谁应一声');e.hint(1,'再摇一次铃','按 '+e.key(1)+' 再摇一次铃');e.used[1]=false
 let since=e.time
 yield ()=>e.used[1]||e.time-since>9
 e.hint();e.quiet=true;e.toll(e.actor,8,50);yield 2.2
 e.title('没有人应','',2,true);yield 2.4
 const far=(i)=>{const [x,y]=road[i];return {x,y}}
 yield* knock(e,far(5),90);yield 1.1
 yield e.say(['me','……咦？'],['me','咚，咚咚。'],['me','是盾！是爹在敲盾！'])
 e.quiet=false;e.goal('跟着敲盾的声音回家','咚，咚咚')
 e.tone(.15,.17,.34)
 let next=0
 for(let i=road.length-2;i>=0;i--){
  const [x,y]=road[i];e.way={x,y}
  // What was listening before now follows.
  if(i===5||i===3||i===1)for(const s of [-1,1])e.foe('hound',e.actor.x+s*34,e.actor.y-62,{hits:2.6,name:'学铃声的影子'})
  if(i===5)e.bark('me','不要回头。听声音，往前跑。')
  if(i===2)e.bark('me','越来越近了！')
  yield ()=>{
   if(e.time>next){
    next=e.time+2.9;const at={x,y}
    e.flare(x,y,2.6,52,.85,[1,.6,.24]);e.toll(at,2,70);g.after(.6,()=>e.toll(at,3,40));g.after(.85,()=>e.toll(at,3,40))
   }
   return e.near(x,y,46)
  }
 }
 e.way=null;e.goal();e.quiet=true;e.fade(1,.8);yield 1
}

function* home(e){
 port(e,{x:470,y:512,a:3.9},12)
 e.cast(DRAKE,{x:436,y:474});e.cast('wick',{x:396,y:438})
 e.look(444,484,1.42,0);e.fade(0,1);yield .6
 yield* knock(e,{x:436,y:474},40);yield .7
 yield e.say([DRAKE,'回来了？'],['me','你怎么知道我出去了？'],[DRAKE,'你的鞋不在门口。'],['me','那你怎么不来找我？'],
  [DRAKE,'（看了看门）走不开。'],[DRAKE,'所以敲响一点。'],['me','你敲了多久呀？'],[DRAKE,'没多久。'],['wick','从你出门开始。灯油都添两回了。'],
  ['me','……'],['me','（踮起脚，在盾上敲了敲）'])
 yield* knock(e,e.actor,40);yield .5
 e.bark('me','咚，咚咚。我听见啦。',3);yield 1.6
 e.look(420,470,1,3);e.fade(.72,2.6);yield 1.6
 yield e.end('月蛾认得路','下次迷路，就听这个。')
}
export const luna={art:['bustwick','bust1'],*play(e){yield* out(e);yield* home(e)}}
