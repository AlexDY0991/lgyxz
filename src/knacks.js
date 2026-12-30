/** 绝活: the one thing each hero does that nobody else can. What it is called,
 * how much of it fills it, and how to tell a player about it. The rules are in
 * knack.js, the picture in knack-art.js, the dial in ui/knackdial.js. */
export const BEAT=1.2
export const KNACKS={
 1:{name:'龙魂',max:3,burst:'龙啸',tip:'举盾攒龙魂，满 3 颗，放招出龙。',text:'举盾、挡下攻击，都能攒龙魂。满 3 颗，下一个伤害招式放出一条龙，撞穿一条直线。敌人打到的一瞬间举盾，不受伤，还会反击。'},
 7:{name:'踩点',max:4,burst:'满拍',tip:'光圈合拢时放招，准 4 次全队加速。',text:'光圈合拢时放招，音符会追着敌人打。踩准 4 次，全队加速，并震开一圈声浪。没踩准也不扣。'},
 8:{name:'结霜',max:0,burst:'碎冰',tip:'打 3 下冻住小怪，再打一下碎冰。',text:'打中敌人会结霜。小怪 3 层冻住，再打一下就碎；首领 8 层炸开。'},
 9:{name:'晨光',max:5,burst:'破晓',tip:'站远普攻攒晨光，满 5 道再放招。',text:'在 5 米外用普攻打中，攒 1 道晨光；挨打少 1 道。满 5 道，下一个伤害招式射穿一条直线。'},
 10:{name:'成歌',max:3,burst:'',tip:'前三招各放一次，唱成一首歌。',text:'前三招各放一次，就唱成一首歌。最后放哪招，就是哪首：第一招伤敌，第二招给全队护盾，第三招给全队回血。'},
 11:{name:'花瓣',max:5,burst:'落英',tip:'打中或挨打攒花瓣，满 5 瓣用普攻。',text:'招式打中敌人、自己挨打，都攒花瓣。满 5 瓣，下一次普攻砸开周围的敌人，并给自己和队友回血。'},
 12:{name:'刀热',max:100,burst:'爆燃',tip:'连着打别停，刀烧满了再放招。',text:'打中敌人，刀会变热，出手更快；停手就凉。烧满后，下一个伤害招式炸开一圈火，很快又能再放。'},
 13:{name:'养蛾',max:6,burst:'扑火',tip:'打带蝶印的敌人，满 6 只再放招。',text:'打中带蝶印的敌人，或附近有敌人倒下，就多一只月蛾。满 6 只，下一个伤害招式放它们扑上去，还能给你和最虚弱的队友回血。'}
}
/** The same as an entry of the skill book. */
export const knackSkill=(h,n)=>KNACKS[n]&&{id:'knack',name:KNACKS[n].name,icon:'face'+n,slot:'绝活',detail:KNACKS[n].text,why:h.name+'独有，一开始就会，不用学也不能换。'}
export const SONGS=['浪歌','护歌','愈歌']
/** How far into the beat a moment is, 0 on it, up to ±.5 half way between. */
export const offBeat=t=>{const u=t/BEAT%1;return u>.5?u-1:u}
/** Early or late, there is room for a thumb. */
export const onBeat=t=>{const u=offBeat(t)*BEAT;return u>-.2&&u<.34}
