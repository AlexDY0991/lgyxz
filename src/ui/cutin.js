/** 大招特写: whoever lets the big one go shows their face for a moment. The
 * player's own cuts across the top of the picture; in the middle of a warning,
 * and for friends, it is a small strip at the edge that covers nothing. */
import {ivory,serif,ui} from './base.js'
import {heroes,skills} from '../core.js'
import {glowAt,line,poly,px,out,shade,cos,sin} from '../ink.js'
const LONG=980,SIDE=1350
/** Darkened towards the night, for the ground a portrait stands on. */
const deep=(c,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
function bust(v,h,x,y,size){v.image('bust'+h,x-size/2,y,size,size*.982)}
function band(v,q,t,small){
 const g=v.g,W=v.W,H=v.H,still=!v.app.settings.motion,c=heroes[q.hero-1].color,p=!!v.app.pad
 const long=LONG,go=still?1:out(px(t/150)),leave=still?0:px((t-long+190)/190)**2,a=still?px(t/120)*px((long-t)/160):1
 const h=H*(small?.17:p?.215:.25),y=H*(small?.3:p?.09:.13),len=W*(small?.44:.7),x1=-90+(len+90)*go+W*.12*leave,x0=-90+(len+200)*leave,slant=h*.34
 if(x1-x0<8)return
 g.save();g.globalAlpha=a
 const shape=(m,top=0)=>{g.beginPath();g.moveTo(x0+slant,y-m-top);g.lineTo(x1+slant*.5,y-m-top);g.lineTo(x1-slant*.5,y+h+m);g.lineTo(x0,y+h+m);g.closePath()}
 g.shadowColor='#05060c';g.shadowBlur=26
 const f=g.createLinearGradient(0,0,x1,0);f.addColorStop(0,deep(c,.2));f.addColorStop(.42,deep(c,.52));f.addColorStop(.8,deep(c,.3));f.addColorStop(1,deep(c,.12))
 shape(0);g.fillStyle=f;g.fill();g.shadowBlur=0
 g.save();shape(0);g.clip()
 // Lines of speed, and the light behind the head.
 const px0=len*(small?.27:.24)+(still?0:t*.018)
 glowAt(g,c,px0,y+h*.5,h*1.5,.85)
 g.globalCompositeOperation='lighter'
 for(let i=0;i<30;i++){const u=((i*.618)%1),Y=y+h*((i*.377)%1),l=90+210*u,X=(i*173+(still?0:t*(1.3+u*1.6)))%(len+400)-200;poly(g,[X,Y,X+l,Y-1.1-u,X+l,Y+1.1+u],shade(i%3?c:'#ffffff',.12+.2*u))}
 g.restore()
 // The head stands a little out of the frame at the top.
 g.save();shape(0,small?h*.1:h*.2);g.clip();const size=h*(small?2.5:2.35);bust(v,q.hero,px0+(still?0:26*(1-out(px(t/420)))),y-h*(small?.12:.17),size);g.restore()
 for(const [Y,s] of [[y,1],[y+h,-1]]){line(g,[x0+(s>0?slant:0),Y,x1+slant*.5*s,Y],shade('#ffffff',.9),small?1.6:2.4);line(g,[x0+(s>0?slant:0),Y-4*s,x1+slant*.5*s,Y-4*s],shade(c,.8),1.4)}
 const b=still?1:out(px((t-90)/230)),tx=len*(small?.5:.44)+(1-b)*70,ty=y+h*.56,z=Math.round(h*(small?.3:.33))
 g.save();g.globalAlpha*=b*(1-leave);g.shadowColor='#120a08';g.shadowBlur=12
 v.text(heroes[q.hero-1].name,tx+4,y+h*.24,Math.round(z*.42),shade('#fff2d8',.95),'left',ui,600,3,len*.4,true)
 v.text(skills[q.key].name,tx,ty,z,'#ffffff','left',serif,700,small?3:7,len*(small?.46:.5),true);g.restore()
 line(g,[tx,ty+z*.72,tx+len*.42*b,ty+z*.72],shade('#ffe9b8',.9*(1-leave)),2)
 // One hard flash as it lands.
 if(!still&&t<110){g.globalAlpha=(1-t/110)*.5;shape(0);g.fillStyle='#ffffff';g.fill()}
 g.restore()
}
function strip(v,q,t,i){
 const g=v.g,p=!!v.app.pad,c=heroes[q.hero-1].color,go=out(px(t/180))*(1-px((t-SIDE+220)/220)**2),w=p?330:270,h=p?74:58,x=-w*(1-go)-10+(v.safeL||0),y=v.H*(p?.36:.4)+i*(h+10)
 g.save();poly(g,[x,y,x+w,y,x+w-20,y+h,x,y+h],deep(c,.3)+'e6');g.beginPath();g.rect(x,y-h*.16,h*1.7+8,h*1.16);g.clip();glowAt(g,c,x+h*.9,y+h*.5,h,.7);bust(v,q.hero,x+h*.9,y-h*.14,h*2.5);g.restore()
 g.save();line(g,[x,y,x+w,y],shade(c,.95),2);line(g,[x,y+h,x+w-20,y+h],shade('#ffffff',.5),1)
 v.text(q.name||heroes[q.hero-1].name,x+h*1.72,y+h*.3,p?18:13.5,'#ead9b8','left',ui,500,0,w-h*1.72-24,true)
 v.text(skills[q.key].name,x+h*1.72,y+h*.68,p?25:19,ivory,'left',serif,700,1,w-h*1.72-28,true);g.restore()
}
export function cutIn(v,f){
 const now=performance.now(),list=v.cuts
 if(!list?.length)return
 v.cuts=list.filter(q=>now-q.at<(q.mine?LONG:SIDE)&&q.zone===f.zone)
 if(v.panel||f.hush)return
 let i=0
 for(const q of v.cuts)if(!q.mine&&i<3)strip(v,q,now-q.at,i++)
 for(const q of v.cuts)if(q.mine)band(v,q,now-q.at,q.small)
}
