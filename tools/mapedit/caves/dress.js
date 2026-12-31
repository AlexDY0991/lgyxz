// Things more than one map uses.
/** The shell of the wreck round its holds: ribs, planking, keel timbers, the sea in the bilge. */
export function hull({box,put,tube,R,rr,M,T}){
 // the sea in the bilge, planking under it, the ribs of the hull either side
 box(-1900,-1500,1900,1500,-190,-150,M.dark,M.dark);{const w=put(new T.PlaneGeometry(4200,4200),M.water,0,-62,0,0,-Math.PI/2);w.castShadow=false}
 const side=(u)=>{const t=(u+1420)/2840;return 930*Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(0,t*.86+.09))),.62)}
 for(const s of[-1,1])for(let k=0;k<34;k++){const u=-1390+k*84;if(s>0&&(k>17&&k<24))continue;const e=side(u),h=s<0?1:.5,m=[];for(let i=0;i<=6;i++){const a=i/6;m.push([u,-150+a*a*(s<0?430:230),s*(e*.74+a*e*.34)])}tube(m,s<0?15:12,M.wood,14)}
 for(const s of[-1,1])for(let j=0;j<(s<0?16:7);j++)for(let k=0;k<33;k++){if(R()<(s<0?.07:.16)||s>0&&k>16&&k<24)continue;const u=-1348+k*84,e=(side(u-42)+side(u+42))/2,a=(j+.4)/(s<0?16:10),y=-150+a*a*(s<0?430:230),v=s*(e*.76+a*e*.34+8),e0=side(u-42),e1=side(u+42);const o=put(new T.BoxGeometry(88,27,7),j%2?M.dark:M.wood,u,y,v,Math.atan2(-(e1-e0)*s*(.76+a*.34),84),s*(.95-a*.75));o.receiveShadow=true}
 for(let k=0;k<32;k++){const u=-1348+k*84,e=side(u)*.74;box(u-7,-e,u+7,e,-90,-57,M.dark,M.dark)}box(-1330,-14,1330,14,-90,-52,M.dark,M.dark)
 // posts and beams that carried the deck above
 for(let u=0;u<0;u+=200){for(const v of[-78,100]){box(u-7,v-7,u+7,v+7,-60,96,M.wood,M.dark)}if(R()<.6)put(new T.BoxGeometry(11,11,rr(120,190)),M.wood,u,100,rr(-20,40),rr(-.1,.1),rr(-.1,.1))}
}
/** The skull of a whale lying on its jaw, nose to the south; the way goes in under it. */
export function skull({put,tube,box,M,T},u,v,y,r){
 const o=put(new T.SphereGeometry(r,28,18),M.bone,u,y+r*.52,v-r*.5);o.scale.set(.92,.62,.95)
 const q=put(new T.SphereGeometry(r*.62,24,14),M.bone,u,y+r*.42,v+r*.42);q.scale.set(.8,.42,1.35)
 for(const s of[-1,1]){tube([[u+s*r*.75,y+r*.3,v-r*.4],[u+s*r*.95,y+r*.12,v+r*.3],[u+s*r*.62,y+r*.1,v+r*1.05],[u+s*r*.18,y+r*.12,v+r*1.35]],r*.1,M.bone,20);const e=put(new T.SphereGeometry(r*.2,14,10),M.dark,u+s*r*.66,y+r*.52,v-r*.02);e.scale.set(.6,1,1)}
}
/** Lamps, jars and stones round the edge of every room, so that none stands bare. */
export function dress({clutter,lantern,rubble,heap,P,rr},{sand=0,skip='',lamps=2,n=1}={}){
 for(const [k,[u0,v0,u1,v1,y]] of Object.entries(P.rooms)){if(skip.includes(k))continue;const L=u1-u0,D=v1-v0
  clutter(u0+14,v0+12,u1-14,v0+26,y,Math.round(L/34*n));clutter(u0+12,v0+30,u0+26,v1-24,y,Math.round(D/44*n));clutter(u0+20,v1-24,u1-20,v1-12,y,Math.round(L/60*n))
  if(lamps>0)lantern(u0+30,v0+D*.62,y);if(lamps>1)lantern(u1-70,v0+34,y);if(lamps>2&&L>700)lantern(u0+L*.45,v1-90,y)
  rubble(u1-60,v1-70,y,10,40);if(sand){heap(u0+30,v0+20,y,60*sand,.34);heap(u1-40,v1-30,y,74*sand,.3);if(L>600)heap(u0+L*.55,v0+8,y,56*sand,.36);if(D>420)heap(u0+6,v0+D*.45,y,60*sand,.3)}}
}
/** Statues along the walls, and where each is spoken to. */
export const figures=list=>Object.fromEntries(list.flatMap(([u,v,y],i)=>[['statue'+(i+1),[u+4,v+52,y]],['statue'+(i+1)+'h',[u,v,y+50]]]))
export const doorsAt=list=>Object.fromEntries(list.flatMap(([u,v,y],i)=>[['door'+(i+1),[u,v+58,y]],['door'+(i+1)+'h',[u,v,y+34]]]))
