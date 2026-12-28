/** Producer-facing concept sheet. Does not change names in saves or in game. */
import fs from 'node:fs'
import {heroes,playable} from '../src/core.js'
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
const cast=[
 [1,'龙砚舟','男','坦克','格挡反击','港门最后一盏灯'],
 [11,'顾棠','女','坦克','援护嘲讽','花落时收盾'],
 [4,'沈青禾','女','治疗','急救群疗','退潮点名册'],
 [10,'闻汐','女','治疗','护盾增益','鲸背的歌声'],
 [9,'白翎','女','输出','远程破甲','迟到的晨箭'],
 [12,'裴铮','男','输出','突进连斩','刀上的铺印'],
 [8,'温雪迟','女','输出','冻结控场','解冻那扇窗'],
 [13,'龙小满','女','输出','召唤迷惑','门后的回铃'],
 [7,'谢留声','男','增益','打断破韧','失传的第八段'],
 [3,'韩野','男','输出','招架反击','与昨天交手'],
 [2,'陆观潮','男','输出','远程持续','半句证言']
]
assert.deepEqual(cast.map(r=>r[0]).sort((a,b)=>a-b),playable)
assert.equal(new Set(cast.map(r=>r[1])).size,cast.length)
const colors={坦克:'#ffc078',治疗:'#81e4cb',输出:'#b9ceff',增益:'#e9b7ff'}
const card=([id,name,sex,job,tag,story])=>{
 const h=heroes[id-1]
 assert.equal(h.job,job)
 const pic=fs.readFileSync('public/hero'+id+'.webp').toString('base64')
 return `<article style="--c:${colors[job]}"><img src="data:image/webp;base64,${pic}"><section>
 <small>${h.name}  ·  ${sex}</small><h2>${name}</h2>
 <strong>${job}  /  ${tag}</strong><p>${story}</p></section></article>`
}
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1000,height:1000}})
 await page.setContent(`<meta charset="utf-8"><style>
 *{box-sizing:border-box;margin:0}body{background:radial-gradient(ellipse at 5% 10%,#27303a 0,transparent 47%),linear-gradient(130deg,#141820,#0b101b 60%,#232131);color:#f7eedb;padding:48px 36px 34px;font-family:"Noto Sans CJK SC",sans-serif}
 header{display:flex;align-items:center;justify-content:space-between;color:#e7c58d;font-size:26px;letter-spacing:3px}
 h1,h2,h3{font-family:"Noto Serif CJK SC",serif}h1{font-size:66px;letter-spacing:5px;padding:20px 0 12px}
 h3{font-size:38px;color:#e8cb9a;padding:39px 0 20px}
 main{display:grid;grid-template-columns:repeat(2,1fr);gap:18px;margin:28px 0 0}
 article{height:266px;position:relative;overflow:hidden;background:#161d2a;border:1px solid #74644e;border-radius:12px}
 article:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 26%,#161d2a88 39%,#161d2a 50%,transparent)}
 img{width:55%;height:100%;object-fit:cover;object-position:50% 16%}
 section{position:absolute;top:24px;left:49%;z-index:1}
 small{font-size:24px;color:#d2c5ae;white-space:pre}h2{font-size:44px;letter-spacing:3px;margin:3px 0 13px}
 strong{font-size:25px;color:var(--c);font-weight:500}p{margin-top:16px;color:#e1dacf;font-size:25px}
 aside{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}aside article{height:345px}
 aside article:after{background:linear-gradient(transparent 10%,#121a2677 34%,#161d2a 57%)}
 aside img{width:100%;height:235px;object-position:50% 19%}
 aside section{top:157px;left:22px}aside h2{font-size:36px;margin-bottom:6px}aside p{margin-top:7px}
 footer,summary{color:#d0c8bb;font-size:26px}footer{padding-top:30px;text-align:center}
 header:before{content:"◆";margin-right:15px}header:after{content:"";background:#957a55;height:1px;flex-grow:1;margin-left:22px}header span{order:1;margin-left:20px}
 </style><header>龙哥传说　/　第十三响<span>角色提案　24</span></header>
 <h1>云冠港的八位同行者</h1><summary>首发建议　·　2 位坦克　／　2 位治疗　／　4 位输出</summary>
 <main>${cast.slice(0,8).map(card).join('')}</main><h3>先在主线登场的三位同伴</h3>
 <aside>${cast.slice(8).map(card).join('')}</aside><footer>沿用现有原画示意　·　姓名、分工和人物章待定</footer>`)
 await page.evaluate(()=>document.fonts.ready)
 await page.screenshot({path:process.argv[2]||'build/cast-plan.jpg',type:'jpeg',quality:96,fullPage:true})
}finally{await browser.close()}
