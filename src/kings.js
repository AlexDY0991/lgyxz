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
 *   suit      没人穿的空矿服    lamplighter 掌灯人
 * Under the other fields: ten more people on the same bones, and what is not
 * a person (`wild`), whose bones and motions are in creatures.js. */
/** What they wear until their own body has come down the wire. */
export const standIn={delver:'warden.brass',listener:'scribe.vigil',headless:'warden.ice',taxer:'warden.brass',pourer:'warden.brass',tally:'soldier.mine',suit:'soldier.mine',lamplighter:'soldier.mine',
 carver:'soldier.mine',icecutter:'soldier.ice',drownling:'soldier.ice',prior:'soldier.mine',scholar:'soldier.mine',nightwatch:'soldier.sand',mender:'soldier.sand',hourman:'soldier.sand',puppet:'soldier.bazaar',backward:'soldier.night',
 beetle:'crab',hermit:'crab',scorpion:'crab',otter:'hound',sandcat:'hound',golden:'hound',camel:'hound',ropesnake:'moss',copyhand:'moss',candle:'moss',waterjar:'jar',snowman:'moss',ashmoth:'moth',blindfish:'ray',lampfish:'ray',underice:'crab'}
/** Whose hall this is: its body is asked for at the door, not when he stands up. */
export const hallOf={6:'curator',47:'keeper',73:'delver',77:'listener',82:'headless',85:'taxer',87:'pourer'}
/** The same for bodies that a map gives to a shared model (wreckRole). */
export const holdOf={71:['suit','lamplighter','beetle','ashmoth'],72:['suit','lamplighter','beetle','ashmoth'],73:['suit','lamplighter','beetle','ashmoth'],74:['soaked','tally','ropesnake'],75:['soaked','tally','ballast','ropesnake'],
 76:['hermit','blindfish','lampfish','carver'],77:['hermit','blindfish','lampfish','carver'],78:['otter','drownling','icecutter'],79:['otter','drownling','icecutter','underice'],80:['candle','copyhand','scholar','prior'],81:['candle','copyhand','scholar','prior'],82:['candle','copyhand','scholar','prior'],
 83:['puppet','waterjar','sandcat','nightwatch'],84:['puppet','waterjar','sandcat','nightwatch'],85:['puppet','waterjar','sandcat','nightwatch'],86:['backward','scorpion','hourman','mender'],87:['backward','scorpion','hourman','mender']}
/** Bones whose own pieces stay on when a painted body goes on. */
export const carried=new Set(['stave','dial','needle','steelyard','fan','volumeL','volumeR','wound','bell','pan','bulbL','bulbR','pool','tether','crate','oil'])

const rig=(file,height,stand,hips,neck,shoulder,elbow,wrist,fingers,hip,waist,pit,more)=>({live:true,file,height,stand,hips,chest:hips+.1,neck,crown:height,
 shoulder,elbow,wrist,fingers,hip,knee:.31,ankle:.085,toe:.05,waist,armpit:[shoulder[0]-.03,shoulder[0]+.02],yoke:[pit,pit+.03],collar:[neck,neck+.03],
 seam:[-.06,.12],split:.07,tint:.8,metal:.15,grips:'R',handZ:.02,legZ:0,...more})
const own=(file,height,stand,more)=>({live:true,wild:true,file,height,stand,tint:1.05,metal:.15,...more})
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
 ballast:rig('ballast',.996,2.24,.6,.885,[.165,.8],[.235,.665],[.29,.54],[.33,.41],[.1,.5],.61,.69,{tint:1.35,iron:[.86,.8,.74],spread:.3,keel:[.57,.63]}),
 // The people of the other caves. `crate`: what is on the back has its own bone.
 carver:rig('carver',1.128,1.74,.59,.94,[.12,.885],[.205,.77],[.3,.625],[.365,.475],[.1,.5],.675,.77,{knee:.28,spread:.2,tint:1.15,crate:[.68,-.1]}),
 icecutter:rig('icecutter',1.11,1.86,.56,.92,[.13,.87],[.22,.715],[.3,.61],[.338,.488],[.1,.5],.64,.75,{knee:.28,spread:.22,tint:1.35,grips:'LR'}),
 drownling:rig('drownling',1.143,1.64,.62,.965,[.125,.91],[.2,.787],[.284,.64],[.357,.51],[.085,.55],.7,.8,{tint:1.1,spread:.16}),
 prior:rig('prior',1.125,1.94,.6,.925,[.125,.89],[.21,.745],[.3,.615],[.335,.485],[.085,.54],.68,.79,{tint:1.15,spread:.16}),
 scholar:rig('scholar',1.13,1.86,.6,.955,[.135,.88],[.215,.74],[.305,.615],[.355,.48],[.09,.54],.645,.785,{tint:1.05,spread:.16,grips:''}),
 nightwatch:rig('nightwatch',1.108,1.84,.58,.955,[.13,.88],[.215,.745],[.285,.625],[.345,.47],[.09,.5],.655,.775,{knee:.27,tint:1.15,spread:.16,grips:'R'}),
 backward:rig('nightwatch',1.108,1.84,.58,.955,[.13,.88],[.215,.745],[.285,.625],[.345,.47],[.09,.5],.655,.775,{knee:.27,tint:.34,spread:.16,grips:''}),
 hourman:rig('hourman',1.132,1.82,.6,.97,[.13,.895],[.2,.735],[.28,.59],[.313,.47],[.085,.54],.69,.82,{knee:.29,tint:1.15,metal:.5,spread:.16,grips:''}),
 mender:rig('mender',1.08,1.86,.53,.83,[.125,.79],[.22,.66],[.295,.52],[.338,.41],[.1,.46],.585,.69,{knee:.26,tint:1.1,spread:.2,grips:'',crate:[.64,-.12]}),
 puppet:rig('puppet',1.142,1.42,.52,.885,[.125,.82],[.212,.675],[.3,.56],[.354,.44],[.095,.42],.61,.765,{knee:.288,tint:1.1,spread:.16,grips:''}),
 // Not people: a file, how tall, how large in the game. Bones in creatures.js.
 beetle:own('beetle',.59,.86),hermit:own('hermit',.69,1.06),otter:own('otter',.34,.6,{tint:1.25}),copyhand:own('copyhand',1.1,1.55),
 camel:own('camel',.98,2.05),golden:own('golden',.86,1.25,{tint:.95,metal:.45,dye:[1,.72,.3]}),ropesnake:own('ropesnake',.78,1.2,{tint:1.35}),ashmoth:own('ashmoth',.68,1.05,{tint:1.3}),
 sandcat:own('sandcat',.98,1.02,{tint:.95}),candle:own('candle',1.08,1.25,{tint:.9}),underice:own('underice',.385,1.05,{tint:1.15}),snowman:own('snowman',.9,1.36,{tint:1.2}),
 scorpion:own('scorpion',.7,1.12,{tint:1.15}),
 lampfish:own('lampfish',.645,1.16,{tint:1.1}),blindfish:own('blindfish',.443,.72,{tint:1}),waterjar:own('waterjar',1.06,1.32,{tint:1.1})
}
