/** 流派: two ways to fight for each of the eight, each with a kit of its own.
 * Names, jobs and levels only; what a kit does is in kits.js, its words in
 * design.json and styletalk.js. No imports, so anything may read it.
 *
 * Skills of the first kit are H01Q…H01X, of the second K01Q…K01X. What a save
 * keeps are places, always written H; placeOf and handOf go between the two. */
/** The level that teaches the second way. */
export const STYLE_LV=10
/** Own skills by place: the first two at once, then one at 3 and the big one at 5. */
export const OWN_LV=[1,1,3,5]
export const STYLES={
 1:[{name:'守阵',job:'坦克'},{name:'破阵',job:'输出'}],
 11:[{name:'花城',job:'坦克'},{name:'带刺',job:'坦克'}],
 12:[{name:'快刀',job:'输出'},{name:'重刀',job:'输出'}],
 9:[{name:'穿云',job:'输出'},{name:'散雨',job:'输出'}],
 8:[{name:'风雪',job:'输出'},{name:'流火',job:'输出'}],
 13:[{name:'蛾群',job:'输出'},{name:'引灯',job:'治疗'}],
 7:[{name:'合奏',job:'增益'},{name:'独奏',job:'输出'}],
 10:[{name:'愈歌',job:'治疗'},{name:'浪歌',job:'输出'}]
}
/** Which kit this hero fights with right now: 0 or 1, or -1 for the older
 * friends, who have only one. Duels are fought with the first (combat.js
 * setHero). */
export const way=p=>!STYLES[p?.hero]?-1:p.style?1:0
export const placeOf=id=>typeof id==='string'&&/^K\d\d[QWERXP]$/.test(id)?'H'+id.slice(1):id
export const handOf=(id,style)=>style&&/^H\d\d[QWERXP]$/.test(id)&&STYLES[+id.slice(1,3)]?'K'+id.slice(1):id
/** Hero and way in one number, for lists that ask who fills which job. */
export const seatOf=q=>q.hero+(q.style?100:0)
export const seatOfSave=p=>p.hero+(styleOfSave(p)?100:0)
export const styleOfSave=(p,hero=p.hero)=>STYLES[hero]&&p.styles?.[hero-1]===1?1:0
export const styleName=(hero,style)=>STYLES[hero]?.[style?1:0].name||''
/** The level that teaches a skill of the hero's own ('H01E'); 1 for any other. */
export const ownLv=id=>/^[HK]\d\d[QWER]$/.test(id)?OWN_LV['QWER'.indexOf(id[3])]:1
/** What stands beside a name: 守阵 · 坦克, or the plain role where there are no ways. */
export const wayText=(p,h)=>{const s=STYLES[p.hero]?.[styleOfSave(p)];return s?s.name+'  ·  '+s.job:h.job+'  ·  '+h.role}
