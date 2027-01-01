// Add weight after clip sampling and before the sole / grip solve. The base
// pose owns reach. This layer only borrows the legs while both feet can plant.
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const bell=(p,a,b,c)=>smooth((p-a)/(b-a))*(1-smooth((p-b)/(c-b)))
// lead foot, hip turn, depth of knee bend, shoulder drive, side lean
const stance={
 1:[1,.32,.41,.28,.11],11:[-1,-.33,.36,.21,-.16],12:[1,.32,.46,.33,.15],
 9:[-1,-.25,.28,.14,-.21],8:[1,.3,.32,.26,.17],13:[-1,.32,.24,.15,-.27],
 7:[1,-.22,.21,.13,.23],10:[-1,.39,.3,.2,-.26]
}
export function castWeight(b,id,action,p,move,beat){
 const spec=stance[id]
 if(!spec||!['Q','W','E','R'].includes(action)||!(p>0&&p<1))return
 const [lead,yaw,depth,drive,roll]=spec
 const big=action==='R',power=big?1:action==='W'?.76:.61
 // The archer's bow is already loose on Q. A heavy sword holds up to
 // release. Its captured clip supplies the turn, so don't turn it twice.
 const blade=id===12&&beat&&!beat.form
 const strike=blade&&beat.charged?.71:id===8&&big?.43:id===9&&action==='Q'?.09:big?.34:.26
 const load=bell(p,0,strike*.63,strike)*power
 const push=bell(p,strike*.62,strike,strike+.27)*power
 const echo=bell(p,strike,strike+.15,1)*power
 const sweep=push-.76*load-.47*echo
 const ground=1-move,drop=(load+.82*echo)*depth*ground
 for(const s of [-1,1]){
  const side=s<0?'L':'R',bend=drop*(1+s*lead*(push-load)*.38)
  b['thigh'+side].rotation.x-=bend
  b['calf'+side].rotation.x+=1.9*bend
  b['foot'+side].rotation.x-=.9*bend
 }
 const twist=yaw*sweep*(blade?.32:1)
 b.hips.rotation.y+=twist*.65*ground
 b.hips.position.z+=.092*sweep*ground
 b.chest.rotation.y+=twist*(1-.65*ground)
 b.chest.rotation.x+=drive*(load-.82*push+.48*echo)
 b.neck.rotation.y-=twist*.74
 b.neck.rotation.x-=drive*(load-.57*push)*.7
 b.chest.rotation.z+=roll*sweep
 if(!big)return
 // Off-hand accents keep a staff in the palm and the bow in its draw plane.
 if(id===1||id===11)b.foreR.rotation.x-=.42*(load-push)
 if(id===7)b.foreR.rotation.z+=.42*(push-echo)
 if(id===10)b.armL.rotation.z-=.48*(push-load)
 if(id===8||id===13)b.foreR.rotation.x+=.61*(load-push)
}
