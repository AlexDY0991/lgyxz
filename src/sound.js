import {Soundtrack} from './soundtrack.js'
import {manner} from './core.js'
/* Start on the first user gesture. Synthesized effects and offline fallback. */
// Eight-bar phrases in D. Rests leave space for player actions and chat.
const scores={
 port:{beat:.86,bass:[0,5,7,3,5,0,-2,0],top:[19,22,24,26,22,19,17,null,15,19,22,17,14,17,12,null]},
 wild:{beat:.77,bass:[0,-2,-5,-4,0,3,-2,-5],top:[19,null,17,14,12,14,19,null,24,22,19,15,17,null,14,12]},
 depth:{beat:.94,bass:[0,0,1,-2,-5,-5,-4,-2],top:[12,null,13,null,19,17,null,null,15,null,13,12,10,null,7,null]},
 // The islands rock like a boat, the snow leaves long gaps, the desert walks.
 isles:{beat:.82,bass:[0,0,5,3,-2,0,3,-4],top:[12,15,19,null,17,15,12,null,20,19,15,null,14,15,10,null]},
 snow:{beat:1.02,bass:[0,-4,0,3,-4,-2,0,-5],top:[24,null,null,22,null,19,null,null,20,null,null,19,null,15,null,null]},
 dune:{beat:.7,bass:[0,0,1,0,-2,-2,1,0],top:[12,13,16,13,12,null,10,null,17,16,13,16,12,null,13,null]},
 boss:{beat:.52,bass:[0,0,-2,1,0,-5,-4,-2],top:[12,19,15,14,10,17,13,20,12,24,22,17,20,15,17,14]}
}
const lands={P3:'isles',S3:'isles',M3:'isles',M4:'isles',P4:'snow',S4:'snow',M5:'snow',P5:'dune',S5:'dune',M6:'dune'}
const note=n=>73.416*2**(n/12)
export class Bells {
 constructor(){this.active=false;this.gates={};this.bar=0}
 enable(ok){
  this.active=ok
  if(!ok){this.tracks?.silence();if(this.ctx){this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.03);this.ctx.suspend().catch(()=>{})}return}
  try{
   if(!this.ctx){
    const c=this.ctx=new AudioContext(),master=this.master=c.createGain(),peak=c.createDynamicsCompressor()
    peak.threshold.value=-14;peak.knee.value=9;peak.ratio.value=7
    master.connect(peak);peak.connect(c.destination)
    this.bus=c.createGain();this.bus.connect(master)
    this.tracks=new Soundtrack(c,master)
    const verb=c.createConvolver(),decay=c.createBuffer(2,c.sampleRate*2,c.sampleRate)
    for(let n=0;n<2;n++){
     let x=decay.getChannelData(n)
     for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,4.7)
    }
    verb.buffer=decay;const ratio=c.createGain();ratio.gain.value=.32
    this.bus.connect(verb);verb.connect(ratio);ratio.connect(master)
    this.buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
    const samples=this.buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   }
   const now=this.ctx.currentTime
   this.master.gain.cancelScheduledValues(now)
   this.master.gain.setTargetAtTime(.29,now,.04)
   this.ctx.resume().catch(()=>{});this.next=now;this.gates={}
  }catch{this.active=false}
 }
 voice(freq,sec,power=.07,at=0,type='sine',end=freq,attack=.012){
  if(!this.active||!this.ctx)return
  const c=this.ctx,t=c.currentTime+at,v=c.createGain(),noise=type==='wind'
  let a=noise?c.createBufferSource():c.createOscillator()
  if(noise){
   a.buffer=this.buffer;a.loop=true
   const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=1.65;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(end,t+sec)
   a.connect(f);f.connect(v)
  }else{
   a.type=type;a.frequency.setValueAtTime(freq,t);a.frequency.exponentialRampToValueAtTime(end,t+sec)
   a.connect(v)
  }
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(power,t+attack)
  v.gain.exponentialRampToValueAtTime(.0001,t+sec)
  v.connect(this.bus);a.start(t);a.stop(t+sec+.01)
 }
 chime(hz,vol=.038,t=0){
  for(const [f,a] of [[1,1],[2.01,.31],[3.14,.16],[4.28,.095]])this.voice(hz*f,2.8/f**.48,a*vol,t)
 }
 // Keep sustained attacks short and separate from the skill and damage gates.
 // Each nearby group shares a budget, so allies never mask the player's cue.
 basicCue(id,amount,e,self){
  const hit=id==='hit',key=(self?'own':'near')+(hit?'Impact':'Swing')
  const now=this.ctx.currentTime
  if(this.gates[key]>now)return
  this.gates[key]=now+(self?.07:.15)
  const hero=manner(e.basic),ice=hero===8,bow=hero===2||hero===9
  const fist=hero===3,blade=hero===1||hero===11||hero===12
  const weight=e.heavy||e.crit
  const level=amount*(self?1.3:.46)*(weight?1.22:1)
  const pitch=(.93+Math.random()*.14)*(weight?.86:1)
  const air=(from,to,sec,volume,attack,delay=0)=>
   this.voice(from*pitch,sec,volume*level,delay,'wind',to*pitch,attack)
  const ring=(hz,sec,volume,delay=0)=>
   this.voice(hz*pitch,sec,volume*level,delay,'sine',hz*pitch*.99,.002)
  if(hit){
   // Contact, then a small material detail. No ascending whistle on crits.
   air(fist?690:1120,260,.124,.19,.003)
   // Weighty blows land in the chest: a short drop under the contact.
   if(weight)this.voice(e.heavy?118:96,e.heavy?.26:.19,(e.heavy?.17:.1)*level,.004,'sine',41,.004)
   this.voice((fist?169:207)*pitch,weight?.185:.135,((blade||fist)?.094:.063)*level,.005,'sine',76*pitch,.004)
   if(ice){
    air(2680,1140,.067,.076,.002)
    ring(891,.115,.018,.004)
    ring(1384,.078,.011,.018+Math.random()*.013)
   }else if(blade)ring(hero===12?721:489,.158,.024,.006)
   else if(bow)air(2180,790,.066,.074,.002,.012)
   return
  }
  if(id==='slash'){
   air(fist?640:1260,215,weight?.255:.187,.22,.03)
   if(blade)air(2240,640,.114,.059,.013,.012)
  }else if(ice){
   // Frost gathers in a breath, followed by a brief ice crack.
   air(465,1280,.19,.165,.031)
   air(1930,670,.122,.089,.009,.024)
   ring(357,.154,.027,.011)
   ring(664,.144,.018,.026)
  }else if(bow){
   air(1840,455,.155,.123,.009)
   ring(328,.127,.051,.004)
   ring(653,.075,.016,.009)
  }else{
   air(hero===13?1100:762,308,.21,.178,.027)
   ring(hero===7?392:hero===13?587:330,.18,.03,.016)
  }
 }
 /** 绝活: what each burst sounds like; a small bell when the vessel is full. */
 knackCue(e,amount,self){
  const k=amount*(self?1:.4),v=(hz,d,p,at=0,type='sine',end=hz,attack)=>this.voice(hz,d,p*k,at,type,end,attack),c=(hz,p,at=0)=>this.chime(hz,p*k,at)
  switch(e.key){
  case 'full':if(self){c(659,.05);c(988,.045,.09)}break
  case 'way':c(587,.05);c(880,.04,.12);break
  case 'wayMoth':c(1047+90*(e.i||0),.035);c(1568,.02,.07);break
  case 'wayCoins':[1760,2093,2349].forEach((h,i)=>c(h,.03,i*.05));break
  case 'wayBell':c([392,523,698][e.i||0],.13);c([784,1047,1397][e.i||0],.05,.01);break
  case 'wayCatch':c([523,587,659,698,784,880,988,1047][(e.i||1)-1]||1047,.09);c(1568,.03,.06);break
  case 'wayMiss':v(300,.2,.05,0,'sine',180);break
  case 'wayWord':[440,554,659,880].forEach((h,i)=>c(h,.055,i*.16));v(900,1.2,.05,0,'wind',2200,.4);break
  case 'beat':if(self)c([392,440,523,587][e.note%4||0],.07);break
  case 'note':if(self)c([523,659,784][e.i||0],.06);break
  case 'freeze':v(2600,.16,.12,0,'wind',1100);c(1760,.018);break
  case 'H01K':v(104,1.05,.16,0,'sawtooth',46,.05);v(156,.8,.07,.03,'sawtooth',62,.05);v(520,1,.34,0,'wind',150,.05);v(62,.8,.22,.12,'sine',34);break
  case 'H01G':c(196,.13);c(392,.08);v(1900,.2,.22,0,'wind',500);v(110,.4,.18,0,'sawtooth',60);break
  case 'H07K':c([659,784,988][e.i||0],.034);break
  case 'H07F':[392,523,659,784].forEach((h,i)=>c(h,.06,i*.05));v(90,.5,.16,0,'sine',48);break
  case 'H08K':v(3100,.28,.2,0,'wind',900,.003);c(1568,.03);c(2093,.02,.04);v(150,.2,.1,0,'triangle',60);break
  case 'H08S':v(3400,.12,.1,0,'wind',1500,.003);break
  case 'H09K':c(784,.06);c(1175,.05,.03);v(2400,.7,.2,0,'wind',420,.01);v(130,.5,.16,0,'sine',52);break
  case 'H10K':[[523,440,349],[392,494,587],[523,659,784]][e.song||0].forEach((h,i)=>c(h,.07,i*.11));if(!e.song)v(420,1.1,.24,.1,'wind',130,.15);break
  case 'H11K':v(120,.5,.2,0,'sine',44,.004);v(900,.7,.18,0,'wind',260);c(330,.06,.03);break
  case 'H12K':v(74,.9,.3,0,'sine',28,.004);v(620,.9,.42,0,'wind',90,.004);v(170,.35,.12,0,'sawtooth',48,.004);break
  case 'H13K':v(1300+130*(e.i||0),.24,.05,0,'wind',700);c(880+90*(e.i||0),.016,.02);break
  }
 }
 cue(id,amount=1,e={},self=false){
  if(!this.active||!this.ctx||e.silent)return
  if(id==='knack')return this.knackCue(e,amount,self)
  // 数钟: the strokes count up in pitch, the thirteenth falls.
  // 连斩: each cut is the next note up, the tenth rings the bell (swarm.js).
  // A boss steps forward, turns, falls: a low bell, a cracked one, the whole tower.
  if(id==='beat'){
   const v=(hz,d,p,at=0,type='sine',end=hz)=>this.voice(hz,d,p,at,type,end)
   if(e.beat==='meet'){this.chime(65.4,.15);this.chime(98,.07,.02);v(52,1.5,.2,0,'sine',34);v(300,1.7,.12,.05,'wind',90);this.chime(65.4,.1,1.05)}
   else if(e.beat==='turn'){this.chime(87.3,.12);this.chime(92.5,.1,.01);v(700,1.1,.2,0,'wind',90)}
   else{v(46,2.2,.26,0,'sine',28);this.chime(65.4,.17,.05);this.chime(130.8,.09,.07);this.chime(196,.07,.9);this.chime(261.6,.06,1.35);this.chime(392,.05,1.8)}
   return
  }
  if(e.peal){this.chime(196,.1*amount);this.chime(293.66,.06*amount,.02);this.chime(98,.12*amount,.01);return}
  if(e.note!=null&&self){
   const t=this.ctx.currentTime
   if(this.gates.note>t)return
   this.gates.note=t+.045
   this.chime(392*2**([0,2,4,7,9,12,14,16,19,21][e.note%10]/12),.034*amount);this.voice(2100,.09,.07*amount,0,'wind',700);return
  }
  if(e.toll){this.chime(e.toll>12?73:98+e.toll*3.4,e.toll>12?.15:.085);return}
  if(self&&id==='cast')this.tracks.cast(e)
  if(this.ranged?.(this,id,amount,e,self))return
  if(e.basic&&(id==='slash'||id==='bolt'||id==='hit'))return this.basicCue(id,amount,e,self)
  const c=this.ctx,t=c.currentTime
  const gate=e.heavy||e.crit||e.rare?id+'!':id
  if(this.gates[gate]>t)return
  this.gates[gate]=t+(id==='hit'?.066:.11)
  const v=(hz,d,p,start=0,type,end,attack)=>this.voice(hz,d,p*amount,start,type,end,attack)
  if(id==='loot'&&e.rare){
   v(1280,.45,.043,0,'sine',1270)
   v(2596,.29,.018,.013,'sine',2580)
   return
  }
  const hero=manner(e.hero||e.basic)
  if(id==='cast'||id==='bolt'){
   if(hero===2||hero===9){
    v(hero===2?410:550,.17,.053,0,'triangle',135)
    v(3510,.26,.17,.015,'wind',570);return
   }
   if(hero===7||hero===13){
    const pitch=hero===7?293.66:880
    this.chime(pitch,.046*amount);this.chime(pitch*1.5,.027*amount,.078);return
   }
   if(hero===4||hero===8||hero===10){
    v(310,.58,.14,0,'wind',hero===8?4050:1460,.09)
    v(hero===8?1318:587,.74,.048,.036,'sine',hero===8?1976:880,.036);return
   }
   if(id==='cast'&&(hero===1||hero===11)&&/[WX]$/.test(e.key)){
    v(175,.36,.17,0,'triangle',75)
    v(1090,.68,.065,.008,'sine',1072);v(2280,.35,.026,.016,'sine',2196);return
   }
  }
  switch(id){
   case 'tap':v(540,.16,.038,0,'triangle',364);v(1680,.08,.061,0,'wind',940);break
   case 'loot':case 'heal':case 'shine':this.chime(id==='heal'?554:659,.036);this.chime(831,.022,.105);break
   case 'ward':case 'cast':case 'wings':v(188,.52,.044,0,'triangle',510);v(240,.42,.19,0,'wind',2700);break
   case 'rise':case 'victory':for(const [i,h] of [147,220,293.66,440,523.25,587.32].entries())this.chime(h,.071,i*.144);break
   case 'ping':this.chime(988,.04);break
   case 'click':v(711,.1,.014,0,'triangle',480);break
   case 'slash':
    v(e.heavy?811:1510,e.heavy?.42:.24,.21,0,'wind',190,.04)
    if(hero===3)v(131,.18,.12,.035,'sine',49)
    else v(hero===12?1280:944,.31,.033,.018,'triangle',462)
    break
   case 'bolt':case 'rush':case 'wave':v(id==='rush'?711:1490,.29,.216,0,'wind',315,.05);break
   case 'hit':
    if(e.heavy||e.crit){
     v(143,.44,.27,0,'sine',38);v(714,.26,.23,0,'wind',66)
     if(e.crit)v(1780,.59,.058,.022,'sine',1237)
    }
    v(137+Math.random()*44,.171,.13,0,'sine',53);v(2403,.135,.16,0,'wind',341);break
   case 'death':
    if(self){
     // Your own kill: a dull thud, then the shell falling apart.
     v(e.big?92:128,e.big?.95:.3,e.big?.34:.2,0,'sine',e.big?27:44,.004)
     v(e.big?900:1500,e.big?.8:.34,e.big?.3:.17,.02,'wind',e.big?50:190,.008)
     v(e.big?392:740,.42,.03,.05,'triangle',e.big?196:370);break
    }
   case 'shatter':case 'break':case 'burst':case 'meteor':case 'nova':case 'firework':
    v(173,.48,.19,0,'sine',40);v(1340,.54,.31,0,'wind',53);v(2700,.27,.087,.031,'wind',110);break
   case 'walk':v(495,.151,.072,0,'wind',190);v(103,.113,.033,0,'triangle',81);break
  }
 }
 tick(f,paused,zone,ui){
  if(!this.active||!this.ctx||this.ctx.state!=='running')return
  const recorded=ui&&this.tracks.update(ui,f,zone)
  if(paused||!f?.me)return
  const t=this.ctx.currentTime
  if(f.me.speed>8&&!f.me.dead&&!(this.walk>t)){
   this.walk=t+Math.max(.22,Math.min(.47,21.2/f.me.speed))
   this.cue('walk',.78)
   if(f.me.kind===1||f.me.kind===11)this.voice(2020,.17,.024,.037,'wind',880)
  }
  if(recorded)return
  const name=f.boss?'boss':f.zone===8?'port':lands[zone?.region]||(zone?.dungeon?'depth':'wild')
  if(name!==this.theme){
   this.theme=name;this.bar=0;this.next=t
  }
  // Schedule a single beat ahead. Drop missed beats after a suspended tab.
  if(t+.07<this.next)return
  const {beat,bass,top}=scores[name],i=this.bar%32,b=i>>2,j=i%4
  const at=Math.max(0,this.next-t),root=note(bass[b]),boss=name==='boss'
  this.next=t+at+beat;this.bar++
  if(!j){
   this.voice(root,beat*5,.083,at,'triangle',root*.998,beat*.52)
   this.voice(root*1.5,beat*5,.066,at,'sine',root*1.503,beat*.62)
   this.voice(zone?.mood==='sea'?1060:name==='snow'?1500:name==='dune'?620:380,beat*5,.047,at,'wind',boss?130:708,beat*1.2)
  }
  const line=top[i>>1]
  if(!(j%2)&&line!=null){
   const pitch=note(line+12)
   this.voice(pitch,beat*2.7,.043,at,'sine',pitch*1.002,.095)
   this.voice(pitch*2.006,beat*1.35,.012,at,'triangle',pitch*2,.059)
   if(name==='port'||i%8===0)this.chime(pitch,.019,at)
  }
  if(boss||zone?.dungeon&&j===0){
   this.voice(j?112:154,.43,j?.075:.15,at,'sine',39)
   if(j===3)this.voice(590,.22,.076,at+beat*.5,'wind',150)
  }else if(!zone?.dungeon&&name!=='port'&&j===3)this.voice(root*3,.87,.025,at,'triangle',root*3.003)
 }
}
