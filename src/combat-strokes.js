/** Camera-space brush ribbons, actual joint paths and contact debris.
 * Only samples the rendered pose. No timer, hit prediction or lighting pass. */
import {substance} from './strike-response.js'
import {S,U} from './core.js'
import {px,out,PI,tau,sin,cos,shade,line,poly,glowAt,arc,dot} from './ink.js'
const up=Math.sqrt(1-S*S)
const n=i=>.5+.5*sin(i*71.29+cos(i*23.31)*5.09)
const copper=['#cc4416','#ffab41','#fff7cc'],jade=['#067668','#57e6cb','#fff9c5']
const ice=['#1c71ca','#73ddff','#efffff'],plum=['#71339b','#d598ff','#fff1ff']
const palettes=[null,copper,ice,jade,ice,jade,plum,copper,ice,copper,plum,copper,copper,jade]

// A pointed, curved cut drawn in passes from dark lacquer to a warm tip.
// The slit opens from the contact and closes from the trailing end.
function brush(g,r,k,tone,tilt,width){
 const travel=out(px(k*2.35)),a=px((k-.16)*1.21),b=.28+.72*travel
 const f=(1-k)**.65
 g.save();g.rotate(tilt);g.scale(r,r)
 for(let j=0;j<7;j++){
  const h=(j===0?.205:j===1?.123:j===2?.028:.011)*width*f
  const offset=j<3?0:(j%2?-1:1)*(.09+.16*n(j))*width
  const start=a+.1*n(j)*j/7,end=b-.14*n(j+9)*j/7
  if(end<=start)continue
  const x=t=>2*t-1,y=t=>.58*x(t)**2-.124+offset+.035*sin(15*t+j)*(j<3?0:1)
  const p=(start+end)*.5,c=2*y(p)-(y(start)+y(end))*.5
  g.beginPath();g.moveTo(x(start),y(start))
  g.quadraticCurveTo(x(p),c+h,x(end),y(end))
  g.quadraticCurveTo(x(p),c-h*.48,x(start),y(start))
  g.fillStyle=shade(tone[j>2?1:j],f*(j===0?.58:j<=2?.96:.68));g.fill()
 }
 g.restore()
}
function fragments(g,k,r,seed,P,count,fall){
 const progress=out(k)
 for(let j=0;j<count;j++){
  const z=seed+j*7,a=(n(z)-.5)*2.72+(j%5===0?PI:0)
  const d=(.12+progress*(.62+n(z+1)))*r
  const x=d*cos(a),y=d*sin(a)*.84+r*k*k*fall
  const l=r*(.038+.169*n(z+2))*(1-k)
  g.save();g.translate(x,y);g.rotate(a+(j%3?0:5*k))
  const w=l*(j%3?.103:.37)
  poly(g,[-l,0,l*.17,-w,l*.58,0,0,w],P[j%2+1])
  if(j%3===0)poly(g,[-l,0,l*.17,-w,l*.58,0],P[0])
  g.restore()
 }
}
// Small hits borrow one detail from the hero's big picture. Replaces the
// three generic brush marks and part of the debris, within the same budget.
function signature(g,id,k,r,P,bias,heavy){
 const f=1-k,d=out(k),b=1-d
 g.save();g.scale(r,r)
 switch(id){
 case 1: // A spear thrust ends in an open shield.
  g.translate(.18*d,0)
  for(const s of [-1,1])poly(g,[.46,0,.12,.56*s,-.27,.82*s,-.11,.53*s,.34-.2*b,0],P[1])
  poly(g,[-1.34*f,0,-.11,-.081,.92*d,0,-.11,.081],P[2]);break
 case 2:case 9:{
  // Blue converging fletching and golden light breaking out along the shaft.
  const n=id===2?3:7
  for(let j=0;j<n;j++){
   g.save();g.rotate((j-(n-1)/2)*(id===2?.32:.42))
   const t=id===2?-.78+.4*d:.34+.59*d
   poly(g,[t-.49*f,-.11*f,t+.48*f,0,t-.49*f,.11*f,t-.27*f,0],j%2?P[1]:P[2]);g.restore()
  }
  poly(g,[-1.32*f,0,0,-.074,.99,0,0,.074],P[2]);break
 }
 case 3:
  g.scale(.54,1);arc(g,.38+.77*d,P[1],.13*f,-1.8,1.8)
  for(let j=-1;j<=1;j++)line(g,[-.89,.23*j,.69,.29*j],P[2],.051*f)
  break
 case 4:case 10:
  for(let i=0;i<5;i++){
   const x=cos(i*2.4)*(.34+d),y=sin(i*2.4)*(.35+.71*d)-.27*k
   g.save();g.translate(x,y)
   if(id===4)g.scale(.36,1)
   arc(g,(.11+i*.029)*f,P[1],.045*f);dot(g,-.058,-.065,.044*f,P[2]);g.restore()
  }
  if(id===4)brush(g,.88,k,P,.49,.64)
  break
 case 7:
  for(let i=-1;i<=1;i++){
   const y=i*.16
   g.beginPath();g.moveTo(-.94,y)
   g.quadraticCurveTo(0,y+sin(k*14+i)*.61*f,1.18,y)
   g.strokeStyle=i?P[1]:P[2];g.lineWidth=.035*f;g.stroke()
   dot(g,.39+d*.56,y,.088*f,P[2])
  }
  break
 case 8:
  g.rotate(k*bias*.46)
  for(let i=0;i<6;i++){
   g.rotate(PI/3)
   const x=.42+.87*d,y=.127*f
   poly(g,[.17,0,x*.69,-y,x,0,x*.69,y],P[1])
   poly(g,[.17,0,x*.69,-y,x,0],P[2])
  }
  break
 case 11:
  brush(g,1.25,k,P,.53*bias,.77)
  for(let j=0;j<5;j++){
   g.save();g.rotate(1.2566*j+.39*k);g.translate(.42+.71*d,0);g.rotate(k*2)
   g.beginPath();g.moveTo(-.24,0);g.bezierCurveTo(.34,-.32*f,.13,.29*f,-.24,0)
   g.fillStyle=j%2?'#ff7593':'#ffe3bd';g.fill();g.restore()
  }
  break
 case 12:
  brush(g,1.48,k,P,bias*(.74-.64*k),1.18)
  brush(g,.98,k,P,bias*(heavy?-.72:.4),.5);break
 case 13:
  for(const side of [-1,1]){
   g.save();g.scale(1,side);g.rotate(.22*d)
   poly(g,[0,0,-.39,-.55,-.24,-.8,.03,-.44,.74,-.92,.64,-.44],P[1])
   poly(g,[0,0,.74,-.92,.44,-.24],P[2]);g.restore()
  }
  break
 }
 g.restore()
}
// Local hits only. Use the attack bearing and keep the centre of the
// target legible, even when the weapon arrives during a boss cast.
export function contactStroke(g,e,k,P,vis){
 const hero=e.hero,melee=hero===1||hero===3||hero===11||hero===12
 const heavy=e.heavy||e.crit,angle=Math.atan2(cos(e.a)*S,sin(e.a))
 const radius=(heavy?35:21)*(e.crit?1.16:1),bias=e.salt%2?1:-1
 const f=1-k
 g.save()
 g.globalAlpha*=vis.risk?.57:1
 g.translate(0,vis.actors.get(e.who)?.boss?-8:0)
 g.rotate(angle)
 // One short, dark value step makes the edge survive pale maps.
 g.globalCompositeOperation='source-over'
 const personal=!vis.risk&&!vis.frame?.threats?.length&&!e.key?.endsWith('R')&&(hero>=1&&hero<=4||hero>=7&&hero<=13)
 if(personal)signature(g,hero,k,radius,P,bias,heavy)
 else if(melee){
  brush(g,radius*1.31,k,P,bias*(.51-.37*k),1)
  if(heavy)brush(g,radius*.98,px(k*1.38),P,-bias*.58,.58)
 }else if(hero===2||hero===9){
  poly(g,[-radius*f,0,0,-2*f,radius*.8*f,0,0,2*f],P[1])
 }else{
  for(let i=0;i<3;i++)brush(g,radius*.74,k,P,i*tau/3+k,.55)
 }
 g.globalCompositeOperation='lighter'
 glowAt(g,P[0],0,0,radius*.94,.42*f*f)
 glowAt(g,P[1],0,0,radius*1.62,f**5*.77,radius*.056)
 if(e.impact&&!vis.risk&&!vis.frame?.threats?.length){g.save();g.rotate(-angle);scatter(g,k,e);g.restore()}
 else fragments(g,k,radius,e.salt,P,personal?(heavy?9:4):heavy?14:7,.44)
 if(heavy&&k<.36){
  const d=radius*(1-k/.36)
  poly(g,[-.64*d,0,0,-1.34,1.23*d,0,0,1.34],P[2])
 }
 g.restore()
}

