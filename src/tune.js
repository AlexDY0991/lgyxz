/** Difficulty knobs. Health: dungeon trash and bosses, solo and raid. A raid
 * scales with the heroes there, never with
 * fewer than raidMin (someone dropping out mid-run does not make it easier).
 * Aim: tank + healer + damage, playing well, can clear it with three.
 * Damage: how hard foes hit in each kind of place. Level gap: per level a
 * foe is above you, your hits lose gapOut (down to gapFloor) and its hits
 * gain gapIn. raidChief: raid floor lieutenants, kept apart from trash;
 * hitRaidTrash: everything but the boss in a raid hits this hard.
 * jar: health of the bell over a hero (第八守钟人), as a share of his.
 * pvp: share of a blow that lands on another hero; pvpHeal: share of healing
 * and shields in a duel; pvpStun / pvpSteady: longest hold on a rival, then
 * how long the rival cannot be held again.
 * champ / hoard: chance that a refilled field pack brings a champion or a
 * treasure carrier, from foe level champFrom. surge*: seconds from the first
 * hero's arrival to the first beast tide, between tides, of warning, to win.
 * wayFirst / wayEvery: seconds of a hero's own clock before something happens
 * on the road (wayside.js), and between two of them.
 * ownDrop: share of dropped gear made for the finder's own class; the rest
 * is made for a random hero, to trade.
 * brood / broodField: 碎影 a pack carries in a solo dungeon / in the open (a
 * raid's grows with its party), broodMax: most of them after one hero at a
 * time, nip: how hard one bites.
 * fieldBoss: seconds before a field boss (a chief out in the open) returns.
 * climb: [from level, how many times the plain experience a level asks]. After
 * launch only ever lower these.
 * restDay / restMost: seconds of double hunting experience a hero saves up a
 * day, online or not, and the most that can be saved.
 * gapLoot: a foe this many levels below the hero no longer drops materials.
 * dayBless / daySoul: finds a day before a hero's chance is halved. */
export const TUNE={soloTrash:1.65,soloBoss:2.4,raidTrash:3.5,raidChief:2.4,raidBoss:5.5,raidMin:3,jar:.013,perHero:.6,hitField:1.1,fieldHp:1.25,hitSolo:1.5,hitRaid:1.35,hitRaidTrash:1.15,waves:true,waveDelay:3.6,brood:6,broodField:3,broodMax:14,nip:.012,fieldBoss:150,climb:[[20,3],[30,4],[36,8]],restDay:1800,restMost:7200,gapLoot:8,dayBless:20,daySoul:9,ownDrop:.35,champ:.12,hoard:.02,champFrom:4,wayFirst:35,wayEvery:125,surgeFirst:300,surgeEvery:900,surgeWarn:40,surgeLast:240,gapOut:.08,gapFloor:.4,gapIn:.09,pvp:.42,pvpHeal:.4,pvpStun:1.2,pvpSteady:5}
