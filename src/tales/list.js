/** The whole story as a list: what the journal shows, from which level, and
 * what is left in the hero's hand afterwards. The stories themselves are in
 * the files beside this one and load only when played. */
import {LEVEL_CAP,FREE_LEVEL} from '../core.js'
/** 信物: a small thing from every hero's chapter. Each answers to one bell
 * (marks.js): carried into a dungeon, it calls that bell to the first deal. */
export const KEEPS={
 flint:{name:'阿芯的打火石',line:'“哪天我没来，你帮我点一下。”',art:0},
 moon:{name:'月蛾的翅粉',line:'沾在指尖上，黑的地方会自己亮一点。',art:1,bell:'moon'},
 dawn:{name:'慢了一拍的箭',line:'射出去的时候，数到五它才落地。',art:2,bell:'dawn'},
 forge:{name:'烫手的铺印',line:'“给阿燃。慢点跑。”',art:3,bell:'forge'},
 bloom:{name:'红布剪的花瓣',line:'“花落了。你可以睡了。”',art:4,bell:'bloom'},
 song:{name:'装着歌的海螺',line:'贴着耳朵，里面有人唱到一半。',art:5,bell:'song'},
 gale:{name:'撕掉的半页',line:'第八段。名字的地方是空的。',art:6,bell:'gale'},
 frost:{name:'化了一半的霜花',line:'冻得住一时。剩下的，得让它自己长好。',art:7,bell:'frost'},
 dragon:{name:'城门的钥匙',line:'“听见敲门，就是我。”',art:8,bell:'dragon'}
}
/** Written so far, open or not. */
export const WHOLE=[
 {id:'opening',part:1,lv:1,name:'第一章 · 多出来的一下',line:'钟停在第十三下。天，已经三天没有亮。',keep:'flint'},
 {id:'luna',hero:13,lv:3,name:'月蛾认得路',line:'最小的那只还没回家。她要送它回去。',keep:'moon'},
 {id:'bells',part:2,lv:5,name:'第二章 · 叫醒三口钟',line:'钟没有坏。它一直在喊人。'},
 {id:'dawn',hero:9,lv:5,name:'照常射箭',line:'天不亮，她还是每天上城墙。',keep:'dawn'},
 {id:'blaze',hero:12,lv:7,name:'没人认识的铺子',line:'刀柄上有个印。全城的铁匠都说没见过。',keep:'forge'},
 {id:'camellia',hero:11,lv:8,name:'花还没落',line:'她答应过，花落之前不收盾。',keep:'bloom'},
 {id:'eighth',part:3,lv:11,name:'第三章 · 第八个名字',line:'书上说有八位守钟人。书只有七页。'},
 {id:'melody',hero:10,lv:11,name:'停在半句的歌',line:'鲸鱼每次都停在同一句。',keep:'song'},
 {id:'lark',hero:7,lv:14,name:'第八段词',line:'一首老歌，唱的是八个人，只有七段词。',keep:'gale'},
 {id:'morning',part:4,lv:16,name:'第四章 · 藏起来的清晨',line:'古龙肚子里有光。',keep:''},
 {id:'winter',hero:8,lv:17,name:'冻住就不疼了',line:'三个伤员，一双手。',keep:'frost'},
 {id:'drake',hero:1,lv:19,name:'谁来守门',line:'他守了一辈子门，今天要交给别人。',keep:'dragon'},
 {id:'lamp',part:5,lv:20,name:'尾声 · 灯是谁点的',line:'天亮了。你去找一个人。'},
 // 第二卷 · 坠星群岛.
 {id:'shore',part:6,lv:21,name:'第六章 · 只进不出的脚印',line:'他替你挡了一下。第二天早上，他自己忘了。'},
 {id:'wind',who:'reforge',lv:22,name:'风停就走',of:'石翁',pic:'talkTrunk',line:'箱子锁好了，说风一停就走。'},
 {id:'whale',part:7,lv:23,name:'第七章 · 驮着钟楼的鲸',line:'“他说，天亮就放下。”'},
 {id:'ear',who:'smith',lv:25,name:'左耳',of:'老铁',pic:'talkHorn',line:'“他再说话，我就说我左耳聋了。”'},
 {id:'town',part:8,lv:26,name:'第八章 · 明天会来',line:'同一个晚上，你走了三遍。只有你记得。'},
 {id:'stones',part:9,lv:28,name:'第九章 · 七把凿子',line:'“谁也没有说停。”'},
 {id:'last',part:10,lv:30,name:'第十章 · 第十四下',line:'“名单上要是有你的朋友，你敲不敲？”'},
 // 第三卷 · 霜钟雪岭, 沉日沙海.
 {id:'dusk',part:11,lv:31,name:'第十一章 · 停了很多年的傍晚',line:'“饭在锅里，热着呢。慢慢走，不着急。”'},
 {id:'inn',part:12,lv:33,name:'第十二章 · 住店只收时辰',line:'“亮着就算。”'},
 {id:'coins',who:'merchant',lv:34,name:'零头',of:'红绫',pic:'talkCoins',line:'“最后一笔，我钱都数好了！”'},
 {id:'mute',part:13,lv:35,name:'第十三章 · 那一声“不”',line:'他说过的。声音太小，没有人听见。'},
 {id:'market',part:14,lv:37,name:'第十四章 · 昨天卖多少钱',line:'“里头有人哭的，贵。有人笑的，更贵。”'},
 {id:'lights',who:'journey',lv:38,name:'灭灯',of:'周嫂',pic:'talkWall',line:'“夜班最没意思，走一夜，屁事没有。”'},
 {id:'unclaimed',who:'vault',lv:39,name:'无人认领',of:'钱掌柜',pic:'talkBells',line:'“一口没丢！全擦亮了！这算什么贼？”'},
 {id:'sands',part:15,lv:40,name:'第十五章 · 最后一粒沙',line:'“第十三盏。我找了好久呢。”'}
]
/** 港口的人: five of the port (of, who: where they stand) have something to
 * ask between level 20 and 40. */