// Convert a point along a bone's local Y axis to map space. Reproject
// history each frame so that a camera pan cannot stretch a sword trail.
export function tip(b,y){
 const m=b.matrixWorld.elements
 return {x:U*(m[12]+m[4]*y),y:U*((m[14]+m[6]*y)*S-(m[13]+m[5]*y)*up)}
}
function trail(g,v,a,bone,length,P,strength){
 const t=v.time,head=tip(bone,length),base=tip(bone,.12*length)
 let h=a.inkHistory
 if(!h||h.joint!==bone||t-h.at>.12||t<h.at||Math.hypot(h.x-head.x,h.y-head.y)>77)
  h=a.inkHistory={joint:bone,path:[]}
 const path=h.path
 if(t!==h.at)path.push({head,base,t})
 h.at=t;h.x=head.x;h.y=head.y
 while(path.length>10||path[0]?.t<t-.145)path.shift()
 if(path.length<2)return
 g.save();g.globalCompositeOperation='lighter'
 let prev
 for(const q of path){
  const [x,y]=v.screen(q.head),[u,w]=v.screen(q.base),f=px(1-(t-q.t)/.145)
  const cx=x+(u-x)*.52*f,cy=y+(w-y)*.52*f
  if(prev){
   const [X,Y,A,B]=prev
   g.globalAlpha=f*strength
   poly(g,[X,Y,x,y,cx,cy,A,B],shade(P[0],.34))
   line(g,[X,Y,x,y],P[1],v.scale*f*.86)
   line(g,[X*.89+A*.11,Y*.89+B*.11,x*.89+cx*.11,y*.89+cy*.11],P[2],.89)
  }
  prev=[x,y,cx,cy]
 }
 g.restore()
}
// Draw along the boss's actual moving focus. Strands draw inward during
// preparation and scatter in the direction of release; no floor outline.
function gather(g,v,u,anchor,offset){
 const wind=u.pose==='wind',phase=px(u.phase||0)
 if(!wind&&u.pose!=='slam'||!phase||!wind&&phase>.45)return
 const [x,y]=v.screen(tip(anchor,offset))
 const P=u.cast?.blue?ice:u.model==='stag'?jade:copper
 const power=wind?phase:1-phase/.45
 const a=Math.atan2(S*cos(u.a||0),sin(u.a||0))
 g.save()
 g.translate(x,y);g.scale(v.scale,v.scale);g.rotate(a)
 g.globalCompositeOperation='lighter'
 g.globalAlpha=power*(v.risk?.54:.87)
 glowAt(g,P[0],0,0,18+power*9,.63)
 glowAt(g,P[1],0,0,8*power,.76)
 for(let j=0;j<12;j++){
  const k=wind?(phase*1.4+n(j))%1:phase/.45
  const d=(wind?1-k:out(k))*(16+24*n(11+j))
  const angle=wind?j*2.399+k*1.25:(n(j)-.5)*1.6
  const x=d*cos(angle),y=d*sin(angle)*.61
  const l=(wind?2.7:7.2)*sin(PI*k)
  g.save();g.translate(x,y);g.rotate(angle+(wind?-.81:0))
  poly(g,[-l,0,0,-.58,l,0,0,.58],P[j%2+1])
  if(j%3===0)glowAt(g,P[1],0,0,3,.79)
  g.restore()
 }
 g.restore()
}
function coronation(g,v,a,u){
 const t=v.time,k=u.pose==='wind'?px(u.phase):0
 const [x,y]=v.screen(tip(a.chime,-.29))
 g.save();g.translate(x,y);g.scale(v.scale,v.scale)
 g.globalCompositeOperation='lighter'
 const r=10+4*sin(PI*k),power=.17+.56*k
 glowAt(g,'#36e3cb',0,0,19,power)
 for(let i=0;i<9;i++){
  const θ=t*.69+i*tau/9
  const d=r+.8*cos(t*3+θ)
  g.beginPath();g.arc(0,0,d,θ,θ+.44)
  g.strokeStyle=shade('#ffe9a1',power);g.lineWidth=.42;g.stroke()
  const j=θ+.53
  glowAt(g,'#ffe07a',cos(j)*d,sin(j)*d,1.61,power)
 }
 g.restore()
}
// Front layer after the 3D scene, below warning symbols, names and damage.
// Grip names come from the rig, independent of the facing camera.
// A shield is on heldR. Its companion pole or sword is on heldL.
const reaches=[0,1.54,.62,.14,.75,0,0,.42,.86,.62,.76,.8,1.2,.53]
export function weaponJoint(id){return id===2||id===9||id===3?'heldR':'heldL'}
// Sample the launch point once after the current skeleton is posed.
// A ricochet starts on another target and must never return to the hand.
export function launchPoint(e,vis){
 if(e.origin!==undefined)return e.origin
 const id=e.basic||Number(e.key?.slice(1,3))
 if(e.source!==vis.me?.id||![2,4,8,9,10,13].includes(id))return
 const actor=vis.view?.actors?.get(e.source)
 if(!actor?.group?.visible)return
 e.origin=null
 const hand=actor.space.getObjectByName(weaponJoint(id))
 if(!hand)return
 const p=tip(hand,id===2||id===9?0:reaches[id])
 if(Math.hypot(e.x-vis.me.x,e.y-vis.me.y)>10||Math.hypot(p.x-e.x,p.y-e.y)>46)return
 return e.origin={x:p.x-e.x,y:p.y-e.y+14}
}
export function weaponPaths(v,g){
 const view=v.view
 if(v.reduced||view.strained||view.quality==='low'||!view.actors)return
 for(const u of v.frame.units){
  const me=u.id===v.me?.id
  if(!me&&!u.boss)continue
  const a=view.actors.get(u.id)
  if(!a?.group?.visible)continue
  const stag=u.model==='stag'
  if(stag&&!u.dead&&!u.stagger){
   a.chime??=a.space.getObjectByName('shrine')
   if(a.chime)coronation(g,v,a,u)
  }
  if(!me&&u.boss&&!u.stagger&&!u.dead&&(u.pose==='wind'||u.pose==='slam')){
   a.focusBone??=a.chime||a.space.getObjectByName('stave')||a.space.getObjectByName('neck')
   if(a.focusBone)gather(g,v,u,a.focusBone,stag?-.26:a.focusBone.name==='stave'?.76:0)
  }
  const active=me?['attack','attack2','attack3','Q','E','R'].includes(u.pose):u.pose==='slam'||u.pose==='wind'&&u.phase>.67
  if(!active||u.dead||u.stagger){a.inkHistory=null;continue}
  a.sweepBone??=a.space.getObjectByName(me?weaponJoint(u.kind||u.model):stag?'shrine':'stave')||false
  if(!a.sweepBone)continue
  trail(g,v,a,a.sweepBone,me?reaches[u.kind||u.model]||.7:stag?-.36:.817,me?palettes[u.kind]||copper:stag?jade:ice,v.risk?.41:.91)
 }
}

