/** One local apparition. Borrow the confirmed cast and its clock, so replays,
 * interruption, low frame rates and changing zones need no new timers. */
import {tones,spirits,wash} from './apparitions.js'
import {sin,cos,PI,tau,px,out,shade,arc,line,poly,dot,star,glowAt} from './ink.js'

export function performanceCast(view,frame){
 const {me}=frame,v=view.detail
 if(!me)return
 const fx=v.spells.fx
 for(let i=fx.length-1;i>=0;i--){
  const e=fx[i]
  if(e.type!=='cast'||e.source!==me.id||e.mob||e.age>=1.56||!/^H\d\dR$/.test(e.key))continue
  // Once interrupted, never flash back in after a short telegraph.
  if(v.reduced||me.dead||me.stun||me.pose==='dodge'||frame.hush||frame.duel||frame.pk?.on||frame.trial||frame.threats?.length)e.skipArt=true
  if(e.skipArt)return
  const id=+e.key.slice(1,3)
  if(!spirits[id])return
  if(id===8&&!me.hold&&!frame.fields?.some(q=>q.type==='frost'&&q.by===me.id))return
  const t=e.age,life=Math.min(1.56,e.life)
  const alpha=out(px(t/.18))*px((life-t)/(.38*life))
  if(!alpha)return
  const [x,y]=view.screen(me.x,me.y),[X,Y]=view.screen(e.to?.x??e.x,e.to?.y??e.y)
  const [cx,cy]=view.screen(e.x,e.y)
  const scale=Math.min(view.scale*.43,v.H/255)
  const low=view.strained||view.quality==='low'
  // The second beat travels across the actual armour, using the existing
  // shader light. It competes with hit lights and never persists into warnings.
  const a=t*4+id*.67
  const spill=low||frame.boss?null:{x:me.x+14*cos(a),y:me.y+11*sin(a),
   radius:51,rank:2,power:alpha*(.16+.19*sin(PI*px(t/.81))),c:tones[id][2]}
  return {spill,blade:e.way!=null,x,y,cx,cy,dx:X-x,dy:Y-y,t,id,scale,low,angle:PI/2-(e.a||0),alpha:alpha*(frame.boss?.58:1)}
 }
}
// Floor pass, before damage markers. The actors cut into these silhouettes.
export function backdrop(g,v,state){
 if(!state)return
 const {x,y,cx,cy,dx,dy,scale,t,id,angle,alpha}=state
 const [dark,mid,light,edge]=tones[id],open=out(px(t/.47))
 g.save();g.globalAlpha=alpha
 if(!v.frame.boss){
  const r=v.H*.9,a=g.createRadialGradient(x,y,0,x,y,r)
  a.addColorStop(0,shade(dark,.21));a.addColorStop(.66,shade(dark,.61));a.addColorStop(1,'#050719ba')
  g.fillStyle=a;g.fillRect(0,0,v.W,v.H)
 }
 if(state.blade){g.restore();return}
 g.translate(x,y);g.scale(scale,scale)
 glowAt(g,mid,0,-51,151,.59,137)
 let X=0,Y=-62,r=1,theta=0,flat=1
 const D=dx/scale,V=dy/scale
 switch(id){
 case 1:X=-32-19*open;Y=-36-40*open;r=.91;break
 case 2:{
  // The only airborne orb is the actual missile. Constellations fold
  // towards its destination below it.
  const p=px(t/.9)
  g.translate(D,V);g.scale(1,.676);g.rotate(p*1.3)
  for(let i=0;i<7;i++){
   g.rotate(tau/7)
   const d=127-99*p
   line(g,[d,0,d*cos(4*PI/7),d*sin(4*PI/7)],shade(light,.55),1)
   star(g,d,0,7,edge);glowAt(g,light,d,0,19,.83)
  }
  g.restore();return
 }
 case 3:X=D;Y=V-98*(1-px(t/.34));r=.72;break
 case 4:X=sin(t*5)*58;Y=-25-19*sin(5*t);break
 case 7:X=-58+13*sin(t*6);Y=-49;theta=-.34+.24*open;break
 case 8:X=D;Y=V;flat=.72;r=1.36;break
 case 9:Y=-37-open*40;X=-13;r=.89;break
 case 10:X=-106+168*t;Y=-23-44*sin(t*2.4);theta=-.46+.79*t;r=1.06;break
 case 11:Y=0;r=1.44;flat=.676;break
 case 12:X=(cx-x)/scale;Y=(cy-y)/scale;r=.93;theta=angle+.69;flat=.74;break
 case 13:X=D;Y=V-27*open;r=.98;theta=-.42+.31*sin(t*3);break
 }
 if(id===13){
  g.save();g.translate(X,Y);g.rotate(-.63-t*.2)
  g.beginPath();g.arc(0,0,91,-1.39,1.39,true);g.bezierCurveTo(-69,65,-70,-65,16,-90)
  g.fillStyle=wash(g,0,-90,0,90,light,edge,'#c2fff0');g.fill()
  arc(g,97,edge,.74,1.2,4.98);g.restore()
 }
 if(id===7)for(let i=0;i<5;i++){
  g.beginPath();g.moveTo(-148,-18+6*i)
  g.bezierCurveTo(-21,-141+7*i,47,69+8*i,158,-66+9*i+20*sin(t*6))
  g.strokeStyle=shade(edge,.75);g.lineWidth=1;g.stroke()
 }
 if(id===8||id===13){
  // Wind and moonlight travel between the staff and the actual aim point.
  const a=out(px(t/.39))
  for(let j=0;j<3;j++){
   g.beginPath();g.moveTo(0,-28)
   g.quadraticCurveTo(D*.57*a,V*.5*a-33-22*sin(6*t+j),D*a,V*a)
   g.strokeStyle=shade(light,.55);g.lineWidth=2-j*.7;g.stroke()
  }
 }
 g.translate(X,Y);g.rotate(theta)
 if(id===12)g.translate(86*open,0)
 glowAt(g,mid,0,0,138,.88)
 const z=r*(.33+.67*open)
 g.scale(id===1?-z:z,z*flat)
 g.globalAlpha*=id===11?.72:.92
 spirits[id](g,t)
 g.restore()
}
// Air pass. Short attacks scatter debris, sustained spells let it orbit.
// No random allocations or timer callbacks per particle.
export function wake(g,s){
 if(!s||s.blade)return
 const {id,x,y,dx,dy,cx,cy,angle,t,alpha,scale,low}=s
 const [,mid,c,edge]=tones[id],count=low?7:17
 g.save();g.globalAlpha=alpha
 g.translate(x,y);g.scale(scale,scale)
 for(let i=0;i<count;i++){
  const j=i*.61803399%1,a=i*2.4+t*(.6+j),k=px((t-j*.33)*1.11)
  if(!k||id===12&&k>=1)continue
  const d=(61+68*j)*out(k),p=d*cos(a),q=d*.64*sin(a)-28
  g.save()
  g.globalAlpha*=px(k*8)*(.74+.26*cos(t*7+i))
  switch(id){
  case 1:case 3:case 12:{
   const cut=id===12
   if(cut){g.translate((cx-x)/scale,(cy-y)/scale);g.scale(1,.74);g.rotate(angle)}
   const X=cut?j*132:p,Y=cut?(i%2?1:-1)*d*.46:q
   g.globalAlpha*=px((1-k)*4);g.translate(X,Y-63*sin(k*PI));g.rotate(a+6*k)
   poly(g,[-6,-2,0,-6,7,1,1,5],mid)
   poly(g,[-6,-2,0,-6,7,1,-1,-1],edge)
   glowAt(g,c,0,0,13,.54);break
  }
  case 4:case 10:{
   const X=1.38*p,Y=q+20-85*k,r=1.7+j*6
   g.translate(X,Y);arc(g,r,shade('#b1ffff',.76),1)
   dot(g,-r*.32,-r*.42,r*.23,edge);glowAt(g,c,0,0,r,.57);break
  }
  case 7:{
   g.translate(p*1.54,q);g.rotate(-.4)
   g.scale(1,.66);dot(g,0,0,3,edge)
   line(g,[2,0,2,-16,7,-11],c,1.6);break
  }
  case 8:{
   g.translate(dx/scale+p,dy/scale+q);g.rotate(.28)
   const h=41*(1-k)+5
   poly(g,[-2,0,0,-h,3,0,0,14],wash(g,0,-h,0,14,mid,edge,c))
   line(g,[0,-h,0,13],edge,.85);break
  }
  case 9:{
   const b=a*.35+i*tau/count
   g.translate(0,-69);g.rotate(b);g.translate(0,-31-103*k)
   poly(g,[-4,0,0,-18,4,0,0,-4],edge)
   line(g,[0,-7,0,29],c,1.3);break
  }
  case 11:{
   g.translate(p*1.19,q);g.rotate(a+6*t)
   g.scale(.5+Math.abs(sin(t*3+j)),1)
   g.beginPath();g.moveTo(0,9);g.bezierCurveTo(-19,-10,11,-16,0,9)
   g.fillStyle=wash(g,0,9,0,-10,mid,c,'#fff5cc');g.fill();break
  }
  case 13:{
   const f=out(px(k*1.5))
   g.translate(dx/scale*f+p,dy/scale*f+q+10);g.rotate(sin(a))
   const r=.46+j*1.1;g.scale(r*(.68+.32*cos(12*(t+j))),r)
   // At this distance the large wing veins would alias into a white disc.
   poly(g,[-9,-7,-3,-6,0,-1,3,-6,9,-7,5,0,2,1,4,4,3,6,0,2,-3,6,-4,4,-2,1,-5,0],i%3?c:edge)
   star(g,0,0,3,edge);break
  }
  default:star(g,p,q,5,edge,a)
  }
  g.restore()
 }
 g.restore()
}
