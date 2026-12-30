/** 龙骁 · 谁来守门. He holds the gate; then he has to stand still while somebody
 * else holds it. Nothing he has learned helps with the second part. */
import {DRAKE,CAMELLIA,LUNA,port,knock} from './kit.js'
const LINE={x:392,y:436}

export const drake={art:['bustwick','bust11','bust13'],*play(e){
 port(e,{x:440,y:480,a:1.1},12);const g=e.g
 const boy=e.cast('wick',{x:398,y:440})
 e.look(430,470,1.42,0);e.fade(0,1.6);yield .8
 e.title('谁来守门','人物章 · 龙骁',3);yield 3.1
 yield e.say([CAMELLIA,'明天八个人都去。龙大哥，城门怎么办？'],[DRAKE,'先把今晚守完。'])
 e.look(undefined,.8);e.quiet=false
 e.goal('守住桥头','别让任何一个过去',462,502);e.way={x:462,y:502}
 yield ()=>e.near(462,502,40);e.way=null
 let past=0;const home={x:380,y:426}
 const send=(list)=>{for(const [k,x,y,more] of list)e.runner(k,x,y,home,{hits:3.2,pace:50,...more,met:()=>{if(e.rng()<.4)e.bark('me',['站住。','回去。','说了，不行。'][Math.floor(e.rng()*3)],1.6)},reached:v=>{past++;v.aggro=e.actor.id}})}
 send([['hound',520,540],['hound',500,548],['soldier',532,536]]);yield ()=>e.clear();yield .7
 send([['iron',516,540,{hits:10,pace:36}],['hound',540,548],['hound',492,544]]);yield ()=>e.clear();e.goal();yield .8
 e.quiet=true;e.look(420,462,1.45,1);yield 1
 yield e.say([DRAKE,'阿芯。'],['wick','在！'],[DRAKE,'明天，门归你。'],['wick','……我是点灯的呀。'],[DRAKE,'灯怎么点？'],['wick','天黑就去，一盏一盏点，点到齐了。'],[DRAKE,'门也这么守。'],['note','（阿芯抬头看了看门闩。）'],['wick','我够不着。'],[DRAKE,'明早，咱们钉个梯子。'])
 e.go(boy,[[446,484]],50);e.look(undefined,1);yield 1.4
 // Together.
 e.quiet=false;boy.guard=true;e.goal('和阿芯一起守','看它们的脚，别看牙',446,484);e.bark(DRAKE,'看它的脚，别看牙。',3)
 for(const [x,y] of [[514,540],[532,548],[494,546]])e.foe('hound',x,y,{hits:2.6})
 yield ()=>e.clear();e.bark('wick','我打到了！您看见没有！',2.4);yield 1.6
 // And now without him.
 e.quiet=true;e.look(LINE.x+18,LINE.y+18,1.4,.9);yield .9
 yield e.say([DRAKE,'这回你自己来。'],['wick','您呢？'],[DRAKE,'站后头。'],['wick','不许上来啊。'],[DRAKE,'不上来。'])
 e.look(undefined,.7);e.quiet=false
 const ring={id:'line',kind:'mechanism',lit:true,marked:true,x:LINE.x,y:LINE.y,name:'站在这里'};g.points.push(ring)
 e.goal('站到他身后','把门交给他',LINE.x,LINE.y);e.way={...LINE};yield ()=>e.near(LINE.x,LINE.y,30)
 e.way=null;e.goal('别上去','这一次，不是你守');e.hint('stick','什么都不用按','什么都不用按')
 let trust=0,told=0,fell=false,next=[[2,'hound',516,540],[5.5,'hound',500,546],[6,'hound',530,540],[10,'soldier',514,540],[13.5,'iron',520,542]]
 const start=e.time
 e.hold=true
 yield ()=>{
  const t=e.time-start
  if(next.length&&t>next[0][0]){const [,k,x,y]=next.shift();e.foe(k,x,y,{hits:k==='iron'?5:2.2,hurt:.2}).aggro=0;for(const v of g.mobs)if(!v.dead)Object.assign(v,{prey:{x:boy.x+8,y:boy.y+6},pace:40,stubborn:true})}
  if(t>4)e.hint()
  const near=e.near(LINE.x,LINE.y,36)
  if(near)trust+=1/(30*19);else{trust=Math.max(0,trust-1/(30*9));if(e.time-told>4){told=e.time;e.bark('wick','说好了的！',2)}}
  if(!fell&&t>11.4){fell=true;boy.guard=false;e.go(boy,[[430,470]],120);g.fx('smoke',boy,{c:'#4a3540',r:26});e.toll(boy,1,20);e.bark('wick','没事！我没事！',2.2);g.after(2.4,()=>{e.go(boy,[[446,484]],70,()=>boy.guard=true)})}
  e.meter('放手',trust,'#ffcf73')
  return trust>=1&&!next.length&&e.clear()
 }
 e.hold=false;e.meter('放手');g.points=g.points.filter(b=>b!==ring);e.goal();boy.guard=false
 e.bark('wick','……守住了。我守住了！',2.6);yield 2
 e.quiet=true;e.go(boy,[[412,454]],60);e.look(404,446,1.5,1.2);yield 1.4
 const girl=e.cast(LUNA,{x:360,y:420});e.go(girl,[[386,446]],54)
 yield e.say(['note','（你的手一直握着盾，指节是白的。）'],['wick','我守得怎么样？'],[DRAKE,'比我强。我头一天，把门关反了，自己关在外头。'],['note','（你拿出两把钥匙，给了阿芯一把。）'],[DRAKE,'回来的人，这么敲。'])
 yield* knock(e,e.actor,40);yield .6
 yield e.say([LUNA,'爹！那是咱们家的！'],[DRAKE,'嗯。'],['note','（小月看了看阿芯。阿芯把钥匙攥得紧紧的。）'],[LUNA,'……中间那一下，要等。别人都不会等。'],['wick','我记住了。'],['wick','您会回来的吧？'],[DRAKE,'听见敲门，就是我。'])
 e.look(452,500,.92,4);e.fade(.72,3.2);yield 1.8
 yield e.end('谁来守门','他第一次，把后背留给了一扇开着的门。')
}}