// A broken bell sheds cold splinters. A defeated chief releases the light
// in its core as rising gilt leaves. Never create a ring on the playfield.
export function release(g,e,k,small,reduced){
 if(small||reduced||e.small||!e.fracture&&!e.big)return
 const dead=e.type==='death',P=dead?copper:ice,d=out(k),f=1-k
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=f
 g.translate(0,-15)
 if(dead){
  glowAt(g,'#ffae43',0,-24*d,18,.63*f,52*d)
  for(let i=0;i<21;i++){
   const a=i*81.13,x=(12+23*n(i))*sin(a+d*1.85)*d
   const y=-d*(19+43*n(i+1))+6*cos(a+d*3)
   g.save();g.translate(x,y);g.rotate(a+5*d)
   const l=(1.15+3*n(i+5))*f
   poly(g,[-l,0,0,-l*.42,l,0,.09*l,l*.35],P[1+(i%2)])
   g.restore()
  }
 }else{
  for(let j=0;j<3;j++){
   g.save();g.rotate(j*tau/3+.41)
   fragments(g,k,28,j*11,P,6,.43);g.restore()
  }
  glowAt(g,'#71efff',0,0,58*f,.59*f,2.4)
 }
 g.restore()
}

// Project once, on the damage frame. Detached fragments keep flying from
// this point even when the struck actor is already turning or retreating.
export function locateContact(e,vis){
 if(e.impact)return e.impact
 const target=vis.actors.get(e.who)
 if(!target?.foe||target.player||target.dead||target.boss||target.cast||target.stagger)return
 const actor=vis.view?.actors?.get(target.id)
 if(!actor?.group.visible)return
 const chest=actor.impactBone??=actor.space.getObjectByName('chest')
 if(!chest)return
 const p=tip(chest,.19)
 // Large server corrections should never pull the visible hit to another enemy.
 if(Math.abs(p.x-e.x)>22||Math.abs(p.y-e.y)>40)return
 const inset=Math.min(8,(target.radius||7)*.72)
 return e.impact={x:p.x-e.x-sin(e.a)*inset,y:p.y-e.y-cos(e.a)*inset*S,kind:substance(target.model)}
}
const shards={
 metal:['#782905','#ffa329','#fffadb'],glass:['#114d8a','#5cddff','#eeffff'],
 stone:['#38201a','#a67656','#fff3c1'],wood:['#5e2611','#df8c36','#ffebad'],
 hide:['#52241e','#f38947','#ffe5a4']
}
function scatter(g,k,e){
 const kind=e.impact.kind,C=shards[kind],metal=kind==='metal',soft=kind==='hide'
 const heavy=e.heavy||e.crit,R=heavy?39:26,life=1-k
 const a=Math.atan2(S*cos(e.a),sin(e.a))
 const count=soft?6:heavy?14:9
 g.save()
 // Pressed air bows around the point, then tears in two.
 if(k<.65){
  const rise=out(k/.65),width=R*(.13+.55*rise)
  g.save();g.rotate(a)
  for(const side of [-1,1]){
   g.beginPath();g.moveTo(width*.38,0)
   g.quadraticCurveTo(width*.36,width*.87*side,-width*.62,width*1.42*side)
   g.quadraticCurveTo(width*.17,width*.8*side,width*.18,0)
   g.fillStyle=shade(C[2],(1-k/.65)*.76);g.fill()
  }
  g.restore()
 }
 for(let i=0;i<count;i++){
  const id=e.salt+i*27,direction=a+(i%4===0?PI:0)+(n(id)-.5)*2.78
  const speed=R*(.53+1.06*n(id+8)),flight=1-(1-k)**2
  const dx=cos(direction)*speed,dy=sin(direction)*speed*.73
  const x=dx*flight,y=dy*flight-R*(.9+n(id+7))*k*life+R*.61*k*k
  const z=R*(.03+.056*n(id+2))*Math.sqrt(life)
  g.save();g.translate(x,y)
  if(metal||soft){
   // Tangent of the flight curve gives a hot streak with a cold tail.
   g.rotate(Math.atan2(dy*2*life-R*(.9+n(id+7))*(1-2*k)+1.22*R*k,dx*2*life))
   poly(g,[-z*5.7,0,0,-z*.29,z*.92,0,0,z*.17],shade(C[1],life))
   poly(g,[-z*1.7,0,0,-z*.16,z*.56,0,0,z*.12],C[2])
  }else{
   g.globalCompositeOperation='source-over'
   g.rotate(direction+k*(i%2?7:-8))
   const l=z*(kind==='glass'?2.2:kind==='wood'?2.9:1)
   const w=z*(kind==='wood'?.34:.69)
   poly(g,[-l,0,.4*l,-w,l,.4*w,.2*l,w],C[0])
   poly(g,[-l,0,.4*l,-w,.2*l,.34*w],C[1])
   line(g,[-l,0,.4*l,-w],C[2],.36*life)
  }
  g.restore()
 }
 g.restore()
}

