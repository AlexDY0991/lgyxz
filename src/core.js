import design from './design.json' with {type:'json'}
export const {heroes,learned,areas,dungeons,items,slotstats,qualities,affix,upgrade,otheritems}=design
// IDs stay stable across saves, assets and network frames.
export const PROTOCOL=5
export const successor=id=>id===5?4:id===6?13:id
export const playable=heroes.map((_,i)=>i+1).filter(n=>successor(n)===n)
export const skills=Object.fromEntries(heroes.flatMap(h=>[h.passiveSkill,...h.skills]).concat(learned).map(s=>[s.id,s]))
export const named=Object.fromEntries(items.map(t=>[t.id,t]))
export const link=n=>globalThis.CHIME_FILES?.[n]||'public/'+n+'.webp'
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), lerp=(x,y,t)=>x+(y-x)*t
export const TWO=Math.PI*2, S=.676, U=17.5, MW=900, MH=600
export const dst=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/S)
export const dir=(a,b)=>Math.atan2(b.x-a.x,(b.y-a.y)/S)
export const angleDist=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
export const polar=(a,d)=>({x:Math.sin(a)*d,y:Math.cos(a)*d*S})
export const near=(a,b,r)=>dst(a,b)<=r
export const step=(p,a,d)=>({x:p.x+Math.sin(a)*d,y:p.y+Math.cos(a)*d*S})
export const code=n=>String(n).padStart(2,'0')
export const charIndex=person=>Number(person.id.slice(1))
export const seedRng=seed=>()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
