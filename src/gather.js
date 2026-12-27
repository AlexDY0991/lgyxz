// Character preference. 0 is fully manual, 1..5 choose a gear threshold.
// Materials and the decorative familiar can each be enabled independently.
export const MATERIALS=8,WISP=16
export const validGather=v=>Number.isInteger(v)&&v>=0&&v<32&&(v&7)<=5
export const wants=(v,t)=>t.material?!!(v&MATERIALS):!!(v&7)&&t.rank>=(v&7)-1
