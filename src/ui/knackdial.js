/** 绝活 on the screen: how full it is, and what the next skill will do. */
import {ivory,gold,serif,ui,trim} from './base.js'
import {tr} from '../tongue.js'
import {heroes} from '../core.js'
import {KNACKS,SONGS,onBeat} from '../knacks.js'
import {glowAt,arc,lozenge,px,shade,sin} from '../ink.js'
// The phone's automatic tip shares the gap between the stick and potions.
// The full reference stays available on tap, even after the first encounter.
export const firstHint={
 1:'举盾攒满三颗龙魂，再用伤害技能放龙。',
 7:'光圈合拢时放招，踩准四次全队加速。',
 8:'命中小怪三次冻结，再打一下碎冰。',
 9:'在五米外普攻，攒满五道晨光再放招。',
 10:'前三招各唱一次，最后一音决定效果。',
 11:'命中或挨打攒花瓣，满五瓣普攻回血。',
 12:'连续命中升温，刀热满后放伤害技能。',
 13:'打带蝶印的敌人，攒满六只月蛾再放招。'
}
const NOTE=['#ff9fc8','#8fd8ff','#a6f3c4']
/** Which of the first three places would let it go now. */
const spends=(h,key,i,me)=>h===10?!(me.notes>>i&1):h===7||!['H01W','H09E','H13E','B02'].includes(key)
export function knackHud(v,f){
 const me=f.me,h=me.kind||me.model,K=KNACKS[h]
 if(!K||f.duel||f.hush||me.dead||f.zone===8)return
 const g=v.g,p=!!v.app.pad,c=heroes[h-1].color,n=me.knack||0,full=K.max&&n>=K.max,at=v.slotAt,t=v.time
 if(v.bustOf!==h){v.bustOf=h;v.media.load(([2,3,4].includes(+h)?'hero':'bust')+h)}
 const x=p?v.W/2-118:at[0],y=p?v.H-(v.safeBottom||0)-34:at[1]-52,z=p?21:14.6
 // The places that would spend it burn at the edge.
 const beat=h===7&&onBeat(f.t),live=full&&h!==7&&h!==11||beat||h===10&&n===2
 if(live&&at)for(let i=0;i<3;i++){
  const key=me.book[i];if(me.cd[key]>f.t||!spends(h,key,i,me))continue
  const s=h===10?NOTE[i]:c,k=.65+.35*sin(t*7)
  g.save();g.globalCompositeOperation='lighter'
  if(p){const [X,Y,r]=at[i];g.translate(X,Y);arc(g,r+5,shade(s,k),4);glowAt(g,s,0,0,r*1.5,.3*k)}
  else{const X=at[0]+i*at[2];trim(g,X-3,at[1]-3,at[3]+6,at[3]+6,shade(s,k),null,5,2.4);glowAt(g,s,X+at[3]/2,at[1]+at[3]/2,at[3]*.95,.3*k)}
  g.restore()
 }
 g.save();g.font=v.canvasFont(z,serif,600);const wide=g.measureText(tr(K.name)).width;g.restore()
 v.text(K.name,x,y,z,full?gold:ivory,'left',serif,600,1,170,true);const x0=x+Math.min(170,wide)+(p?20:15)
 v.action('knack',K.name,x-6,y-(p?29:15),p?250:210,p?58:30,()=>{v.knackTip=!v.knackTip},p?null:{title:K.name,line:heroes[h-1].name+' · 绝活',detail:K.text})
 let end=x0
 if(K.max===100){
  const w=p?120:96;v.rect(x0-1,y-4,w+2,8,'#0b0a0ecc');const q=g.createLinearGradient(x0,0,x0+w,0);q.addColorStop(0,'#8f2a10');q.addColorStop(.6,'#ff7a2a');q.addColorStop(1,'#ffe08a')
  g.save();g.fillStyle=q;g.fillRect(x0,y-3,w*n/100,6);g.restore();if(full)glowAt(g,c,x0+w/2,y,w*.6,.35+.2*sin(t*9),14);end=x0+w+12
 }else if(K.max){
  const s=p?19:14.5;for(let i=0;i<K.max;i++){const X=x0+6+i*s,on=h===10?me.notes>>i&1:i<n,cc=h===10?NOTE[i]:c;if(on)glowAt(g,cc,X,y,s*.95,full?.55+.25*sin(t*8+i):.4);lozenge(g,X,y,p?8:6,on?'#fff6dc':'#8a8072',on?cc:'#14121acc')}
  end=x0+K.max*s+10
 }
 const left=h===10&&n===2?[0,1,2].find(i=>!(me.notes>>i&1)):-1
 const say=left>=0?'再唱一个 · '+SONGS[left]:full?(h===11?'下一击 · ':'下一招 · ')+K.burst:''
 if(say)v.text(say,end,y,z,left>=0?NOTE[left]:gold,'left',ui,600,.4,p?200:170,true)
 // The first time this hero has anything to show, say how it works.
 const seen='knack'+h
 if(!v.knackSeen?.[h]){(v.knackSeen??={})[h]=v.app.vault.get(seen)?1:2;if(v.knackSeen[h]===2)v.knackFrom=0}
 if(v.knackSeen[h]===2&&!f.boss&&(n>0||h===8||h===7)&&f.units.some(u=>u.foe&&u.aggressive)){v.knackSeen[h]=1;v.app.vault.put(seen,1);v.knackFrom=t}
 // It waits for the line at the foot of the screen, and stands above one that comes while it is open.
 if(v.notes.length&&v.knackFrom&&t-v.knackFrom<12)v.knackFrom+=t-(v.knackAt??t)
 v.knackAt=t;if(v.notes.length&&!v.knackTip)return
 const age=v.knackFrom?t-v.knackFrom:99
 if(!v.knackTip&&age>12||f.marks?.offer)return
 if(p&&!v.knackTip&&firstHint[h]){
  if(v.app.pad.cast||v.card)return
  const left=(v.safeL||0)+364,right=at[5][0]-at[5][2]-18
  const width=Math.min(580,right-left)
  if(width<260)return
  const bx=Math.max(left,Math.min(v.W/2-width/2,right-width))
  const size=24,rows=v.lines(firstHint[h],width-78,size,ui,500)
  const bh=Math.max(72,rows.length*31+22),by=y-34-bh
  const alpha=px(age/.32)*px((12-age)/.45)
  if(alpha>.25)v.action('knackHint',K.name,bx,by,width,bh,()=>{v.knackTip=true})
  g.save();g.globalAlpha=alpha
  trim(g,bx,by,width,bh,shade(c,.73),'#10131be8',10,1.6)
  const mid=by+bh/2
  lozenge(g,bx+22,mid,7,gold,shade(c,.9))
  rows.forEach((s,i)=>v.text(s,bx+41,mid+(i-(rows.length-1)/2)*31,size,ivory,'left',ui,500,0,width-78,true))
  g.strokeStyle=gold;g.lineWidth=3;g.beginPath()
  g.moveTo(bx+width-25,mid-8);g.lineTo(bx+width-17,mid);g.lineTo(bx+width-25,mid+8);g.stroke()
  g.restore()
  return
 }
 const w=p?620:436,size=p?22:15.6,lh=p?31:23,rows=v.lines(K.text,w-40,size,ui,400),bh=rows.length*lh+(p?62:50),bx=p?v.W/2-w/2:x-8,by=Math.min(p?v.H*.725:v.H-184,v.notes.length?v.H-157-(v.risen||0):1e4)-bh,a=v.knackTip?1:px(age/.4)*px((12-age)/.6)
 if(p&&v.knackTip)v.action('knackClose',K.name,bx,by,w,bh,()=>{v.knackTip=false;v.knackFrom=0})
 g.save();g.globalAlpha=a;trim(g,bx,by,w,bh,shade(c,.75),'#100e15ee',9,1.5)
 v.text(heroes[h-1].name+'的绝活 · '+K.name,bx+20,by+(p?26:21),p?24:17,gold,'left',serif,600,1,w-40,true)
 rows.forEach((s,i)=>v.text(s,bx+20,by+(p?60:46)+i*lh,size,ivory,'left',ui,400,0,w-40));g.restore()
}
