/** 黎晓 · 照常射箭. She lights a road one lamp at a time, and people walk
 * only where it is lit. */
import {DAWN,port,wave,reach} from './kit.js'
const spots=[[1498,1560],[1560,1662],[1640,1846]],posts=[[1575,1692],[1655,1890],[1700,2070]]
const count=['一','二','三','四','五','六']

function* wall(e){
 port(e,{x:540,y:548,a:1.1},12)
 e.cast('wick',{x:520,y:532})
 e.look(546,546,1.42,0);e.fade(0,1.6);yield .8
 e.title('照常射箭','人物章 · 黎晓',3);yield 3.1
 yield e.say(['wick','黎晓姐，天又没亮。'],['me','嗯。'],['wick','那你还射？'],['me','全城的人看见这支箭，才开门。'],['wick','可是天没亮啊。'],['me','所以更得射。'],['me','万一有人正等着呢。'])
 e.look(undefined,1);e.quiet=false;e.goal('射出今天的第一箭','站到码头尽头',572,556)
 yield e.press({x:566,y:554},'射箭')
 e.quiet=true;e.goal()
 const g=e.g,sea={x:760,y:470};g.fx('bolt',e.actor,{to:sea,c:'#ffd98a'});e.look(640,500,1.1,2.4)
 for(let i=0;i<5;i++){e.title(count[i],'',1,true);e.flare(590+i*34,540-i*14+i*i*3,1.1,40,.8);e.toll(e.actor,8,1);yield .95}
 g.fx('nova',sea,{c:'#ffe7a8',r:60,flash:.3});yield .8
 e.look(546,546,1.42,.9);yield .6
 yield e.say(['wick','数到五才落。'],['wick','以前数到三就落了。'],['me','……风大。'],['wick','今天没有风。'],['watch','（跑过来）驿道上的灯灭了三盏！还有人在路上！'],['me','灯在哪儿？'],['watch','太远了，你在这儿够不着。'],['me','那我走近一点。'])
 e.fade(1,.9);yield 1
}

function* road(e){
 const g=e.stage(1,{x:1512,y:1546,a:.3})
 e.tone(.2,.23,.44,true)
 const people=[['npc9',1478,1520],['npc3',1500,1516],['npc4',1462,1536],['npc7',1486,1548]].map(([a,x,y])=>e.extra(a,{x,y}))
 const lamps=posts.map(([x,y])=>e.lamp(x,y)),first=e.lamp(1484,1530);first.lit=true
 e.look(1486,1534,1.35,0);e.fade(0,1.2);yield 1
 yield e.say(['granny','别往前了。前面黑的地方，有东西。'],['me','亮的地方呢？'],['granny','亮的地方，它们不来。'],['me','好。那就让它亮。'])
 e.look(undefined,1);e.quiet=false
 const jump=[
  [['hound',-70,40],['hound',72,-6]],
  [['hound',-78,20],['bee',80,-30],['hound',84,44]],
  [['soldier',-84,-10],['hound',86,30],['bee',-60,64],['hound',64,-58]]
 ]
 for(const [i,lamp] of lamps.entries()){
  const [sx,sy]=spots[i]
  for(;;){
   e.goal('射亮前面的灯',(i+1)+' / 3',sx,sy)
   e.used={};e.way={x:sx,y:sy}
   if(!i)e.hint(0,'走到前面，点这里射亮远处的灯','走到前面，按 Q 射亮远处的灯')
   const ring=e.g.points.push({id:'aim'+i,kind:'mechanism',lit:true,marked:true,x:sx,y:sy,name:'射箭的位置'})&&g.points.at(-1)
   yield ()=>e.near(sx,sy,44)&&(e.used[0]||e.used[1]||e.used[3])
   g.points=g.points.filter(b=>b!==ring);e.hint();e.way=null
   // The slow arrow.
   const p=e.actor,n=5+i
   for(let k=1;k<=n;k++){e.flare(p.x+(lamp.x-p.x)*k/n,p.y+(lamp.y-p.y)*k/n,1.2,30,.8);yield .16}
   lamp.lit=true;g.fx('nova',lamp,{c:'#ffcf73',r:44,flash:.3,toll:9+i});g.fx('rise',lamp,{c:'#ffcf73',r:30})
   e.bark('me',['走。别跑，也别停。','跟着光走。','最后一盏了。'][i],2.6)
   e.goal('护着他们走到灯下','别让黑影碰到他们',lamp.x,lamp.y)
   let oil=1,home=0
   people.forEach((b,k)=>e.go(b,[[lamp.x-26+k*17,lamp.y+10+k%2*12]],37+k*2,()=>home++))
   const send=list=>{for(const [k,x,y] of list){
    const b=people[Math.abs(x|0)%people.length]
    e.runner(k,b.x+x,b.y+y,b,{hits:2.8,pace:48,reached:v=>{oil-=.34;g.fx('smoke',b,{c:'#20242e',r:26});e.bark('granny','灯要灭了！',2);v.aggro=e.actor.id}})
   }}
   send(jump[i]);let more=i>0
   yield ()=>{
    e.meter('灯油',oil)
    if(more&&home>=2){more=false;send(jump[i-1])}
    return oil<=0||home>=people.length&&e.clear()
   }
   e.meter('灯油')
   if(oil>0)break
   // The lamp died under their hands: once more, from the same place.
   lamp.lit=false;for(const v of g.mobs)if(!v.dead)g.kill(v,e.actor)
   e.bark('me','没事。灯灭了，就再点一次。',3);people.forEach((b,k)=>e.go(b,[[sx-26+k*17,sy-26]],60));yield 1.4
  }
  yield .8
 }
 e.goal();yield .5
 // The last of the dark tries once more.
 e.bark('granny','它来了……跟了我们一路的那个。',3)
 e.foe('spike',1700,1950,{hits:16,name:'吃灯的狼王'});e.goal('守住最后一盏灯','')
 yield ()=>e.clear()
 e.goal();e.quiet=true;e.look(1700,2070,1.36,1);yield 1.2
 yield e.say(['granny','姑娘，天什么时候亮啊？'],['me','会亮的。'],['granny','你怎么知道？'],['me','（想了想）因为我每天都去看。'])
 g.fx('bolt',e.actor,{to:{x:1720,y:2240},c:'#ffd98a'});e.title('她又射了一箭','告诉港口：人找到了',3.2,true);yield 2
 e.look(1712,2170,1.2,2)
 for(let i=0;i<8;i++){e.flare(1640+i*22,2200+(i*37)%40,6,26,.8);e.toll({x:1700,y:2170},5+i%4,1);yield .24}
 yield .6
 yield e.say(['me','港口的窗子，一扇一扇亮了。'],['me','（小声数）……五，六。'],['me','刚才是五。'])
 e.fade(.72,2.4);yield 1.4
 yield e.end('照常射箭','箭落得越来越慢。她没有告诉别人。')
}
export const dawn={art:['npc8','npc9','bustwick'],*play(e){yield* wall(e);yield* road(e)}}
