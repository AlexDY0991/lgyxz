/** 飞行挑战, the CoolFly flying game (sky/) reached from 云冠港: which courses
 * count, how a result is judged and how the boards are ordered. The host keeps
 * the clock; times are whole hundredths of a second, 0 for "not finished". */
export const SKY_OPEN=true
/** Same order and numbers as G.LEVELS in sky/game/js/levels.js (qa/sky.mjs
 * compares them): length in metres, seconds for three, two and one star. */
export const COURSES=[
 {name:'落日海岸',len:2200,t:[33,38,50]},{name:'红杉谷',len:2500,t:[37,43,54]},{name:'红岩峡谷',len:2700,t:[39,46,57]},
 {name:'海湾大桥',len:2900,t:[39,46,56]},{name:'霓虹雨夜',len:3100,t:[45,52,62]},{name:'雪岭之巅',len:3400,t:[50,58,69]}]
export const SKY_TOP=20
export const skyOk=a=>Array.isArray(a)&&a.length===6&&a.every(v=>Number.isInteger(v)&&v>=0&&v<7000)
export const starsOf=(i,cs)=>cs?3-COURSES[i].t.findIndex(s=>cs<=s*100):0
/** One number for all six: more courses first, then less time in total. */
export const skyScore=a=>a?a.filter(Boolean).length*1e6-a.reduce((s,v)=>s+v,0):0
export const skyLine=v=>{const n=Math.ceil(v/1e6),s=(n*1e6-v)/100;return n+' 关  '+Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0')}

/** Whether a finished run can be true. `waited` is how long the host has seen
 * the course open; the picture never runs faster than the clock. */
export function judge(run,c,now){
 const d=COURSES[run?.i]
 if(!d||c.i!==run.i||!Number.isInteger(c.cs)||![0,1,2,3].includes(c.cut))return false
 // Up to three pickups take two seconds off each.
 const flown=c.cs/100+2*c.cut
 return c.cs>0&&c.cs<=d.t[2]*100&&flown>=d.len/85&&now-run.at>=flown*1000
}
/** Writes a judged result into the character; what changed, for the page. */
export function keep(p,i,cs){
 const list=p.sky||Array(6).fill(0),was=list[i],fresh=!was||cs<was
 if(fresh){p.sky=list.slice();p.sky[i]=cs}
 return {i,cs,was,fresh}
}
/** All seven boards, the total first, from [{name,hero,sky}]. */
export function skyBoards(list){
 const rows=(get,better)=>{
  const all=list.map(c=>({name:c.name,hero:c.hero,v:get(c)})).filter(r=>r.v>0).sort((a,b)=>better(a.v,b.v)||(a.name<b.name?-1:1))
  // Equal results share a place.
  all.forEach((r,i)=>{r.rank=i&&all[i-1].v===r.v?all[i-1].rank:i+1})
  return all
 }
 return [rows(c=>skyScore(c.sky),(a,b)=>b-a),...COURSES.map((_,i)=>rows(c=>c.sky[i],(a,b)=>a-b))]
}
