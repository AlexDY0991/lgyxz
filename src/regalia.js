/** What the five cave bosses carry. The hands are the painted body's own. */
import {bone,ring,link,curve,lozenge,latheShell,row,freezeParts} from './models.js'
import {walker,held,lock} from './beasts.js'
const PI=Math.PI,half=PI/2,O=[0,0,0],BRASS=0xb98436,PALE=0xf0d79c,WOOD=0x4d3220
const brass=(b,rows,c=BRASS)=>latheShell(b,c,rows,'metal',16)
/** A pick with a head of the ore he went down for. */
function delver(){
 const b=walker(),h=held(b)
 link(h,WOOD,[0,-.5,0],[0,.72,0],.026,.032,'leather')
 for(const y of [-.42,.02,.5])link(h,0x33302e,[0,y,0],[0,y+.06,0],.038,.038)
 link(h,0x3b3a3d,[-.09,.7,0],[.09,.7,0],.062,.062)
 for(const s of [-1,1])lock(h,0x3b3a3d,0xaaa7ad,[[s*.06,.7,0],[s*.26,.69,0],[s*.45,.58,0]],[.062,.046,.004],.8,7,'metal')
 return b
}
/** The cracked bell he keeps his ear to, and the bone he strikes it with. */
function listener(){
 const b=walker(),h=held(b),bell=bone(b.handL,'bell',0,-.08,.03)
 link(h,0x4a3a2c,[0,-.3,0],[0,.4,0],.022,.026,'leather')
 link(h,0x6d5a45,[-.1,.42,0],[.1,.42,0],.055,.06,'leather',10)
 for(const x of [-.08,.06])link(h,0x2e2a28,[x,.42,0],[x+.022,.42,0],.063,.063,'metal',10)
 link(bell,0x5c4630,O,[0,-.12,0],.012,.012,'leather')
 brass(bell,[[-.1,.02],[-.13,.1],[-.2,.15],[-.36,.175],[-.46,.215],[-.5,.235],[-.5,.2]],0x5a4c34)
 ring(bell,0x6f5a34,[0,-.24,0],.163,.008,[half,0,0]);ring(bell,0x6f5a34,[0,-.45,0],.217,.01,[half,0,0])
 curve(bell,0x140f0c,[[.03,-.5,.232],[-.02,-.42,.2],[.035,-.35,.18],[0,-.26,.166]],.012,'cloth',8)
 return b
}
/** Empty hands; a few coals show in the crack in his chest. */
function headless(){
 const b=walker(),g=bone(b.chest,'wound',0,.2,.26)
 for(const [x,y,h] of [[0,.13,.06],[.02,.02,.075],[-.01,-.1,.06]])lozenge(g,0xffb04a,[x,y,0],[.014,h,.02],O,'glow')
 return b
}
/** The long steelyard: a hook and a pan at one end, the weight on its cord. */
function taxer(){
 const b=walker(),h=held(b)
 link(h,0x3a2418,[0,-.6,0],[0,.95,0],.022,.03,'leather')
 for(let i=0;i<9;i++)link(h,PALE,[0,-.5+i*.13,0],[0,-.485+i*.13,0],.033,.033)
 for(const y of [-.6,.9])link(h,BRASS,[0,y,0],[0,y+.06,0],.042,.042)
 const pan=bone(h,'pan',0,.9,0),w=bone(h,'steelyard',0,-.42,0)
 for(let i=0;i<3;i++){const a=i*PI*2/3;link(pan,BRASS,O,[Math.sin(a)*.2,-.42,Math.cos(a)*.2],.006,.006)}
 brass(pan,[[-.41,.215],[-.45,.19],[-.48,.1],[-.485,.001]])
 for(let i=0;i<6;i++)ring(pan,PALE,[.09*Math.sin(i*2.4),-.43+i*.008,.09*Math.cos(i*2.4)],.042,.014,[half+.2*Math.sin(i),0,0])
 link(w,0x6b2320,O,[0,-.2,0],.008,.008,'cloth');brass(w,[[-.2,.03],[-.23,.075],[-.36,.1],[-.4,.085],[-.41,.001]],0x55493a)
 return b
}
/** Half an hourglass in either hand, one always running out. */
function pourer(){
 const b=walker()
 for(const s of ['L','R']){
  const g=bone(b['hand'+s],'bulb'+s,0,-.1,.05)
  // Old green glass above, the sand that is left below it.
  latheShell(g,0x7f948a,[[.16,.014],[.12,.024],[.07,.068],[.02,.084]],'metal',16);latheShell(g,0xb98d50,[[.02,.085],[-.05,.082],[-.085,.064]],'cloth',16)
  brass(g,[[-.08,.09],[-.1,.102],[-.12,.096],[-.125,.001]],0x7a5a2c);ring(g,0x7a5a2c,[0,.16,0],.022,.009,[half,0,0])
  for(let i=0;i<3;i++){const a=i*PI*2/3;curve(g,0x7a5a2c,row(t=>[Math.sin(a)*(.1-.075*t*t),-.09+.25*t,Math.cos(a)*(.1-.075*t*t)],6),.006,'metal',6)}
 }
 return b
}
/** His crate is part of the painted body; this is only what it hangs by. */
function tally(){const b=walker();ring(bone(b.chest,'crate'),0x4a4038,[0,-.02,.05],.045,.012);return b}
const cut=f=>()=>freezeParts(f().root)
export const KINGS={delver:cut(delver),listener:cut(listener),headless:cut(headless),taxer:cut(taxer),pourer:cut(pourer),tally:cut(tally)}