// An interrupted seam across the ground, behind the enemy and *under*
// danger marks. Char draws first so the molten core reads on snow as well.
export function emberSeam(g,e,k){
 const a=PI*.5-e.a,stage=px(k*4.1),fade=1-smoothFade(k)
 g.save();g.scale(1,S);g.rotate(a)
 g.globalCompositeOperation='source-over'
 g.globalAlpha*=fade
 // Every ray's char, then every ray's fire: joints never show as beads.
 for(const [tone,wide] of [['#28121ccc',1.5],['#f54813',.72],['#ffe589',.3]])for(let j=-3;j<=3;j++){
  if(wide<.5&&k>=.5)break
  const end=55+15*n(j+42)-Math.abs(j)*3,dir=j*.21,seed=e.salt+j*75
  let x=28+Math.abs(j)*3,y=j*1.3
  for(let i=0;i<6;i++){
   const f=i/6
   if(f>stage)break
   const d=(end-28)*Math.min(stage,(i+1)/6)
   const X=28+d*cos(dir),Y=j*1.3+d*sin(dir)+3.7*(n(seed+i)-.5)
   const size=(j===0?2.6:1.55)*(1-f*.8)
   line(g,[x,y,X,Y],tone,size*wide)
   x=X;y=Y
  }
 }
 g.restore()
}
function smoothFade(t){const p=px((t-.27)/.73);return p*p*(3-2*p)}
