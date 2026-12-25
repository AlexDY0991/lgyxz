/** The screen of a fallen hero, on a desktop and on a phone. */
import {touchHint} from '../touch.js'
import {gold,ivory,antique,serif,ui,horiz} from './base.js'
export function fallenPage(v,f,button){
 const w=v.W,h=v.H,q=f.me.fell||{},pad=!!button,k=pad?1:.8,mid=w/2,top=h*(pad?.25:.34)
 v.rect(0,0,w,h,pad?'#0a08096a':'#13090844')
 v.rect(mid-420*k,top-44*k,840*k,190*k,horiz(v.g,mid-420*k,840*k,[0,'#07080a00'],[.2,'#07080ab8'],[.8,'#07080ab8'],[1,'#07080a00']))
 v.text('你倒下了',mid,top-8*k,38*k,ivory,'center',serif,700,4,444,true)
 const by=q.by&&(q.lv?q.lv+' 级 ':'')+q.by
 if(by)v.text(q.how?'被 '+by+' 的「'+q.how+'」打倒':'被 '+by+' 打倒',mid,top+38*k,25*k,'#f0a08c','center',ui,600,0,800*k,true)
 if(q.tip)v.text(pad?touchHint(q.tip):q.tip,mid,top+76*k,24*k,gold,'center',ui,500,0,800*k,true)
 if(q.text)v.text((q.can&&!pad?'按 F · ':'')+q.text,mid,top+114*k,21*k,antique,'center',ui,500,0,800*k,true)
 if(q.can&&pad)button('revive','起来',mid-130,h/2+50,260,74,()=>v.app.send({op:'use'}),true)
}
