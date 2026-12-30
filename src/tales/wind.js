/** 石翁 · 风停就走. A trunk that has been packed for forty years, washed up on
 * the beach. It has to be dragged home by hand, and the crabs want it too. */
import {port,wave,reach} from './kit.js'
import {dst} from '../core.js'
import {live} from '../combat.js'
const BOX={x:1230,y:2076},SEA=[1,.8,.5]
function* ask(e){
 port(e,{x:216,y:430,a:3.8},12);e.extra('npc2',{x:186,y:414,name:'石翁',c:'#8fd0d8'})
 e.look(200,424,1.5,0);e.fade(0,1.5);yield .8;e.title('风停就走','港口的人 · 石翁',3);yield 3.1
 yield e.say(['sage','我爷爷有口箱子，搁门边搁了四十年。锁好的，说风一停就走。'],['sage','小时候一起风，我就不敢睡。怕风停。'],['sage','后来发大水，冲走了。昨天有人说，在沉星滩看见了。'],['sage','……不急，不急。你什么时候去？'],['me','现在就去。'],['sage','哎。也好，也好。'])
 e.fade(1,.8);yield .9
}
function* drag(e){
 const g=e.stage(40,{x:986,y:2236,a:2.2}),p=e.actor;e.tone(.86,.8,.82,true);e.tint=SEA
 const box={id:'box',kind:'chest',lit:true,name:'',...BOX};g.points.push(box);e.flare(BOX.x,BOX.y-6,9999,44,.7)
 e.look(BOX.x,BOX.y+10,1.2,0);e.fade(0,1.1);e.title('沉星滩','箱子一半埋在沙里',3.2,true);yield 2.4
 e.look(undefined,1);yield .8;e.quiet=false
 e.goal('找到箱子','在滩子东头',BOX.x-30,BOX.y+20);yield reach(e,BOX.x-30,BOX.y+24,90)
 e.goal('赶走螃蟹','它们把箱子当成了家');yield* wave(e,[['shell',-34,34],['shell',30,30],['shell',4,-6]],BOX)
 yield e.press({x:BOX.x-16,y:BOX.y+16},'拖箱子');e.quiet=true
 yield e.say(['note','（箱子很沉。你试了两下，才把它从沙里拔出来。）']);e.quiet=false
 e.flares=[];const home={x:976,y:2244};let held=false,late=0,left=false
 e.hint('stick','拖着箱子走不快。螃蟹钳住了，就先打螃蟹');e.goal('把箱子拖回去','',home.x,home.y);e.way={...home}
 // It follows on a short rope, and stays put while something holds on to it.
 e.each=()=>{
  const grip=g.mobs.some(v=>live(v)&&!v.prey&&v.grab&&dst(v,box)<44),d=dst(p,box);if(!grip&&d<64)p.slow=Math.max(p.slow,g.t+.1)
  const far=d>=64&&!g.mobs.some(live);if(far!==left){left=far;e.goal(far?'回去拿箱子':'把箱子拖回去','',far?box.x:home.x,far?box.y:home.y)}if(e.way)e.way=far?{x:box.x,y:box.y}:{...home}
  if(grip!==held){held=grip;if(grip)e.bark('note','（箱子拖不动了。）',1.6)}
  if(!grip&&d>30&&d<64){box.x+=(p.x-box.x)*(1-30/d);box.y+=(p.y-box.y)*(1-30/d);if(e.time>late){late=e.time+.5;g.fx('smoke',{x:box.x,y:box.y+4},{c:'#c9ae84',r:9})}}
 }
 const crab=(x,y,more)=>{const v=e.runner('shell',x,y,box,{pace:78,stubborn:true,hits:2.8,reached:v=>{v.prey=null;v.grab=true;v.home={x:v.x,y:v.y}},...more});return v}
 for(const [n,[at,list]] of [[1150,[[1190,2170],[1080,2060]]],[1066,[[1120,2240],[1010,2130],[1180,2070]]]].entries()){
  yield ()=>box.x<at+30;for(const [x,y] of list)crab(x,y)
  e.goal('螃蟹要抢箱子','它们钳住了，箱子就拖不动');if(!n)e.bark('me','这是人家的箱子！',2.2);e.way=null
  // One caught behind a rock gives up on the trunk and comes for the hero.
  const from=e.time;yield ()=>{if(e.time-from>7)for(const v of g.mobs)if(v.prey){v.prey=null;v.aggro=p.id}return e.clear()};e.goal('把箱子拖回去',n?'就快到了':'',home.x,home.y);e.way={...home}
 }
 e.hint();yield ()=>dst(box,home)<74;e.each=null;e.way=null;e.goal()
 const big=e.foe('crystal',box.x+76,box.y-40,{hits:26,name:'住在箱子里的大蟹',scale:.92});g.fx('nova',big,{c:'#ffd08a',r:80,flash:.4,shake:.7});g.fx('smoke',big,{c:'#c9ae84',r:60})
 e.goal('它追来了','箱子底下还有一个洞');e.bark('me','原来是你住的。',2.4);yield ()=>e.clear();e.goal();yield .8;e.quiet=true;e.fade(1,.9);yield 1
}
function* open(e){
 port(e,{x:220,y:432,a:4},12,[.62,.6,.74]);const g=e.g,box={id:'box',kind:'chest',lit:true,name:'',x:206,y:428};g.points.push(box);const old=e.extra('npc2',{x:184,y:412,name:'石翁',c:'#8fd0d8'})
 e.look(204,424,1.7,0);e.fade(0,1.1);yield 1
 yield e.say(['note','（你拖了一路。）'],['sage','沉吧？修钟的家伙，都是铁。'])
 e.quiet=false;e.goal('打开箱子','锁早就锈了');yield e.press({x:216,y:438},'碰一下锁',{hint:false});e.goal();e.quiet=true
 g.fx('nova',box,{c:'#ffcf73',r:40,flash:.3});e.toll(box,6,40);yield .7
 const pic='talkTrunk'
 yield e.say(['note','（锁一碰就开了。里面是石头，满满一箱。）',{pic}],['sage','……他早就把东西拿出来了。',{pic}],['me','装石头干什么？',{pic}],['sage','说了要走的人，箱子轻了，不好看嘛。',{pic}],['note','（石头上面，整整齐齐码着布鞋。一双也没沾过地。）',{pic}],['sage','这是我奶奶的针脚。一年一双。她怕他路上没鞋穿。',{pic}],['me','那她早就看见石头了。',{pic}],['sage','看见了。看见了还年年做。',{pic}],['note','（他数了一遍，又数了一遍。）',{pic}],['sage','四十一双。这两个人啊，谁也没跟谁说。',{pic}])
 e.look(300,420,1,3);e.tone(.8,.76,.8);yield 1.6;old.moving=false
 yield e.say(['note','（海上的风停了。他把箱子推回了门边。）']);e.fade(.72,2);yield 1.2
 yield e.end('风停就走','四十一双新鞋，一双也没走成。')
}
export const wind={art:['npc2','talkTrunk'],*play(e){yield* ask(e);yield* drag(e);yield* open(e)}}
