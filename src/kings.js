/** Seven bosses with painted bodies (art/refs/hunyuan, tools/heroes.py), put
 * on the same way as the heroes'. A body's joints are here, in its own units;
 * what it carries is made in code (regalia.js) and moves in habit().
 *
 *   keeper    第八守钟人    curator  无面馆长      delver  没升井的人
 *   listener  听歌的守墓人  headless 没有头的石像  taxer   还在收税的城主
 *   pourer    倒沙的人
 * Two more stand in the flooded hold (wreck.js), over their own motions:
 *   soaked    泡胀的水手    ballast  压舱的人, stones from the waist down
 * and a clerk who brings his own crate down on the floor (habit):
 *   tally     点货的
 * The star-ore mine keeps two of its own:
 *   suit      没人穿的空矿服    lamplighter 掌灯人 */
/** What they wear until their own body has come down the wire. */
export const standIn={delver:'warden.brass',listener:'scribe.vigil',headless:'warden.ice',taxer:'warden.brass',pourer:'warden.brass',tally:'soldier.mine',suit:'soldier.mine',lamplighter:'soldier.mine'}
/** Whose hall this is: its body is asked for at the door, not when he stands up. */
export const hallOf={6:'curator',47:'keeper',73:'delver',77:'listener',82:'headless',85:'taxer',87:'pourer'}
/** The same for bodies that a map gives to a shared model (wreckRole). */
export const holdOf={71:['suit','lamplighter'],72:['suit','lamplighter'],73:['suit','lamplighter'],74:['soaked','tally'],75:['soaked','tally','ballast']}
/** Bones whose own pieces stay on when a painted body goes on. */
export const carried=new Set(['stave','dial','needle','steelyard','fan','volumeL','volumeR','wound','bell','pan','bulbL','bulbR','pool','tether','crate','oil'])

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
 pourer:rig('pourer',1.164,2.14,.61,.93,[.11,.845],[.195,.72],[.265,.63],[.33,.545],[.07,.57],.72,.76,{spread:.16,grips:'LR'}),
 // `keel`: below this he is stone and does not bend. `pool`: the water in the collar.
 soaked:rig('soaked',1.097,1.44,.62,.985,[.15,.92],[.24,.79],[.325,.645],[.375,.505],[.085,.56],.7,.815,{tint:1.3,spread:.26,grips:'',pool:[1.02,-.015,.62]}),
 // `crate`: the box on his back (part 7) hangs on its own bone, from here.
 tally:rig('tally',1.031,1.78,.46,.735,[.135,.745],[.21,.615],[.275,.5],[.315,.375],[.085,.42],.5,.62,{knee:.24,tint:1.25,spread:.2,grips:'',crate:[.8,-.06]}),
 suit:rig('suit',1.115,1.62,.5,.965,[.13,.9],[.21,.76],[.295,.6],[.36,.46],[.085,.48],.64,.78,{knee:.28,spread:.2,tint:1.2,prop:{stave:.8}}),
 lamplighter:rig('lamplighter',1.108,1.8,.55,.945,[.13,.885],[.225,.73],[.285,.6],[.35,.45],[.08,.54],.68,.78,{spread:.16,tint:1.3,grips:'R'}),
 ballast:rig('ballast',.996,2.24,.6,.885,[.165,.8],[.235,.665],[.29,.54],[.33,.41],[.1,.5],.61,.69,{tint:1.35,iron:[.86,.8,.74],spread:.3,keel:[.57,.63]})
}
