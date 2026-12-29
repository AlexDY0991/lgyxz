/** 绝活: the one thing each hero does that nobody else can. What it is called,
 * how much of it fills it, and how to tell a player about it. The rules are in
 * knack.js, the picture in knack-art.js, the dial in ui/knackdial.js. */
export const BEAT=1.2
export const KNACKS={
 1:{name:'龙魂',max:3,burst:'龙啸',text:'对着敌人举盾得 1 颗龙魂，还会把他们的攻击引过来；每挡下一次再得 1 颗，护盾挡下的也算。刚举起盾的一瞬间挡下，不受伤，还会立刻反击，多得 2 颗。攒满 3 颗，下一个伤害招式会放出一条龙，撞穿一整条直线。'},
 7:{name:'踩点',max:4,burst:'满拍',text:'脚下的光圈每 1.2 秒合拢一次。合拢的一刻放招就是踩准，音符会追着敌人打；踩空会少一格。踩准 4 次，全队加速，并震开一圈声浪。'},
 8:{name:'结霜',max:0,burst:'碎冰',text:'每次打中敌人都会结一层霜。小怪 3 层冻住，再打一下就碎；首领 8 层直接炸开。结了霜的敌人倒下时，会把旁边的也炸碎。'},
 9:{name:'晨光',max:5,burst:'破晓',text:'在 5 米外用普攻打中，攒 1 道晨光；挨打会掉 1 道。攒满 5 道，下一个伤害招式射出破晓，贯穿一整条直线。'},
 10:{name:'成歌',max:3,burst:'',text:'前三招各是一个音，三个都唱过就成一首歌。最后一个音决定是哪首：第一招是浪歌，打伤敌人；第二招是护歌，给全队护盾；第三招是愈歌，给全队回血。'},
 11:{name:'花瓣',max:5,burst:'落英',text:'招式打中敌人或自己挨打，都会攒花瓣，护盾挡下的也算。满 5 瓣，下一次普攻变成落英：砸开周围的敌人并嘲讽他们，再给身边队友回血。'},
 12:{name:'刀热',max:100,burst:'爆燃',text:'打中敌人，刀会变热，越热出手越快，停手会凉。烧满后，下一个伤害招式爆燃：炸开一圈火，而且几乎立刻就能再放一次。'},
 13:{name:'养蛾',max:6,burst:'扑火',text:'打中带蝶印的敌人，或附近有敌人倒下，就多一只小月蛾。养满 6 只，下一个伤害招式放它们一起扑上去，并给自己和最虚弱的队友回血。'}
}
/** The same as an entry of the skill book. */
export const knackSkill=(h,n)=>KNACKS[n]&&{id:'knack',name:KNACKS[n].name,icon:'face'+n,slot:'绝活',detail:KNACKS[n].text,why:h.name+'独有，一开始就会，不用学也不能换。'}
export const SONGS=['浪歌','护歌','愈歌']
/** How far into the beat a moment is, 0 on it, up to ±.5 half way between. */
export const offBeat=t=>{const u=t/BEAT%1;return u>.5?u-1:u}
/** Heard late rather than early: the ring a player sees is a moment behind. */
export const onBeat=t=>{const u=offBeat(t)*BEAT;return u>-.1&&u<.34}
