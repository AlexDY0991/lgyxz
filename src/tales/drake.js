/** 龙骁 · 谁来守门. He holds the gate; then he has to stand still while somebody
 * else holds it. Nothing he has learned helps with the second part. */
import {CAMELLIA,LUNA,port,knock} from './kit.js'
const LINE={x:392,y:436}

export const drake={art:['bustwick','bust11','bust13'],*play(e){
 port(e,{x:440,y:480,a:1.1},12);const g=e.g
 const boy=e.cast('wick',{x:398,y:440})
 e.look(430,470,1.42,0);e.fade(0,1.6);yield .8
 e.title('谁来守门','人物章 · 龙骁',3);yield 3.1
 yield e.say([CAMELLIA,'明天去打那条龙。八个人都去。'],['me','嗯。'],[CAMELLIA,'门怎么办？'],['me','（看着门。他在这儿站了二十年）'],['me','先守完今晚。'])
 e.look(undefined,.8);e.quiet=false
 e.goal('守住桥头','别让任何一个过去',462,502);e.way={x:462,y:502}
 yield ()=>e.near(462,502,40);e.way=null
 let past=0;const home={x:380,y:426}
 const send=(list)=>{for(const [k,x,y,more] of list)e.runner(k,x,y,home,{hits:3.2,pace:50,...more,met:()=>{if(e.rng()<.4)e.bark('me',['站住。','门在这儿。','我说过，不行。'][Math.floor(e.rng()*3)],1.6)},reached:v=>{past++;v.aggro=e.actor.id;e.bark('wick','它、它过来了！',1.8)}})}
 send([['hound',520,540],['hound',500,548],['soldier',532,536]]);yield ()=>e.clear();yield .7
 send([['iron',516,540,{hits:10,pace:36}],['hound',540,548],['hound',492,544]]);yield ()=>e.clear();e.goal();yield .8
 e.quiet=true;e.look(420,462,1.45,1);yield 1
 yield e.say(['me','阿芯。'],['wick','在！'],['me','明天，门交给你。'],['wick','……我？我是点灯的。'],['me','门也是一盏灯。'],['me','得有人看着，别人才敢回来。'],['wick','可是我，我没守过。'],['me','我第一天也没守过。'],['me','来。站我这儿。'])
 e.go(boy,[[446,484]],50);e.look(undefined,1);yield 1.4
 // Together.
 e.quiet=false;boy.guard=true;e.goal('和阿芯一起守','看它们的脚，别看牙',446,484);e.bark('me','看脚。脚往哪边，它就往哪边。',3)
 for(const [x,y] of [[514,540],[532,548],[494,546]])e.foe('hound',x,y,{hits:2.6})
 yield ()=>e.clear();e.bark('wick','我打到了！你看见没有！',2.4);yield 1.6
 // And now without him.
 e.quiet=true;e.look(LINE.x+18,LINE.y+18,1.4,.9);yield .9
 yield e.say(['me','好。现在，你自己来一次。'],['wick','你呢？'],['me','我站后面。'],['wick','说好了？你不许上来。'],['me','说好了。'])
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
  if(near)trust+=1/(30*19);else{trust=Math.max(0,trust-1/(30*9));if(e.time-told>4){told=e.time;e.bark('wick','说好了让我来的！',2)}}
  if(!fell&&t>11.4){fell=true;boy.guard=false;e.go(boy,[[430,470]],120);g.fx('smoke',boy,{c:'#4a3540',r:26});e.toll(boy,1,20);e.bark('wick','没事！我没事！',2.2);g.after(2.4,()=>{e.go(boy,[[446,484]],70,()=>boy.guard=true)})}
  e.meter('放手',trust,'#ffcf73')
  return trust>=1&&!next.length&&e.clear()
 }
 e.hold=false;e.meter('放手');g.points=g.points.filter(b=>b!==ring);e.goal();boy.guard=false
 e.bark('wick','……守住了。我守住了！',2.6);yield 2
 e.quiet=true;e.go(boy,[[412,454]],60);e.look(404,446,1.5,1.2);yield 1.4
 const girl=e.cast(LUNA,{x:360,y:420});e.go(girl,[[386,446]],54)
 yield e.say(['me','（他的手一直握着盾，指节是白的）'],['me','守得比我好。'],['wick','骗人。'],['me','给。门的钥匙。一把你拿着，一把我带走。'],['me','还有，敲门有敲门的规矩。'])
 yield* knock(e,e.actor,40);yield .6
 yield e.say(['me','听见这个，就是我回来了。'],[LUNA,'爹！那是我们家的！'],['me','现在，是三个人的了。'],['wick','（把钥匙攥得很紧）'],['wick','要是别人学呢？'],['me','别人不会等中间那一下。'],['wick','……你们都会回来的吧。'],['me','门开着，我就回得来。'])
 e.look(452,500,.92,4);e.fade(.72,3.2);yield 1.8
 yield e.end('谁来守门','他第一次，把后背留给了一扇开着的门。')
}}
