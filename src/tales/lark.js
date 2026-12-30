/** 柳行歌 · 第八段词. The pages of an old song have learned to fly. He has to be
 * quicker than they are, or make them hold their breath. */
import {LARK} from './kit.js'
import {clamp} from '../core.js'
const verse=['第一位，敲给出海的船。','第二位，敲给晚归的伞。','第三位，敲醒一炉火。','第四位，敲落一山雪。','第五位，敲给沙里的井。','第六位，敲给睡着的人听。','第七位，把话说了一半。']

export const lark={art:['npc5'],*play(e){
 e.tint=[.55,.62,1];const g=e.stage(22,{x:430,y:470,a:3.1});e.tone(.44,.5,.74,true)
 e.extra('npc5',{x:404,y:446,name:'书蕴',c:'#b9a2ff'})
 for(const [x,y] of [[260,240],[430,170],[600,250],[330,400],[560,420]])e.flare(x,y,9999,40,.5)
 e.look(418,452,1.45,0);e.fade(0,1.6);yield .8
 e.title('第八段词','人物章 · 柳行歌',3);yield 3.1
 yield e.say(['reader','请小声一点。'],[LARK,'我还没出声呢。'],['reader','您上次来，唱了一下午。'],[LARK,'那是试音。'],['reader','钟停那天，歌谱都飞起来了。您追得上哪一张，就看哪一张。'])
 e.look(undefined,.8);e.quiet=false
 const pages=[],found=[]
 const fly=(x,y,quick=66)=>{const b={id:'page'+e.alloc(),kind:'mechanism',lit:true,cold:true,x,y,name:'歌谱',v:quick,a:e.rng()*6.28};g.points.push(b);pages.push(b);return b}
 // They keep away from him, along the shelves, and rest when out of breath.
 let still=0
 const flee=()=>{
  if(e.used[2]){e.used[2]=false;for(const b of pages)if(e.near(b.x,b.y,130)){still=e.time+2.6;g.fx('ping',b,{c:'#9fdcff',r:16})}if(still>e.time)e.toll(e.actor,8,40)}
  const p=e.actor
  for(const b of [...pages]){
   const dx=b.x-p.x,dy=(b.y-p.y)/.676,d=Math.hypot(dx,dy)
   if(d<21){pages.splice(pages.indexOf(b),1);g.points=g.points.filter(q=>q!==b);found.push(b);g.fx('rise',p,{who:p.id,c:'#ffe3a9',r:34,flash:.25});e.toll(p,3+found.length,50);e.title(verse[found.length-1],'',3.2,true);continue}
   if(still>e.time){b.moving=false;continue}
   b.breath=(b.breath??2.6)-(d<120?1/30:-1/45);if(b.breath<0)b.rest=e.time+1.1,b.breath=2.6
   const run=d<120&&!(b.rest>e.time);let a=run?Math.atan2(dx,dy):b.a+Math.sin(e.time*1.3+b.x)*.02;const s=(run?b.v:12)/30
   for(const turn of [0,.6,-.6,1.2,-1.2,2,-2]){const x=b.x+Math.sin(a+turn)*s*3,y=b.y+Math.cos(a+turn)*s*3*.676;if(g.grid.open(x,y)&&x>200&&x<690&&y>140&&y<500){b.x+=Math.sin(a+turn)*s;b.y+=Math.cos(a+turn)*s*.676;b.a=a+turn;break}}
  }
  const b=pages[0];e.way=b?{x:b.x,y:b.y}:null
  if(e.goalNow)e.goalNow.hint=found.length+' / 7'
 }
 e.each=flee
 e.goal('追上飞走的歌谱','0 / 7');e.hint(2,'追不上，就让它们停一拍','追不上，就按 '+e.key(2)+'，让它们停一拍');e.used[2]=false
 fly(330,330);fly(520,330);yield ()=>found.length>=2
 e.hint();e.bark('reader','（大声）轻一点！那是孤本！',2.4)
 e.foe('mirror',300,260,{hits:4});e.foe('scribe',560,240,{hits:3.4});fly(300,220,70);fly(600,300,70)
 yield ()=>found.length>=4&&e.clear()
 e.bark(LARK,'您小声一点。',2);yield 1.2
 for(const [k,x,y] of [['mirror',260,350],['mirror',620,360],['scribe',430,190]])e.foe(k,x,y,{hits:3.6})
 fly(260,400,72);fly(450,200,74);fly(640,420,72)
 yield ()=>found.length>=7&&e.clear()
 e.each=null;e.way=null;e.goal();yield 1.4
 e.quiet=true;e.look(e.actor.x,e.actor.y,1.4,1);yield 1
 yield e.say([LARK,'七段，齐了。'],['note','（你翻到最后，停住了。）'],[LARK,'这儿还有半张。'],['reader','虫蛀的吧。'],[LARK,'虫子咬不了这么直。'],['reader','谁会撕一首歌呢？'],['note','（你没有接这句话。）'])
 e.look(undefined,.7);yield .6
 const x=e.actor.x,y=e.actor.y,at=g.grid.nearest(clamp(x+40,240,640),clamp(y-70,180,440))
 const boss=e.foe('double',at.x,at.y,{hits:64,name:'来收歌谱的影子',scale:1.25});g.fx('nova',at,{c:'#8f7aff',r:90,flash:.4,shake:.6})
 e.quiet=false;e.goal('唱完它','边走边唱。歌声满了，影子就站不稳');e.bark('none','把纸还回来。没有第八个。',3)
 const from=e.time;let said=false
 let voice=0,last={x,y},stanza=0
 yield ()=>{
  if(!said&&e.time-from>3.2){said=true;e.bark(LARK,'没有，你急什么？',2.4)}
  const p=e.actor,d=Math.hypot(p.x-last.x,(p.y-last.y)/.676);last={x:p.x,y:p.y}
  voice=clamp(voice+Math.min(d,4)/230-(d<.2?.0022:0),0,1);e.meter('歌声',voice,'#ffb78a')
  if(voice>=1&&!boss.dead){
   voice=0;g.fx('nova',p,{c:'#ffb78a',r:190,flash:.5,shake:.5,toll:4+stanza});e.title(verse[stanza%7],'',2.2,true);stanza++
   g.cancel(boss);boss.stagger=g.t+2.6;boss.hp-=boss.mhp*.17;boss.flash=g.t;if(boss.hp<=0)g.kill(boss,p)
  }
  return e.clear()
 }
 e.meter('歌声');e.goal();yield 1.2;e.quiet=true;e.look(e.actor.x,e.actor.y,1.4,1);yield 1
 yield e.say(['note','（你坐在书架中间，弹了四个小节，没有唱。）'])
 for(const n of [3,5,6,5,3,5,8,6]){e.toll(e.actor,n,40+n*5);yield .42}
 yield 1
 yield e.say(['reader','第八段没有词，您弹的是什么？'],[LARK,'调子还在。'],['reader','名字的地方，怎么停了一下？'],[LARK,'给他留着。他来了，自己填。'],['reader','他要是不来呢？'],[LARK,'那我每回唱到这儿，就停一停。'],['note','（书蕴把那半张纸，夹进你的歌谱里。）'],['reader','……这一张，不用登记。'])
 e.fade(.72,2.4);yield 1.4
 yield e.end('第八段词','第八个人，叫什么名字？')
}}
