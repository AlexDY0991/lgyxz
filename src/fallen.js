/** What put a hero down, what to do about it next time, and how to get up.
 * The rules keep the last blow; the screen reads it while the hero lies there. */
const NEAR=4
/** Remember the last blow. `e` is whoever struck, if anybody did. */
export function wound(g,p,e,props){
 if(e?.player){p.wound={by:e.name,how:'',tip:''};return}
 const boss=g.bossActive?g.boss:null,who=e||boss,how=e?.swing&&g.t-e.swing.at<NEAR?e.swing.name.split(' · ')[0].replace('……',''):'',over=(e?.lv||0)-(p.stat?.lv||0)
 p.wound={by:who?.name||'',lv:who&&!who.boss&&who.lv||0,how,tip:
  g.z.dungeon&&boss&&g.advice?g.advice:
  over>=3?'它比你高 '+over+' 级 · 先去打和自己差不多的怪':
  how&&!props.dot?'地上亮起圈或线就走开，来不及就翻滚':
  p.duel||g.potionCount(p)>0?'血少的时候记得喝血药':'血药用完了 · 去云冠港找红绫补'}
}
/** Whether F gets the hero up now, or in how many seconds, and where. */
export function rising(g,p){
 if(g.trial)return {text:''}
 if(!g.z.dungeon)return {can:true,text:'起来后回到这张地图的入口'}
 if(g.reviveAt)return {text:'马上回到检查点，重新开始这一场'}
 if(!g.z.party)return p.usedRevive?{text:''}:{can:true,text:'每层可以原地站起来一次，恢复 40% 生命'}
 if(g.bossActive)return {text:'等队友靠近救援'}
 const left=Math.ceil(8-(g.t-p.down))
 return left>0?{text:'等队友救援，'+left+' 秒后也可以自己回到本层入口'}:{can:true,text:'起来后回到本层入口'}
}
export const fallView=(g,p)=>p.dead&&!p.duel?{...p.wound,...rising(g,p)}:undefined
