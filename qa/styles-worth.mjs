/** Is each way worth choosing? Measured, not guessed (qa/styles-bench.mjs):
 * the one meant for bosses leads on one foe, the one meant for packs on five,
 * and neither is left far behind. At level 20 and at 40, each the mean of three
 * fights, because one fight is a matter of luck. */
import assert from 'node:assert/strict'
import {mean} from './styles-bench.mjs'
import {heroes} from '../src/core.js'
import {STYLES} from '../src/styles.js'
const at={}
for(const [lv,rank,up] of [[20,3,4],[40,4,6]])for(const h of [1,11,12,9,8,13,7,10])for(const s of [0,1])
 (at[lv]??={})[h+'.'+s]={one:mean(h,{style:s,n:1,lv,rank,up,sec:45}),five:mean(h,{style:s,n:5,lv,rank,up,sec:45})}
for(const [lv,m] of Object.entries(at)){
 const one=k=>m[k].one.dps,five=k=>m[k].five.dps,heal=k=>m[k].one.heal,say=k=>lv+' '+heroes[k.split('.')[0]-1].name+STYLES[k.split('.')[0]][k.split('.')[1]].name
 const above=(a,b,f,n,name)=>assert.ok(f(a)>f(b)*n,say(a)+' / '+say(b)+' '+name+' '+f(a).toFixed(2)+' '+f(b).toFixed(2))
 // 裴燃: both for one foe, and level with each other.
 assert.ok(Math.abs(one('12.0')/one('12.1')-1)<.1,lv+' 裴燃 '+one('12.0')+' '+one('12.1'))
 // One against many.
 above('9.0','9.1',one,1.2,'单体');above('9.1','9.0',five,1.4,'群体');above('8.1','8.0',one,1.4,'单体');above('8.0','8.1',five,1.8,'群体')
 // A tank who hits: more than the guard, less than the one born to it.
 above('1.1','1.0',one,1.15,'单体');above('12.1','1.1',one,1.1,'单体');above('11.1','11.0',five,1.25,'群体')
 // Healers and the band.
 above('13.1','13.0',heal,3,'治疗');above('13.0','13.1',one,1.3,'单体');above('10.0','10.1',heal,1.8,'治疗');above('10.1','10.0',one,1.3,'单体');above('7.1','7.0',one,1.3,'单体')
 for(const h of ['1.1','12.0','12.1','9.0','8.1','7.1','13.0','10.1'])assert.ok(one(h)>one('12.0')*.55,say(h)+' too weak on one: '+one(h).toFixed(2))
}
console.log('流派数字通过：该打首领的打首领快，该刷怪的刷怪快，没有一条差到没法用。')
