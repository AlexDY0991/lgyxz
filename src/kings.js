/** Seven bosses with painted bodies (art/refs/hunyuan, tools/heroes.py), put
 * on the same way as the heroes'. A body's joints are here, in its own units;
 * what it carries is made in code (regalia.js) and moves in habit().
 *
 *   keeper    第八守钟人    curator  无面馆长      delver  没升井的人
 *   listener  听歌的守墓人  headless 没有头的石像  taxer   还在收税的城主
 *   pourer    倒沙的人 */
/** What they wear until their own body has come down the wire. */
export const standIn={delver:'warden.brass',listener:'scribe.vigil',headless:'warden.ice',taxer:'warden.brass',pourer:'warden.brass'}
/** Whose hall this is: its body is asked for at the door, not when he stands up. */
export const hallOf={6:'curator',47:'keeper',73:'delver',77:'listener',82:'headless',85:'taxer',87:'pourer'}
/** Bones whose own pieces stay on when a painted body goes on. */
export const carried=new Set(['stave','dial','needle','steelyard','fan','volumeL','volumeR','wound','bell','pan','bulbL','bulbR'])

const rig=(file,height,stand,hips,neck,shoulder,elbow,wrist,fingers,hip,waist,pit,more)=>({live:true,file,height,stand,hips,chest:hips+.1,neck,crown:height,
 shoulder,elbow,wrist,fingers,hip,knee:.31,ankle:.085,toe:.05,waist,armpit:[shoulder[0]-.03,shoulder[0]+.02],yoke:[pit,pit+.03],collar:[neck,neck+.03],
 seam:[-.06,.12],split:.07,tint:.8,metal:.15,grips:'R',handZ:.02,legZ:0,...more})
// `prop`: how large the made pieces are beside this body.
export const kings={
 keeper:rig('keeper',1.138,2.06,.6,.9,[.12,.82],[.2,.71],[.285,.605],[.32,.525],[.09,.55],.69,.745,{spread:.12,prop:{stave:.74,dial:.8}}),
 curator:rig('curator',1.156,2.16,.6,.9,[.11,.845],[.19,.72],[.275,.6],[.335,.51],[.07,.57],.69,.74,{spread:.1,prop:{stave:.86},mask:[.055,.045]}),
 delver:rig('delver',1.114,1.98,.54,.93,[.15,.87],[.25,.715],[.315,.6],[.355,.51],[.09,.5],.63,.75,{spread:.16}),
 listener:rig('listener',1.123,2,.58,.965,[.14,.87],[.22,.74],[.3,.63],[.36,.53],[.085,.54],.68,.75,{spread:.16}),
 headless:rig('headless',1.099,1.98,.63,1.05,[.155,.92],[.24,.77],[.31,.66],[.355,.55],[.1,.58],.74,.82,{spread:.2,grips:''}),
 taxer:rig('taxer',1.07,1.9,.5,.93,[.17,.83],[.25,.7],[.315,.62],[.355,.52],[.11,.5],.56,.68,{spread:.3}),
 pourer:rig('pourer',1.164,2.14,.61,.93,[.11,.845],[.195,.72],[.265,.63],[.33,.545],[.07,.57],.72,.76,{spread:.16,grips:'LR'})
}
