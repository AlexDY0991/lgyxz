/** 《八钟志》: the old book of the bell keepers. Someone in the world explains
 * one page at a time; the handbook keeps every page a hero has heard. Found
 * pages are stored in the hero's `seen` list as 'page:N'. Reading any of this
 * is optional. The story behind it: docs/世界观A详细版.md. */
import {level} from './loot.js'
import {zones,closed} from './world.js'

// `scout` lifts the lock while a region is being tried out (?isles).
const later=scout=>!scout&&closed.has('P3'),last=scout=>!scout&&closed.has('P5')
/** npc: the service point that tells it. ready: when they will. read: a lore
 * stone that counts as the page. where: how to find it. */
export const annals=[
 {id:1,title:'钟推着太阳走',by:'钟楼巡守',npc:'journey',zone:8,ready:()=>true,
  line:'太阳是被钟声推着走的。钟不走，天就不亮。',gist:'钟敲一下，过一个时辰；敲满十二下，过完一天。',
  where:'去云冠港，找拿灯的钟楼巡守说话。'},
 {id:2,title:'八口钟，七页书',by:'书蕴',npc:'library',zone:8,lv:5,ready:p=>level(p)>=5,
  line:'世上有八座钟楼，八口一起敲，太阳才挪得动。《八钟志》该有八页，我这本只有七页。',gist:'八口钟、八位守钟人，少了一位。',
  where:'5 级以后，去云冠港记忆馆找书蕴。'},
 {id:3,title:'被凿掉的名字',by:'引水桥上的铭文',read:'cut',zone:11,
  line:'这里有七个人的名字。那第八个，被谁一点点凿掉了？',gist:'有人不想让大家记得第八位守钟人。',
  where:'在逆潮钟庭的引水桥上，读一读凿掉的铭文。'},
 {id:4,title:'藏起来的清晨',by:'石翁',npc:'reforge',zone:8,ready:p=>p.wins[3]>0,
  line:'古龙不是在吃清晨，是在藏。你们想想，它在躲谁？',gist:'古龙不是祸首，它在护着清晨。',
  where:'打败蚀日古龙以后，回云冠港找洗炼师石翁。'},
 {id:5,title:'第十三下',by:'潮生婆婆',npc:'granny',zone:40,later,ready:()=>true,
  line:'那晚的钟敲了十三下。多出来的那一下，是跟明天借的。',gist:'一天只够敲十二下，第十三下要从明天借。',
  where:'去坠星群岛的沉星滩，营火旁边找潮生婆婆。'},
 {id:6,title:'刻着名字的小钟',by:'石翁',npc:'reforge',zone:8,later,ready:p=>level(p)>=22||p.seen.includes('site:pit'),
  line:'贴着耳朵听。里面有人在笑，那是他丢掉的昨天。',gist:'被借走的时间没有丢，锁在刻着名字的小钟里。',
  where:'22 级以后，回云冠港找洗炼师石翁。'},
 {id:7,title:'重来的那一晚',by:'失钟镇',zone:43,later,
  line:'镇上的人第二次见到你，说了和第一次一模一样的话。',gist:'借来的时辰用完，就把同一晚从头再过一遍。',
  where:'26 级以后，去失钟镇打败无名更夫。'},
 {id:8,title:'撕掉的第八页',by:'第五座钟楼',zone:67,later:last,
  line:'一人敲第十三下，是借。八人同敲，是还。',gist:'借来的时间能还，只是要八口钟一起敲。可是画上只有七个人。',
  where:'40 级以后，去第五座钟楼打败沙时守。'}
]
export const page=n=>annals[n-1]
export const known=(p,a)=>!!p&&(p.seen.includes('page:'+a.id)||!!a.read&&p.seen.includes(a.read))
export const pages=p=>annals.filter(a=>known(p,a)).length
export const waiting=(a,scout)=>!!a.later?.(scout)
/** The next thing this townsperson has to say, if anything. */
export const tale=(p,npc,scout)=>annals.find(a=>a.npc===npc&&!waiting(a,scout)&&!known(p,a)&&a.ready(p))||null
/** Marks a page as heard. False if it already was. */
export function learnPage(p,a){
 if(known(p,a))return false
 p.seen.push('page:'+a.id);return true
}
/** Where the page is told: the point to walk to, or null inside a dungeon. */
export const spot=a=>a.npc?zones[a.zone].points.find(b=>b.id===a.npc)||null:null

/** What the old woman on the beach says when there is nothing new to tell. */
export const granny=[
 '大潮那晚我六岁，跟着我爹的船出了海。回来的时候，镇子不见了。',
 '镇子我找着了，门也在那儿。可我都八十了，我娘还是三十岁。',
 '往北沿着白石道走，就是失钟镇的门。你要是进去，替我看看我娘。'
]
/** What 阿芯 says at the gate between two chapters. */
export const wick=[
 '十二盏灯，我一晚上点三遍。风大的时候，四遍。',
 '小月说，云里那个人不坏。我信她。',
 '你走远了也别怕。往回看，最先看见的一定是我的灯。'
]
/** Once he has been brought home (第十五章). */
export const wickHome=[
 '婆婆现在数到十二，就喊我去吃饭。',
 '沙漠里那盏，我托人三天添一次油。',
 '你那块打火石还在吧？……那就好。'
]
