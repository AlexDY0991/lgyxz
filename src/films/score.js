/** Sound for films, made in code. Works on a live or an offline context. */
export function studio(ctx,output){
 const bus=ctx.createGain(),dry=ctx.createGain(),wet=ctx.createGain(),hall=ctx.createConvolver(),peak=ctx.createDynamicsCompressor()
 const len=ctx.sampleRate*4,ir=ctx.createBuffer(2,len,ctx.sampleRate);let seed=7
 const rnd=()=>{seed=(seed*16807)%2147483647;return seed/1073741823.5-1}
 for(let n=0;n<2;n++){const d=ir.getChannelData(n);let low=0;for(let i=0;i<len;i++){low+=(rnd()-low)*(.5-.42*i/len);d[i]=low*(1-i/len)**3.2}}
 hall.buffer=ir;wet.gain.value=.55;dry.gain.value=.8;peak.threshold.value=-11;peak.ratio.value=5
 bus.connect(dry);bus.connect(hall);hall.connect(wet);dry.connect(peak);wet.connect(peak)
 // A soft ceiling: nothing a story plays may crackle on a phone speaker.
 const roof=ctx.createWaveShaper(),curve=new Float32Array(2049);for(let i=0;i<2049;i++)curve[i]=.92*Math.tanh((i/1024-1)*2)/Math.tanh(2)
 roof.curve=curve;const trim=ctx.createGain();trim.gain.value=.5;peak.connect(trim);trim.connect(roof);roof.connect(output)
 const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()
 // `flat` beds swell and fade evenly; struck sounds ring down like metal.
 const env=(at,peakAt,vol,sec,flat)=>{const g=ctx.createGain();if(flat){g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+sec*.22);g.gain.setValueAtTime(vol,at+sec*.6);g.gain.linearRampToValueAtTime(0,at+sec);g.connect(bus);return g}
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+peakAt);g.gain.exponentialRampToValueAtTime(.0001,at+sec);g.connect(bus);return g}
 const tone=(at,f,sec,vol,{type='sine',to=f,attack=.01,flat=false}={})=>{
  const o=ctx.createOscillator(),g=env(at,attack,vol,sec,flat);o.type=type;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(to,at+sec);o.connect(g);o.start(at);o.stop(at+sec+.05)
 }
 const wind=(at,sec,vol,from,to,{q=.8,attack=sec*.45,flat=false}={})=>{
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=env(at,attack,vol,sec,flat);s.buffer=noise;s.loop=true;f.type='bandpass';f.Q.value=q
  f.frequency.setValueAtTime(from,at);f.frequency.exponentialRampToValueAtTime(to,at+sec);s.connect(f);f.connect(g);s.start(at,at%2);s.stop(at+sec+.05)
 }
 return {
  bus,tone,wind,
  /** A great bronze bell: hum, prime, minor tierce, quint, nominal. */
  toll(at,vol=.5,f=92){
   for(const [m,v,sec] of [[.5,.55,9],[1,.6,7],[1.19,.42,5.2],[1.5,.2,4],[2,.5,4.2],[2.52,.2,2.4],[2.98,.17,2],[4.1,.12,1.3],[5.4,.09,.8]]){tone(at,f*m,sec,vol*v,{attack:.006});tone(at,f*m*1.004,sec*.9,vol*v*.5,{attack:.006})}
   wind(at,.22,vol*.5,1900,500,{attack:.004});tone(at,74,.9,vol*.8,{to:34})
  },
  boom(at,vol=.6){tone(at,96,1.5,vol,{to:27,attack:.006});wind(at,.7,vol*.45,420,90,{attack:.006,q:.6})},
  slash(at,vol=.3){wind(at,.34,vol,900,4200,{attack:.11,q:1.4});tone(at+.1,2600,.5,vol*.12,{to:1900,type:'triangle',attack:.004})},
  rise(at,sec,vol=.25){wind(at,sec,vol,180,3600,{attack:sec*.96,q:1.1});tone(at,55,sec,vol*.6,{to:118,type:'sawtooth',attack:sec*.95})},
  heart(at,vol=.5){for(const d of [0,.24])tone(at+d,62,.34,vol*(d?.7:1),{to:36,attack:.012})},
  roar(at,vol=.5){
   for(const [f,m] of [[58,1],[79,.7],[41,1]])tone(at,f*1.25,2.7,vol*.32*m,{to:f*.6,type:'sawtooth',attack:.35})
   wind(at,2.6,vol*1.1,520,150,{attack:.4,q:.9});wind(at+.1,2.1,vol*.5,1500,420,{attack:.35,q:2.2})
  },
  pad(at,sec,notes,vol=.05){for(const [i,f] of notes.entries()){tone(at+i*.12,f,sec,vol,{type:'triangle',flat:true});tone(at+i*.12,f*1.006,sec,vol*.7,{flat:true})}},
  music(buffer,at,from,sec,vol=.6,fade=2.2){
   const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buffer;s.loop=true;s.connect(g);g.connect(peak)
   g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.03);g.gain.setValueAtTime(vol,at+sec-fade);g.gain.linearRampToValueAtTime(0,at+sec);s.start(at,from);s.stop(at+sec+.1)
  }
 }
}
