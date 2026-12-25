// A single foreground voice, two decoded music buffers at most. Resource
// URLs are revisioned on the server and data URIs in the iOS fallback.
const asset=k=>globalThis.CHIME_FILES?.['audio:'+k]
export class Soundtrack{
 constructor(ctx,master){
  this.ctx=ctx;this.master=master;this.cache=new Map()
  this.music=ctx.createGain();this.music.connect(master)
  this.selection=0;this.track='';this.line='';this.nextEffort=0
  this.ramp(.74)
 }
 ramp(volume){
  this.music.gain.setTargetAtTime(volume,this.ctx.currentTime,.12)
 }
 buffer(key){
  if(!asset(key))return Promise.resolve(null)
  let entry=this.cache.get(key)
  if(entry){this.cache.delete(key);this.cache.set(key,entry);return entry}
  const song=/^[psm]\d$/.test(key)
  const group=[...this.cache.keys()].filter(k=>/^[psm]\d$/.test(k)===song)
  if(group.length>=(song?2:5))this.cache.delete(group[0])
  entry=fetch(asset(key),{priority:song?'low':'auto'}).then(r=>{
   if(!r.ok)throw Error('audio '+r.status)
   return r.arrayBuffer()
  }).then(bytes=>this.ctx.decodeAudioData(bytes)).catch(()=>{
   if(this.cache.get(key)===entry)this.cache.delete(key)
   return null
  })
  this.cache.set(key,entry)
  return entry
 }
 source(buffer,output,loop,level){
  const ctx=this.ctx,src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=buffer;src.loop=loop;src.connect(gain);gain.connect(output)
  gain.gain.setValueAtTime(0,ctx.currentTime)
  gain.gain.linearRampToValueAtTime(level,ctx.currentTime+(loop?.68:.012))
  src.start()
  return {src,stop:(fade=.045)=>{
   const now=ctx.currentTime
   gain.gain.cancelScheduledValues(now)
   gain.gain.setTargetAtTime(0,now,fade/4)
   src.stop(now+fade)
  }}
 }
 setTrack(key){
  if(this.track===key)return
  this.track=key;this.failed=false
  this.song?.stop(.68);this.song=null
  if(!key)return
  this.buffer(key).then(buf=>{
   if(this.track!==key||this.song)return
   if(!buf){this.failed=true;return}
   this.song=this.source(buf,this.music,true,.78)
  })
 }
 speak(key){
  this.line=key;this.speech?.stop();this.speech=null;this.ramp(.74)
  if(!key)return
  this.buffer(key).then(buf=>{
   if(!buf||this.line!==key||this.speech)return
   this.ramp(.29)
   const voice=this.speech=this.source(buf,this.master,false,1.67)
   voice.src.onended=()=>{
    if(this.speech===voice){this.speech=null;this.line='';this.ramp(.74)}
   }
  })
 }
 update(ui,frame,zone){
  const now=this.ctx.currentTime
  const pick=ui.screen==='choose'?ui.select:ui.screen==='roster'?ui.rosterList?.[ui.pickRow]?.hero:0
  if(this.selection!==pick){
   this.selection=pick;this.when=now+.135
   if(this.line.startsWith('pick')||pick)this.speak('')
  }
  if(pick&&now>=this.when){this.when=Infinity;this.speak('pick'+pick)}
  const playing=ui.screen==='play'&&frame?.me&&!ui.app?.demo
  const menu=ui.screen==='home'||ui.screen==='roster'||ui.screen==='choose'
  const region=playing?zone?.region?.toLowerCase():menu?'p0':''
  const still=ui.app?.settings?.music===false
  this.setTrack(!still&&region&&asset(region)?region:'')
  if(!playing&&this.line.startsWith('ult'))this.speak('')
  if(playing&&frame.me.kind!==this.hero){
   this.hero=frame.me.kind
   if(this.hero)this.buffer('ult'+this.hero)
  }
  return still||!!this.track&&!this.failed
 }
 cast(e){
  if(!e.hero||!e.key)return
  const t=this.ctx.currentTime
  if(/^H\d\dR$/.test(e.key)){
   if(t<(this.nextUlt||0))return
   this.nextUlt=t+.8;this.nextEffort=t+3;this.speak('ult'+e.hero)
  }else if(!this.line&&t>=this.nextEffort&&[1,3,11,12].includes(e.hero)&&/Q$/.test(e.key)){
   // Short unvoiced exertion, filtered like an exhalation. No repeated lines.
   this.nextEffort=t+5
   const c=this.ctx,src=c.createOscillator(),env=c.createGain(),filter=c.createBiquadFilter()
   src.type='sawtooth';filter.type='bandpass';filter.Q.value=2
   filter.frequency.setValueAtTime(810,t);filter.frequency.linearRampToValueAtTime(437,t+.15)
   src.frequency.setValueAtTime(e.hero===11?243:151,t);src.frequency.exponentialRampToValueAtTime(e.hero===11?146:82,t+.16)
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.18,t+.031);env.gain.exponentialRampToValueAtTime(.0001,t+.18)
   src.connect(filter);filter.connect(env);env.connect(this.master);src.start();src.stop(t+.19)
  }
 }
 silence(){
  this.selection=0;this.speak('');this.setTrack('')
 }
}
