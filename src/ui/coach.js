/** First steps on a phone: a ring on the very button the next step needs, with
 * a few words. It goes away by itself as soon as the step is done. */
import {guideStep} from '../loot.js'
import {span} from '../tongue.js'
import {arc,shade} from '../ink.js'
import {gold,ivory,ui,trim} from './base.js'

const taught={g1:[0,'点这里放招'],g2:[4,'点这里翻滚'],g5:['bag','打开背包，换上新买的']}
export function coach(v,f,buttons,left,right,moving){
 const p=v.profile,s=p&&!p.trial&&v.app.settings.hints!==false&&guideStep(p)
 if(!s||f.boss||f.me.dead||v.app.pad.cast)return
 const g=v.g,beat=.5+.5*Math.sin(v.time*4.6),c=shade('#ffe39a',.45+.5*beat)
 const near=f.units.some(u=>u.foe&&!u.dead&&Math.hypot(u.x-f.me.x,u.y-f.me.y)<130)
 let [at,text]=taught[s.id]||[]
 if(at===undefined&&(s.id==='g3'||s.id==='g7')&&near){if((p.counts?.kills||0)>=4)return;[at,text]=[7,'按住不放，连续攻击']}
 if(at===undefined){
  // Everything else is somewhere else: the line on the left walks there.
  if(moving||near||!f.objective||s.id==='g7'&&(p.counts?.kills||0)>=12)return
  g.save();g.beginPath();g.roundRect(left-5-3*beat,111-3*beat,380+6*beat,90+6*beat,10);g.strokeStyle=c;g.lineWidth=3;g.stroke();g.restore()
  say(v,left+184,232,'点这里，自动走过去');return
 }
 const [x,y,r]=at==='bag'?[right-216-(v.app.online?4:3)*82,55,42]:buttons[at]
 g.save();g.translate(x,y);arc(g,r+8+7*beat,c,4);arc(g,r+22+16*beat,shade('#ffe39a',.32*(1-beat)),3);g.restore()
 if(at==='bag')say(v,x,y+92,text)
 else say(v,Math.min(x-(at===7?120:0),v.W-v.safeR-150),y-r-(at===7?52:42),text)
}
function say(v,x,y,text){
 v.coached={text,at:v.time}
 const w=span(text)*23+40
 trim(v.g,x-w/2,y-20,w,40,gold,'#1b140bec',6,1.4);v.text(text,x,y+1,22,ivory,'center',ui,600,0,w-16)
}
