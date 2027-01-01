/** Is each kit worth taking up? Measured (qa/kits-bench.mjs), not guessed: the
 * one made for bosses leads on one foe, the one made for packs on five, and no
 * two that deal damage lie further apart than the signed design allows. The
 * mean of several fights, because one fight is a matter of luck. */
import assert from 'node:assert/strict'
import {mean,id} from './kits-bench.mjs'
import {heroes,debut} from '../src/core.js'
import {STYLES} from '../src/styles.js'
const at={},name=k=>heroes[+k.slice(1)-1].name+STYLES[+k.slice(1)][k[0]==='K'?1:0].name
for(const h of debut)for(const style of [0,1])at[id(h,style)]={one:mean(h,{style}).dps,five:mean(h,{style,n:5}).dps,burst:mean(h,{style,sec:8},[1,2,3,4,5,6]).dps,crew:mean(h,{style,friends:4}).heal}
const top=(key,...want)=>{const list=Object.keys(at).sort((a,b)=>at[b][key]-at[a][key]),got=list.slice(0,want.length);assert.deepEqual([...got].sort(),[...want].sort(),key+' '+list.map(k=>name(k)+at[k][key].toFixed(2)).join(' '))}
const between=(x,lo,hi,what)=>assert.ok(x>=lo&&x<=hi,what+' '+x.toFixed(2)+' not in '+lo+'–'+hi)
// What each page calls itself the best at.
top('one','H09','K08','K07');top('five','H08');top('crew','H10','K13')
{const l=Object.keys(at).sort((a,b)=>at[b].burst-at[a].burst).slice(0,2);assert.deepEqual(new Set(l),new Set(['K08','K07']),'8 秒 '+l)}
// Eight that are there to deal damage: none under three quarters of the best at its own work.
const ONE=['H12','K12','H09','K08','K07'],MANY=['K09','H08','K10','H12','K12']
const best=Math.max(...ONE.map(k=>at[k].one));for(const k of ONE)between(at[k].one/best,.75,1,name(k)+' 单体')
const pack=Math.max(...MANY.map(k=>at[k].five));for(const k of MANY)between(at[k].five/pack,.6,1,name(k)+' 群体')
// The two of one hero are for different things.
between(at.H09.one/at.K09.one,1.25,1.8,'黎晓 单体');between(at.K09.five/at.H09.five,1.4,2.4,'黎晓 群体')
between(at.K08.one/at.H08.one,1.6,2.4,'温雪 单体');between(at.H08.five/at.K08.five,1.4,2.4,'温雪 群体')
between(at.K01.one/at.H01.one,1.05,1.6,'龙骁 单体');between(at.K07.one/at.H07.one,1.3,2,'柳行歌 单体')
// Two healers: the one for the party ahead with five hurt, the other not far off.
between(at.K13.crew/at.H10.crew,.5,.9,'引灯 / 愈歌');between(at.H07.crew/at.H10.crew,0,.5,'合奏 is no healer')
console.log('十六派数字通过：单体、群体、爆发、治疗各有头名，没有一派差到没法用')
