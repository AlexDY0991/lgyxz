// Match only stamps the server actually sent. Keep counters on the local
// spell layer so a reset, a different owner or a new cast cannot inherit them.
export function bindCue(e,fx){
 if(e.mob||e.way==null||!e.fork)return
 const {type,key,way,fork}=e
 if(type==='wave'&&key==='H10Q'&&fork===(way?1:2)){
  // Both endpoints are recorded, even if the caster walks off meanwhile.
  e.returning=fx.some(q=>q.type===type&&q.key===key&&q.source===e.source&&
   q.to?.x===e.x&&q.to?.y===e.y&&q.x===e.to?.x&&q.y===e.to?.y)
 }
 // The first ice burst lives longer than its initiating cast.
 if(type==='burst'&&key==='H08Q'&&!way&&fork===2){
  e.pulse=fx.some(q=>q.type===type&&q.key===key&&q.source===e.source&&q.fork===fork&&q.way===way&&q.pulse===1&&q.x===e.x&&q.y===e.y)?2:1
 }
 if(type==='nova'&&key==='H07R'&&way&&fork===1){
  const cast=fx.findLast(q=>q.type==='cast'&&q.source===e.source&&q.key===key&&q.fork===fork&&q.way===way)
  if(cast)e.pulse=cast.pulses=(cast.pulses||0)+1
 }
}
// The first dash leaves a 0.35 s timer. Only the second restores the
// normal cooldown. Latch once per actual rush, never predict an impact.
export function secondRush(e,frame){
 if(e.type!=='rush'||e.way!==1||e.source!==frame.me?.id||
  !(e.key==='H01E'&&e.fork===1||e.key==='H09E'&&e.fork===2))return false
 return e.follow??=(frame.me.cd?.[e.key]-frame.t>.5)
}
