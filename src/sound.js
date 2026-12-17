/* All sound is synthesized at runtime. The engine stays dormant until the
 * player explicitly enables sound. No audio element, sample URL or autoplay. */
const tones=[0,7,12,14,15,19,22,24,26,27]
export class Bells {
 constructor(){this.active=false;this.gates={};this.bar=0}
 enable(ok){
  this.active=ok
  if(!ok){if(this.ctx){this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.03);this.ctx.suspend().catch(()=>{})}return}
  try{
   if(!this.ctx){
    const c=this.ctx=new AudioContext(),master=this.master=c.createGain(),peak=c.createDynamicsCompressor()
    peak.threshold.value=-14;peak.knee.value=9;peak.ratio.value=7
    master.connect(peak);peak.connect(c.destination)
    this.bus=c.createGain();this.bus.connect(master)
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
   this.ctx.resume().catch(()=>{});this.master.gain.value=.29;this.next=this.ctx.currentTime;this.gates={}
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
 cue(id,amount=1){
  if(!this.active||!this.ctx)return
  const c=this.ctx,t=c.currentTime
  if(this.gates[id]>t)return
  this.gates[id]=t+(id==='hit'?.066:.11)
  const v=(hz,d,p,start=0,type,end,attack)=>this.voice(hz,d,p*amount,start,type,end,attack)
  switch(id){
   case 'tap':v(540,.16,.038,0,'triangle',364);v(1680,.08,.061,0,'wind',940);break
   case 'loot':case 'heal':case 'shine':this.chime(id==='heal'?554:659,.036);this.chime(831,.022,.105);break
   case 'ward':case 'cast':case 'wings':v(188,.52,.044,0,'triangle',510);v(240,.42,.19,0,'wind',2700);break
   case 'rise':case 'victory':for(const [i,h] of [147,220,293.66,440,523.25,587.32].entries())this.chime(h,.071,i*.144);break
   case 'ping':this.chime(988,.04);break
   case 'click':v(711,.1,.014,0,'triangle',480);break
   case 'slash':case 'bolt':case 'rush':case 'wave':v(id==='rush'?711:1490,.29,.216,0,'wind',315,.05);break
   case 'hit':v(137+Math.random()*44,.171,.13,0,'sine',53);v(2403,.135,.16,0,'wind',341);break
   case 'shatter':case 'break':case 'death':case 'burst':case 'meteor':case 'nova':case 'firework':
    v(173,.48,.19,0,'sine',40);v(1340,.54,.31,0,'wind',53);v(2700,.27,.087,.031,'wind',110);break
   case 'walk':v(495,.151,.072,0,'wind',190);v(103,.113,.033,0,'triangle',81);break
  }
 }
 tick(f,paused){
  if(!this.active||!this.ctx||this.ctx.state!=='running')return
  let t=this.ctx.currentTime
  if(!paused&&f?.me.speed>8&&!(this.walk>t)){
   this.walk=t+(f.me.speed>70?.266:.346)
   this.cue('walk')
  }
  if(this.next<=t){
   const combat=!!f?.boss,root=73.415*Math.pow(2,[0,-2,-4,-5,0,-5,-2,-4][Math.floor(this.bar/2)%8]/12)
   this.next=t+(combat?2.25:4.35)
   this.voice(root,7,.087,0,'triangle',root,.97)
   this.voice(root*1.501,7,.041,0,'sine',root*1.495,1.12)
   this.voice(root*3.008,6,.016,0,'sine',root*2.997,1.54)
   this.voice(f?.zone===5?1140:386,7,.059,0,'wind',560,1.72)
   for(let j=0;j<3;j++){
    const s=tones[[5,6,3,2,4,5,7,8,7,5,4,3,6,4,3,1][(this.bar*3+j)%16]]
    this.chime(146.83*2**(s/12),j?.024:.039,j*(combat?.75:1.45))
   }
   if(combat)for(let t of [0,.75,1.5,1.88])this.voice(117,.51,.104,t,'sine',36)
   this.bar++
  }
 }
}
