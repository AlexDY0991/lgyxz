import design from './design.json' with {type:'json'}
import {STYLES} from './styles.js'
export const {heroes,learned,areas,dungeons}=design
// IDs stay stable across saves, assets and network frames.
export const PROTOCOL=8
/** One step of the world, in seconds. */
export const frameDt=1/30
/** Dungeons are numbered by their place in the list (saves count wins that
 * way), so new ones go last. S are solo, M are raids. */
export const dungeonIds=dungeons.map(d=>d.id),isRaid=i=>dungeonIds[i]?.[0]==='M'
/** Heroes may reach LEVEL_CAP today. Gear, foes and experience are laid out
 * up to LEVEL_MAX, so opening more levels starts with raising the first
 * number (docs/等级与装备规划.md lists the rest). */
export const LEVEL_CAP=40,LEVEL_MAX=60
/** 月卡: up to here the game is free; what lies above wants the monthly card
 * (src/cards.js). A hero whose card has run out keeps everything it has. */
export const FREE_LEVEL=20
/** Regions (world.js `levels`: 'M3', 'S4', 'P5' …) that stay shut although the
 * level for them is open, to let one update come out in several weeks
 * (docs/更新时间规划.md). */
export const LATER=[]
/** How many heroes one dungeon takes (by region id), and the largest party.
 * Five for everything up to level 26; every raid from level 30 on takes seven,
 * and parties grow with it. */
export const crewMax=id=>id[0]==='M'&&+id[1]>2?7:5
export const PARTY_MAX=LEVEL_CAP<30||['M3','M4'].every(id=>LATER.includes(id))?5:7
// Admission is independent of the three-hero combat floor.
export const soloRaid=id=>id==='M1'||id==='M2'
// A bard contributes damage and buffs, but cannot replace a tank or healer.
// Takes a seat (styles.js): the way a hero fights decides, not the name.
export const jobOf=seat=>{const n=successor(seat%100);return STYLES[n]?.[seat>=100?1:0].job??heroes[n-1]?.job}
export const raidRole=seat=>{const job=jobOf(seat);return job==='增益'?'输出':job}
// Helpers come from the heroes everybody can meet: Drake, Melody, Winter.
const aides={坦克:1,治疗:10,输出:8}
export function raidAllies(roster){
 const filled=new Set(roster.map(raidRole))
 // Someone fighting as another job may already be the usual helper.
 return Object.keys(aides).filter(role=>!filled.has(role)).map(role=>role==='坦克'&&roster.some(s=>s%100===1)?11:aides[role])
}
// Two humans of the same role may opt into a fourth member at four-player difficulty.
export const raidSeats=(id,roster)=>id[0]==='M'&&roster.length>=1&&roster.length<=2?raidAllies(roster).length:0
// The first two raids take any number of helpers; the later ones need three
// heroes on the floor, so the computer has to make up the difference.
export const aided=(id,roster,ai)=>Number.isInteger(ai)&&ai>0&&ai<=raidSeats(id,roster)&&(soloRaid(id)||roster.length+ai>=3)
export const clearKey=(id,solo,ai)=>id+(ai?'AI':solo?'Solo':'')
export const regroup=r=>isRaid(r.idx)&&!r.training&&!r.solo&&!(r.ai&&r.entrants-r.ai===1)
export const needsParty=id=>id[0]==='M'&&!soloRaid(id)
export const crewText=id=>(needsParty(id)?'3–':'1–')+crewMax(id)+' 人'
/** Each hero's own extra skill (design.json `mastery`) opens at this level.
 * Until the cap reaches it, books and lists leave it out; ?isles shows it. */
export const MASTERY_LV=25,masteryOpen=LEVEL_CAP>=MASTERY_LV
export const mastery=(h,scout=false)=>h.mastery&&(masteryOpen||scout)?[h.mastery]:[]
export const successor=id=>id===5?4:id===6?13:id
export const playable=heroes.map((_,i)=>i+1).filter(n=>successor(n)===n)
/** Whose body, moves and sounds a hero uses. A newcomer names an older friend
 * in `like` until a look of their own is made (docs/新角色流程.md). */
export const manner=id=>heroes[id-1]?.like||id
/** The order the friends are shown in: 龙骁, then 黎晓 and 温雪, then the rest. */
/** Friends who join with a later version: the level cap that brings them.
 * Whoever already plays one keeps playing. */
export const JOINS={3:50,4:50,2:50}
export const waits=id=>JOINS[id]>LEVEL_CAP
export const debut=playable.filter(n=>!waits(n))
export const billing=[...new Set([1,9,8,...debut,...Object.keys(JOINS).map(Number).sort((a,b)=>JOINS[a]-JOINS[b])])]
// Only offered as a pairing with the hero's signature in the harbour.
export const rewind={id:'T01',name:'回刻',slot:'普通',icon:'rewind',cd:30,
 detail:'施放专属技后 3 秒内，重置该招的冷却。由你再次出手，不影响大招、血量或位置。',
 why:'演武场和时间裂隙可试用，先用第二格专属技，再按第三格。'}
/** The kit a hero fights with: the second has its own words for everything. */
export const kitOf=(h,style)=>style&&h.second||h
export const skills=Object.fromEntries(heroes.flatMap(h=>[h,...h.second?[h.second]:[]].flatMap(k=>[k.passiveSkill,...k.skills,...k.mastery?[k.mastery]:[]])).concat(learned,rewind).map(s=>[s.id,s]))
export const link=n=>globalThis.CHIME_FILES?.[n]||'public/'+n+'.webp'
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), lerp=(x,y,t)=>x+(y-x)*t
export const TWO=Math.PI*2, S=.676, U=17.5, MW=900, MH=600
/** A map's size in map units. Older maps are all MW × MH; a large map sets
 * w and h (multiples of the 900 × 600 tile its painted plate is cut into). */
export const sizeOf=z=>[z?.w||MW,z?.h||MH]
/** Large maps: a client hears about foes within SIGHT of its hero; foes with
 * no hero within WAKE sleep. A screen is under 600 wide, so both stay off it. */
export const SIGHT=640, WAKE=720
export const dst=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/S)
export const dir=(a,b)=>Math.atan2(b.x-a.x,(b.y-a.y)/S)
export const angleDist=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
export const polar=(a,d)=>({x:Math.sin(a)*d,y:Math.cos(a)*d*S})
export const near=(a,b,r)=>dst(a,b)<=r
export const step=(p,a,d)=>({x:p.x+Math.sin(a)*d,y:p.y+Math.cos(a)*d*S})
/** The shape of a creature without its coat: 'crab.ice' is a crab. */
export const shape=m=>typeof m==='string'?m.split('.')[0]:m
export const code=n=>String(n).padStart(2,'0')
export const charIndex=person=>Number(person.id.slice(1))
export const seedRng=seed=>()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
/** A character's name: 2-8 letters of any script, digits or underscores. */
export const nameRE=/^[\p{L}\p{N}_]{2,8}$/u
export const cleanHeroName=s=>typeof s==='string'?s.normalize('NFKC').trim():''
/** The caves under the large fields (caves.js). Off: only a look around
 * (?isles, offline) finds the way down. */
export const DEPTHS_OPEN=true
