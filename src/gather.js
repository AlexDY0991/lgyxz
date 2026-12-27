// Character preference. 0 is fully manual, 1..5 choose a gear threshold.
export const MATERIALS=8
export const validGather=v=>Number.isInteger(v)&&v>=0&&v<16&&(v&7)<=5
// 08 clients and saves also used bit 16 for a cosmetic follower.
// Validate before masking so malformed commands cannot clear a preference.
export function readGather(v){
 if(validGather(v))return v
 if(Number.isInteger(v)&&v>=16&&validGather(v-16))return v-16
}
export const wants=(v,t)=>t.material?!!(v&MATERIALS):!!(v&7)&&t.rank>=(v&7)-1
