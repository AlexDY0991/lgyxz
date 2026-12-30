/** 路上的事 on the screen: what it is, how far one is, how long is left. */
import {ivory,gold,pale,jade,serif,ui,number,trim,vert,timer} from './base.js'
import {heroes} from '../core.js'
import {WAYS,wayOf} from '../ways.js'
import {waits} from './versus.js'
import {lozenge,glowAt,px} from '../ink.js'
/** [what to do now, done, of how many] */
const now=w=>w.kind==='moth'?[w.dig?'它停在这里，挖开看看':WAYS.moth.tip,Math.min(w.i,w.n),w.n]
 :w.kind==='bells'?[w.listen?w.on?'仔细听……':'走近去听':'照着刚才的顺序敲',w.step,w.len]
 :w.kind==='star'?[WAYS.star.tip,w.got,8]:w.kind==='voice'&&w.turned?['打倒自己的影子']:w.job?[w.todo,w.n,w.of]:[WAYS[w.kind].tip]
export function wayHud(v,f){
 const w=f.way,p=!!v.app.pad,g=v.g
 if(f.boss||f.duel||f.hush||f.me.dead||f.marks?.offer||f.rush&&!w.job)return
 const l=v.safeL+28,r=v.W-v.safeR-28,x=p?(l+400+r-216-(v.app.online?4:3)*82-46)/2:v.W/2
 let y=(p?f.prep?214:28:20)+(waits(f)?p?66:42:0)+(f.surge||f.guest?p?66:42:0)
 if(w.kind){
  const q=wayOf(w.kind),t=v.time
  if(v.wayId!==w.id){v.wayId=w.id;v.wayFrom=t}
  const k=px((t-v.wayFrom)/.35),[say,n,of]=now(w),friend=w.kind==='friend'
  const W=friend?p?330:236:p?476:352,H=friend?p?52:36:p?86:60
  g.save();g.globalAlpha=k;g.translate(0,-14*(1-k)*(1-k))
  g.save();g.shadowColor='#000a';g.shadowBlur=14;trim(g,x-W/2,y,W,H,q.c+'b8',vert(g,y,H,'#241c19f2','#100e13f2'),p?8:6,1.4);g.restore()
  glowAt(g,q.c,x-W/2+(p?24:18),y+(friend?H/2:p?27:19),p?26:18,.5);lozenge(g,x-W/2+(p?24:18),y+(friend?H/2:p?27:19),p?8:6,'#fff3d6',q.c)
  const tx=x-W/2+(p?44:34),ty=y+(friend?H/2:p?27:19),end=w.far||timer(w.left)
  v.text(friend?q.name+' · '+heroes[w.hero-1].name:q.name,tx,ty,p?24:16.5,gold,'left',serif,600,1,friend?W-(p?120:84):W*.5,true)
  if(of)for(let i=0;i<of;i++)lozenge(g,x+W/2-(p?104:66)-(of-1-i)*(p?17:12.5),ty,p?6.4:4.8,i<n?'#fff3d6':'#8a8072',i<n?q.c:'#15131a')
  if(w.job?w.far||w.left:!(w.kind==='voice'&&!w.turned))v.text(end,x+W/2-(p?18:14),ty,p?21:14.5,w.left<8&&!w.far?'#ff9a7a':pale,'right',number,600,0,80,true)
  if(!friend){
   v.text(say,tx,y+(p?62:43),p?20:13.8,ivory,'left',ui,500,.2,W-(p?64:48),true)
   if(w.kind==='rescue'||w.lit){const X=x+W/2-(p?198:134),L=p?96:72;v.rect(X,ty-4,L,8,'#0b0a0e');v.rect(X+1,ty-3,(L-2)*w.hp,6,w.hp>.45?'#ffc766':'#ff6b4a')}
   v.action('way',q.name,x-W/2,y,W,H,()=>v.app.follow('way'))
  }
  g.restore();y+=H+(p?20:15)
 }else v.wayId=null
 // The first few times a sentence is near: what the arc round the feet means.
 if(w.hush&&!w.hush.text&&!w.kind){
  v.hushSeen??=+v.app.vault.get('hushTip')||0
  if(!v.hushOn){v.hushOn=true;v.hushFrom=v.time;if(v.hushSeen<4)v.app.vault.put('hushTip',++v.hushSeen)}
  const a=v.hushSeen<=3||v.hushSeen===4&&v.time-v.hushFrom<9?Math.min(1,(v.time-v.hushFrom)*3,(9-v.time+v.hushFrom)*1.5):0
  if(a>0){g.save();g.globalAlpha=a;v.text('附近有一句没说完的话  ·  朝脚边亮起的弧线走',x,y+(p?20:14),p?23:15.6,'#dbe8ff','center',ui,500,.4,p?640:460,true);g.restore();y+=p?40:28}
 }else if(!w.hush)v.hushOn=false
 if(w.oil)v.text('磨刀油 · 伤害 +8%  '+timer(w.oil),x,y+(p?12:9),p?19:13.6,w.oil<30?'#ff9a7a':jade,'center',ui,500,.2,320,true)
}