/** What the journal shows: as far as the level cap reaches. */
export const TALES=WHOLE.filter(t=>t.lv<=LEVEL_CAP)
export const taleOf=id=>WHOLE.find(t=>t.id===id)
export const told=(p,id)=>!!p?.tasks?.includes('tale.'+id)
export const CARD_SHUT='月卡开放'
/** A main chapter also waits for the one before it. */
export function shut(p,t,lv){
 if(t.lv>FREE_LEVEL&&!p.card&&lv>=FREE_LEVEL)return CARD_SHUT
 if(lv<t.lv)return t.lv+' 级开放'
 const before=t.part>1&&TALES.find(q=>q.part===t.part-1)
 return before&&!told(p,before.id)?'先看完'+before.name.split(' · ')[0]:''
}
/** Skipped on purpose: still there to be played, but nobody asks again. */
export const passed=(p,id)=>told(p,id)||!!p?.tasks?.includes('pass.'+id)
/** The main chapter the hero is up to, once its level is reached. */
export const chapterNow=(p,lv)=>p&&!p.trial?TALES.find(t=>t.part&&!passed(p,t.id)&&!shut(p,t,lv))||null:null
/** Chapter one ends beside 阿芯 at the gate, and that is where a new hero steps
 * into the world. */
export function arrive(p,id){
 if(id==='opening'&&!p.trial&&!told(p,id)&&!p.quest&&!p.tasks.includes('g1'))p.pos={zone:8,x:424,y:462}
}
/** 阿芯 stands at the gate until the morning nobody remembers him,
 * and again once he has been brought home. */
export const wickHere=p=>!told(p,'morning')||told(p,'sands')
/** Open and not yet played: the first one is what the screen suggests. */
export const waiting=(p,lv)=>p&&!p.trial?TALES.filter(t=>!told(p,t.id)&&!shut(p,t,lv)):[]
/** Somebody of the port with something to ask, by where they stand. */
export const asks=(p,who,lv)=>p&&!p.trial?TALES.find(t=>t.who===who&&!passed(p,t.id)&&!shut(p,t,lv)):undefined
export const keepsOf=p=>TALES.filter(t=>t.keep&&told(p,t.id)).map(t=>t.keep)
/** What the hero carries into a dungeon, if anything. */
export const keepOf=p=>keepsOf(p).includes(p.keep)?p.keep:''
