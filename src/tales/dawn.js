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
 yield e.say(['wick','黎晓姐，天还没亮呢。'],[DAWN,'我知道。'],['wick','那您还射？'],[DAWN,'手痒。'],['wick','您天天手痒。'],[DAWN,'……你灯点完了没有？'])
 e.look(undefined,1);e.quiet=false;e.goal('射出今天的第一箭','站到码头尽头',572,556)
 yield e.press({x:566,y:554},'射箭')
 e.quiet=true;e.goal()
 const g=e.g,sea={x:760,y:470};g.fx('bolt',e.actor,{to:sea,c:'#ffd98a'});e.look(640,500,1.1,2.4)
 for(let i=0;i<5;i++){e.title(count[i],'',1,true);e.flare(590+i*34,540-i*14+i*i*3,1.1,40,.8);e.toll(e.actor,8,1);yield .95}
 g.fx('nova',sea,{c:'#ffe7a8',r:60,flash:.3});yield .8
 e.look(546,546,1.42,.9);yield .6
 yield e.say(['wick','……五。以前是三呀。'],[DAWN,'箭受潮了。'],['wick','箭还会受潮吗？'],[DAWN,'会。'],['note','（陈九跑了过来。）'],['watch','驿道灭了三盏灯！路上还有人！这可不是我管的那一段！'],[DAWN,'哪三盏？'],['watch','太远了，你在这儿射不着。'],[DAWN,'谁说我要在这儿射了？'])
 e.fade(1,.9);yield 1
}

function* road(e){
 const g=e.stage(1,{x:1512,y:1546,a:.3})
 e.tone(.2,.23,.44,true)
 const people=[['npc9',1478,1520],['npc3',1500,1516],['npc4',1462,1536],['npc7',1486,1548]].map(([a,x,y])=>e.extra(a,{x,y}))
 const lamps=posts.map(([x,y])=>e.lamp(x,y)),first=e.lamp(1484,1530);first.lit=true
 e.look(1486,1534,1.35,0);e.fade(0,1.2);yield 1
 yield e.say(['elder','姑娘，前面黑的地方，有东西。'],[DAWN,'跟紧了，踩着光走。'])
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
   if(!i)e.bark(DAWN,'别跑，也别停。',2.6)
   e.goal('护着他们走到灯下','别让黑影碰到他们',lamp.x,lamp.y)
   let oil=1,home=0
   people.forEach((b,k)=>e.go(b,[[lamp.x-26+k*17,lamp.y+10+k%2*12]],37+k*2,()=>home++))
   const send=list=>{for(const [k,x,y] of list){
    const b=people[Math.abs(x|0)%people.length]
    e.runner(k,b.x+x,b.y+y,b,{hits:2.8,pace:48,reached:v=>{oil-=.34;g.fx('smoke',b,{c:'#20242e',r:26});v.aggro=e.actor.id}})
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
   e.bark(DAWN,'灭了就再点，慌什么。',3);people.forEach((b,k)=>e.go(b,[[sx-26+k*17,sy-26]],60));yield 1.4
  }
  yield .8
 }
 e.goal();yield .5
 // The last of the dark tries once more.
 e.bark(DAWN,'跟了一路的，就是你吧？',3)
 e.foe('spike',1700,1950,{hits:16,name:'吃灯的狼王'});e.goal('守住最后一盏灯','')
 yield ()=>e.clear()
 e.goal();e.quiet=true;e.look(1700,2070,1.36,1);yield 1.2
 yield e.say(['elder','城墙上射箭的，就是你吧？我家窗户看得见。'],[DAWN,'看见了又怎么样？'],['elder','看见了，我就起来烧水。'],['note','（你没说话，走在前头。）'],['elder','明天还射吗？'],[DAWN,'看心情。'],['elder','哎。那我还是那个时候烧水。'])
 g.fx('bolt',e.actor,{to:{x:1720,y:2240},c:'#ffd98a'});e.title('她又射了一箭','告诉港口：人找到了',3.2,true);yield 2
 e.look(1712,2170,1.2,2)
 for(let i=0;i<8;i++){e.flare(1640+i*22,2200+(i*37)%40,6,26,.8);e.toll({x:1700,y:2170},5+i%4,1);yield .24}
 yield .6
 yield e.say([DAWN,'（小声）三，四，五……'],['note','（箭还没有落。）'],[DAWN,'……六。'])
 e.fade(.72,2.4);yield 1.4
 yield e.end('照常射箭','箭落得越来越慢。她没有告诉别人。')
}
export const dawn={art:['npc8','npc9','bustwick'],*play(e){yield* wall(e);yield* road(e)}}
