// Short, non-musical Foley. Render a voice once per surface and reuse its
// mono buffer. A volley costs one source + gain per audible release/impact.
import {manner} from './core.js'
const rate=24000,turn=2*Math.PI
const kinds={2:'reed',9:'bow',4:'spray',8:'ice',7:'wire',10:'foam',13:'wing'}
const bank=new WeakMap()
export function timbre(e){
 const hero=manner(e.basic||e.hero||Number(e.key?.match(/^H(\d\d)/)?.[1]))
 if((hero===9||hero===2)&&e.key&&/[WER]$/.test(e.key)&&e.key!=='H02R')return hero===9?'sun':'spray'
 return kinds[hero]
}
export function renderEffect(kind,impact=false){
 let state=9329+kind.charCodeAt(0)*19+Number(impact)
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const y=new Float32Array(Math.round(rate*(impact?.36:.5)))
 function layer(at,len,sample){
  const n=Math.min(Math.ceil(rate*len),y.length-Math.floor(at*rate)),start=Math.floor(at*rate)
  for(let i=0;i<n;i++)y[start+i]+=sample(i/rate,i/n)*Math.min(1,(n-i)/96)
 }
 // A moving resonant band in turbulent air. Pole radii stay below one.
 function air(at,len,from,to,q,level,peak){
  let a=0,b=0,last=0
  layer(at,len,(t,u)=>{
   const w=turn*(from+(to-from)*u)/rate,r=Math.exp(-w/(2*q))
   const noise=random()*2-1,h=(noise-last)*(1-r)+2*r*Math.cos(w)*a-r*r*b
   last=noise;b=a;a=h
   return h*level*Math.min(1,u/peak)*((1-u)/(1-peak))**2
  })
 }
 function mode(at,f,fall,level,bend=0){
  layer(at,fall*6,t=>level*Math.sin(turn*f*(t+bend*.024*(1-Math.exp(-t/.024))))*Math.exp(-t/fall)*Math.min(t*1400,1))
 }
 // Lossy travelling wave. Each round trip filters out the upper partials.
 function pluck(hz,loss,gain){
  const n=Math.round(rate/hz),loop=new Float32Array(n)
  let mean=0
  for(let i=0;i<n;i++){loop[i]=random()*2-1;mean+=loop[i]/n}
  for(let i=0;i<n;i++)loop[i]-=mean
  let i=0,last=0
  layer(.002,.35,t=>{
   const x=loop[i]
   loop[i]=loss*(.58*x+.42*last);last=x;i=(i+1)%n
   return x*gain*Math.min(t*900,1)*Math.exp(-t*8)
  })
 }
 const arrow=kind==='bow'||kind==='reed'
 if(impact){
  air(0,.18,920,260,1.1,arrow?.64:.39,.043)
  mode(.001,95,.031,arrow?.19:.092,.76)
 }
 if(arrow){
  const slim=kind==='reed'
  if(impact){
   // Shaft seating in a target, followed by a very short wood rattle.
   air(0,.041,2440,620,1.6,.57,.035)
   mode(.004,slim?414:333,.026,.13,.22)
   air(.022,.09,630,208,2.7,.28,.048)
  }else{
   pluck(slim?212:163,.925,.16)
   mode(.002,slim?246:181,.031,.21,.32)
   mode(.006,slim?432:374,.021,.07,-.08)
   air(0,.042,2210,1050,1.3,.22,.06)
   air(.009,.29,slim?1680:1260,395,1.6,.52,.24)
   air(.028,.22,2930,910,3.1,.19,.31)
  }
 }else if(kind==='ice'){
  if(!impact)air(0,.37,510,1630,1.25,.56,.23)
  // Irregular splinters with short, inharmonic resonances.
  for(let j=0;j<(impact?7:4);j++){
   const at=(impact?.001:.011)+j*(impact?.024:.043)+random()*.009
   const f=1270+random()*1730
   air(at,.026,f,840,2,.24,.06)
   mode(at,f,.019+random()*.035,.052*(1-j*.048),-.022)
   mode(at,f*.59,.03,.015)
  }
  mode(.048,impact?1136:716,.089,.043,-.006)
 }else if(kind==='spray'||kind==='foam'){
  const deep=kind==='foam'
  air(0,impact?.29:.48,deep?287:483,deep?710:1090,1,.65,.24)
  air(.018,.28,1650,483,1.3,.16,.39)
  for(let j=0;j<(deep?14:8);j++){
   const f=(deep?235:528)*(1+random()*1.93)
   mode(.014+random()*.17,f,.013+random()*.017,.062,-.29)
  }
 }else if(kind==='wire'){
  if(!impact)pluck(254,.968,.15)
  air(.004,.22,1370,431,1.84,.32,.13)
  mode(.014,impact?482:743,.058,.059,-.022)
 }else{
  const moth=kind==='wing'
  for(let j=0;j<(moth?3:1);j++)air(j*.068,.17,1210,462,1.38,.47,.13)
  mode(.008,moth?1097:592,.083,.066,-.035)
  mode(.021,moth?1621:1245,.048,.033)
 }
 // Normalise the short-term loudness, with a soft ceiling on transients.
 // Roll off the short hiss of individual grains on small speakers.
 let lo=0,mid=0
 for(let i=0;i<y.length;i++){
  lo+=.57*(y[i]-lo);mid+=.68*(lo-mid);y[i]=mid
 }
 let peak=0,energy=0
 for(const x of y){energy+=x*x;peak=Math.max(peak,Math.abs(x))}
 const gain=Math.min(.88/peak,.065/Math.sqrt(energy/y.length))
 for(let i=0;i<y.length;i++)y[i]=Math.tanh(y[i]*gain)
 return y
}

export function rangedCue(b,id,amount,e,self){
 if(!['cast','bolt','wave','nova','burst','hit'].includes(id)||e.mob)return false
 const kind=timbre(e)
 if(!kind||!b.active||e.silent||!amount)return false
 const impact=id==='hit'||id==='burst'||id==='nova'
 const c=b.ctx,now=c.currentTime,g=b.gates
 // A ricochet is not another pluck. Only the new target gets a soft tap.
 const echo=e.key==='H07Q'
 if(echo&&id==='bolt')return true
 // The same cast may emit a bolt, then a burst plus multiple damage events.
 // Prefer one composite articulation and reserve a separate lane for self.
 const group=(self?'mine':'near')+(impact?'Land':'Fire')
 if(g[group]>now)return true
 g[group]=now+(self?(impact?.086:.098):.17)
 let cache=bank.get(c)
 if(!cache){cache=new Map();bank.set(c,cache)}
 const key=kind+Number(impact)
 if(!cache.has(key)){
  const data=renderEffect(kind,impact),buffer=c.createBuffer(1,data.length,rate)
  buffer.getChannelData(0).set(data);cache.set(key,buffer)
 }
 const voice=c.createBufferSource(),gain=c.createGain()
 voice.buffer=cache.get(key)
 voice.playbackRate.value=.961+Math.random()*.078
 const bounce=echo&&impact?.52:e.key==='H13P'?.56:1
 gain.gain.value=bounce*amount*(self?.49:.16)*(e.basic?.65:1)*(e.crit||e.heavy?1.12:1)
 voice.connect(gain);gain.connect(b.bus);voice.start(now)
 return true
}
