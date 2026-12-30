/** 共鸣: a dungeon that was beaten can be played again at a higher step. Foes
 * rise to the level of the strongest hero there and grow with every step; so
 * does what they leave behind. Pure data, shared by server and client. */
import {clamp} from './core.js'
import {levels} from './world.js'
export const ECHO_LV=31,ECHO_MAX=10
/** How much stronger a well-kept hero is at one level than at another. */
const might=lv=>52+4.5*lv
export const echoLift=(id,lv)=>Math.max(1,might(lv)/might(Math.max(20,levels[id])))
export const echoHp=n=>1+.12*n
export const echoHit=n=>1+.08*n
/** What a step adds on its own. */
export const ECHO_RULES=[[3,'小怪倒下时会炸开'],[6,'首领出手更快'],[9,'血药效果降低三成']]
export const echoRules=n=>ECHO_RULES.filter(r=>n>=r[0]).map(r=>r[1])
/** A run under 本周钟令 (decree.js) carries -1 here and pays like a plain one. */
export const echoPay=k=>echoPays(Math.max(0,k))
const echoPays=n=>({share:1+.12*n,forge:Math.ceil(n/2),orange:.04*n,set:1+.06*n})
export const echoText=n=>['怪物生命 +'+12*n+'%、伤害 +'+8*n+'%',...echoRules(n)].join('，')
export const echoGain=n=>{const e=echoPay(n);return '金币星尘 +'+12*n+'%，强化石 +'+e.forge+'，更容易出传说和套装'}
/** The highest step this hero may start: one above the best so far. */
export const echoTop=(p,i,id,lv)=>lv>=ECHO_LV&&p.wins[i]>0?Math.min(ECHO_MAX,(p.echo?.[id]||0)+1):0
export const echoStep=(p,i,id,lv,n)=>clamp(Math.floor(Number(n)||0),0,echoTop(p,i,id,lv))
