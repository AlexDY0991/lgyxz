/** 路上的事: the eight of them, for the rules (wayside.js) and the screen. */
/** min: from which level, call: seconds it waits to be noticed, sec: to finish. */
export const WAYS={
 moth:{name:'引路蛾',min:2,call:45,sec:80,c:'#ffd27a',see:'一只发光的蛾停在你面前，又往前飞',tip:'跟着它走，它会停下来等你'},
 rescue:{name:'被围的守夜人',min:3,call:50,sec:60,c:'#ff9a6a',see:'前面有人被怪物围住了',tip:'把怪物引开或打倒，别让他倒下'},
 thief:{name:'偷钟贼',min:4,call:28,sec:32,c:'#e8c15a',see:'草里钻出一个背着大口袋的小家伙',tip:'追上去打，每打一下它都会掉钱'},
 voice:{name:'背后的喊声',min:6,call:0,sec:20,c:'#9a8cff',see:'背后有人喊救命，是你自己的声音',tip:'别回头，往前走'},
 bells:{name:'三口小钟',min:3,call:60,sec:80,c:'#8fd8ff',see:'三口小钟自己响了起来',tip:'记住它们响的顺序，照着敲一遍'},
 star:{name:'落星',min:2,call:40,sec:26,c:'#a8d8ff',see:'天上有星星要掉下来了',tip:'站进光圈里，接住它'},
 peddler:{name:'驼铃老沙',min:5,call:75,sec:75,c:'#e0b070',see:'路边传来驼铃声',tip:'每样东西每人只卖一次'},
 friend:{name:'同路人',min:4,call:0,sec:150,c:'#8fdcb4',see:'有人跟上了你的脚步',tip:'一起走一段'}
}
/** 差事 (jobs.js): asked for by a bounty or a commission, not met by chance. */
export const JOBS={
 track:{name:'追脚印',c:'#cfe0f2',tip:'顺着脚印往前找'},
 find:{name:'找东西',c:'#ffe08a',tip:'就在这一带，走近了会发光'},
 hold:{name:'守灯',c:'#ffb45e',tip:'点起灯，守满一分钟'},
 escort:{name:'送灯',c:'#ffc766',tip:'陪着灯走，它离了人就停'},
 dig:{name:'挖宝',c:'#ffd27a',tip:'走到画叉的地方，往下挖'}
}
export const wayKinds=Object.keys(WAYS)
export const wayOf=k=>WAYS[k]||JOBS[k]
export const wayKey=k=>'way:'+k
export const met=p=>wayKinds.filter(k=>p.seen?.includes(wayKey(k)))
/** Three things 老沙 sells, and what each costs at a level. */
export const WARES=[
 {id:'oil',name:'磨刀油',line:'10 分钟内伤害 +8%',cost:lv=>20+4*lv},
 {id:'soup',name:'热汤',line:'血药补满，体力回满',cost:lv=>10+2*lv},
 {id:'map',name:'旧地图',line:'圈出最近一处藏着的东西',cost:lv=>25+3*lv}
]
