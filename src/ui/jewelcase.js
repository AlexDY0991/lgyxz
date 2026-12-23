/** What the first screen knows of 宝石镶嵌: whether it is on, whether something
 * can be improved, and how to bring in the page itself (jewels.js, a part of
 * its own that loads when first opened). */
import {GEMS_OPEN,GEM_LV,GEM_MAX,HOLES,FUSE,sizeAt,twin} from '../gems.js'
import {mainStat} from '../gear.js'
import {level,slots,slotNames,gearIcon,gearName,rarity} from '../loot.js'
import {purse} from './pocket.js'
import {answers,gemRules} from './answers.js'
import {trim,vert,horiz,mark,coin,ivory,antique,gold,jade,pale,dim,danger,serif,ui,number} from './base.js'

/** Whether this player can use gems now: opened, or a look round offline. */
export const gemsOn=v=>GEMS_OPEN||!!v.app.scout&&!v.app.online
export const rulesFor=v=>gemsOn(v)?[...answers,gemRules]:answers
/** Gems at hand that could improve something: for the menu's red dot. */
export const gemsWait=p=>level(p)<GEM_LV?0:p.inlay.filter(g=>g>0&&g%GEM_MAX&&p.gems[g-1]>1&&p.gold>=FUSE[sizeAt(g)+1]).length
 +p.gems.filter((n,i)=>n&&p.inlay.some((q,at)=>q===0&&slots(p)[at/HOLES|0]&&!twin(p.inlay,at,i+1))).length
// Read when the page opens: pocket.js and this file import each other.
const kit=()=>({purse,mainStat,level,slots,slotNames,gearIcon,gearName,rarity,trim,vert,horiz,mark,coin,ivory,antique,gold,jade,pale,dim,danger,serif,ui,number})
let page,state=''
export function jewelDoor(v){
 if(page)return page(v,kit())
 const {x,y,w}=v.shell('宝石镶嵌','',1240,724)
 if(!state){state='正在打开…';import('./jewels.js').then(m=>{page=m.jewelPage},()=>{state='没有打开，请检查网络'})}
 v.center(state,x+w/2,y+350,26,antique,1)
 if(state[0]==='没')v.button('gemRetry','重试',x+w/2-110,y+400,220,72,()=>state='',true)
}
