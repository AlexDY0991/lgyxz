/** What both the fight and the picture of it need to know. */
import {S,step} from './core.js'
/** Champions of the open field: now and then one ordinary foe of a pack comes
 * back stronger, with one trait of its own. hp is its toughness on the scale
 * of beasts above. 携宝 never fights: it runs, and carries the best loot. */
export const affixes={
 rage:{name:'狂暴',c:'#ff6a4a',hp:13,hint:'生命低于一半后出手更快'},
 ward:{name:'护盾',c:'#8cdafa',hp:11,hint:'每隔一阵张开护壳，破韧或等它收起'},
 split:{name:'分裂',c:'#b7e07a',hp:10.5,hint:'倒下后分成两只小的'},
 swift:{name:'迅捷',c:'#ffe07a',hp:11,hint:'跑得快，出手也快'},
 burst:{name:'爆裂',c:'#ff9a4a',hp:12,hint:'倒下后原地爆炸，看见红圈就走开'},
 leech:{name:'吸血',c:'#e0507a',hp:12,hint:'打中人会回血，躲开它的攻击'},
 gold:{name:'来客',c:'#ffd96a',hp:14,hint:'受伤后会溜走，追上去'},
 hoard:{name:'携宝',c:'#ffd96a',hp:8,hint:'见人就跑，追上它有好东西'}
}
/** Where a clock hand lies at time t: from just off the pivot to the rim of the
 * painted dial. The server strikes with it and the screen draws it. */
export function handAt(h,t){
 const {a,w,at:from,rim:[cx,cy,rx,ry]}=h.hand,o={x:h.hand.x,y:h.hand.y},b=a+w*Math.max(0,t-from)
 const dx=Math.sin(b),dy=Math.cos(b)*S,ux=(o.x-cx)/rx,uy=(o.y-cy)/ry,vx=dx/rx,vy=dy/ry
 const A=vx*vx+vy*vy,B=ux*vx+uy*vy,len=(-B+Math.sqrt(B*B-A*(ux*ux+uy*uy-1)))/A
 return {a:b,...step(o,b,14),to:step(o,b,len)}
}
