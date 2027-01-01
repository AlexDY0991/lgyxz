/** What a hero still lacks before players may have them, in plain words.
 *   node tools/roster.mjs        everybody
 *   node tools/roster.mjs 14     one hero
 * `must` stops a release (qa/roster.mjs); `later` is polish with a stand-in.
 * The steps are in docs/新角色流程.md. */
import {staged} from '../src/reels.js'
import {existsSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {heroes,learned,playable,billing,waits,manner,skills} from '../src/core.js'
import {ARMOR,KINDS,setsFor,SETS,pickPower} from '../src/gear.js'
import {BONDS} from '../src/bonds.js'
import {EDGE} from '../src/arena.js'
import {rigs} from '../src/bodies.js'
import {seen} from '../src/moments.js'
import {prologue} from '../src/films/prologue.js'

const file=p=>existsSync(new URL('../'+p,import.meta.url))
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const combat=source('src/combat.js'),kits=source('src/kits.js'),models=source('src/models.js')
/** Bodies, moves and sounds made by hand; anybody after them borrows one. */
const DRAWN=(models.match(/^const palettes=\[null,([\s\S]*?)\]\]/m)[1].match(/\n \[/g)||[]).length

/** A kit keeps its skills as Q W E R X of its own block; older friends have a case each. */
const made=id=>combat.includes("case '"+id+"'")||kits.includes('\nK.'+id.slice(0,3)+'={')&&new RegExp('^ '+id[3]+'\\(g,p',"m").test(kits.split('\nK.'+id.slice(0,3)+'={')[1].split('\nK.')[0])

export function lacks(id){
 const must=[],later=[],h=heroes[id-1],need=(ok,what,list=must)=>{if(!ok)list.push(what)}
 if(!h)return {must:['角色资料（src/design.json 的 heroes）'],later}
 const no='H'+String(id).padStart(2,'0')
 need(h.id===no,'编号要写成 '+no+'，只能接在最后，不能插队')
 for(const [k,name] of Object.entries({name:'名字',role:'称号',tag:'定位',color:'代表色',quote:'台词',trait:'被动说明',solo:'单人打法',team:'组队打法'}))need(h[k],name)
 need(['坦克','输出','治疗','增益'].includes(h.job),'职业（坦克、输出、治疗、增益）')
 need(['str','int'].includes(h.stat),'主属性（stat）');need(ARMOR.includes(h.armor),'护甲类型（armor）');need(KINDS.includes(h.weapon),'武器类型（weapon）')
 need(h.hp>0&&h.reach>0,'生命和攻击距离')
 need(h.skills?.length===4&&h.skills.every(s=>s.id.startsWith(no)&&s.name&&s.detail&&s.cd>0)&&h.passiveSkill?.id===no+'P','4 个技能和 1 个被动')
 for(const s of [...h.skills||[],h.passiveSkill].filter(Boolean))need(file('public/'+s.icon+'.webp'),'技能图标 '+s.name)
 for(const s of h.skills||[])need(made(s.id),'技能效果 '+s.id+' '+s.name+'（src/kits.js 或 src/combat.js）')
 need(h.mastery?.id===no+'X'&&h.mastery.name&&h.mastery.detail&&h.mastery.cd>0&&file('public/'+h.mastery.icon+'.webp')&&made(no+'X'),'25 级专属技能（资料里的 mastery、图标、规则里的效果）')
 need(h.electives?.length>=2&&h.electives.every(k=>learned.some(s=>s.id===k)),'2–3 个可学的通用招式（electives）')
 need(h.builds?.length&&h.builds.every(b=>b.ids.every(k=>skills[k])),'推荐配招')
 for(const [k,name] of [['hero','立绘'],['face','头像'],['deephero','立绘层次图']])need(file('public/'+k+id+'.webp'),name+' public/'+k+id+'.webp')
 for(const [k,name] of [['pick','选人语音'],['ult','大招语音']])need(file('public/audio/'+k+id+'.mp3'),name+' public/audio/'+k+id+'.mp3',later)
 need(id<=DRAWN||h.like&&h.like<=DRAWN,'身体和动作：先在资料里写 like，借用一位现有角色')
 need(rigs[id]?.live&&file('public/models/'+rigs[id].file+'.glb'),'专属 3D 模型（现在用'+(manner(id)===id?'旧的简易模型':heroes[manner(id)-1].name+'的身体')+'）',later)
 const own=setsFor(id,99)
 need(own.some(i=>!SETS[i].from),'20 级以前的套装（src/gear.js 的 SETS）');need(own.some(i=>SETS[i].from),'26 级的套装（src/gear.js 的 SETS）')
 for(let slot=0;slot<7;slot++)need(pickPower(slot,id,()=>0),'第 '+(slot+1)+' 格的传说特效（src/gear.js 的 POWERS）')
 need(EDGE[id],'论剑平衡数值（src/arena.js 的 EDGE，跑 node qa/pvp.mjs 调）')
 need(BONDS.some(b=>b.heroes.includes(id)),'和某位朋友的羁绊（src/bonds.js）',later)
 need(seen[id],'失钟镇里「最想停住的一刻」（src/moments.js）')
 need(staged(no+'X'),'专属技能的演武编排（src/playbill.js）')
 need(billing.includes(id),'选人名单')
 need(waits(id)||prologue.shots.at(-1).panels.some(p=>p.art==='hero'+id),'序章最后一屏的全员合影（src/films/prologue.js）')
 return {must,later}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const id of process.argv[2]?[Number(process.argv[2])]:playable){
  const {must,later}=lacks(id)
  console.log((heroes[id-1]?.name||'第 '+id+' 位')+(must.length?'：还缺 '+must.length+' 项，不能上线':'：可以上线'))
  for(const s of must)console.log('  ✗ '+s)
  for(const s of later)console.log('  · 可以以后补：'+s)
 }
}
