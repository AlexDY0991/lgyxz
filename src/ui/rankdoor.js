/** 排行榜 and 飞行挑战 as the first screen knows them: asking the host, paging,
 * and bringing in the pages (rankboard.js, airfield.js: parts of their own). */
import {ivory,antique,gold,dim,faint,pale,jade,serif,ui,number,vert,horiz,trim,mark} from './base.js'
import {line,dot,glowAt,shade,star} from '../ink.js'
import {requests} from './people.js'
import {tabs,room} from './armory.js'
import {later} from './later.js'
import {heroes,clamp} from '../core.js'
import {BOARDS,boardOf,roleOf,TOP} from '../ranks.js'

const PER=15
const kit={PER,ivory,antique,gold,dim,faint,pale,jade,serif,ui,number,vert,horiz,trim,mark,line,dot,glowAt,shade,star,requests,tabs,room,heroes,clamp,BOARDS,boardOf,roleOf,TOP}
export const RankBoard=Base=>class extends Base {
 openRanks(){
  this.rankTab=this.rankTab||'lv';this.rankPage=0;this.rankWheel=0
  this.askRanks(true)
 }
 askRanks(force=false){
  const r=this.app.ranks,now=Date.now()
  if(!this.app.online)return
  if(force&&(!r||now-r.got>60000)||r&&now>r.next+3000&&now-(this.rankAsked||0)>10000){this.rankAsked=now;this.app.send({op:'ranks'})}
 }
 rankScroll(dy){
  this.rankWheel=(this.rankWheel||0)+dy
  if(Math.abs(this.rankWheel)<60)return
  const pages=Math.max(1,Math.ceil((this.app.ranks?.boards?.[this.rankTab]?.length||0)/PER))
  this.rankPage=Math.max(0,Math.min(pages-1,this.rankPage+(this.rankWheel>0?1:-1)));this.rankWheel=0
 }
 rankPanel(){later(this,'rank','排行榜',1144,690,()=>import('./rankboard.js'))?.rankPage(this,kit)}
 /** 飞行挑战: asked for when opened, then kept fresh by the page. */
 skyPage(){later(this,'sky','飞行挑战',1240,724,()=>import('./airfield.js'))?.fieldPage(this,kit)}
}
