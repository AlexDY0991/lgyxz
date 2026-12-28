/** 首领时刻: a boss steps forward, turns at half health, falls. The camera must
 * give itself back, and the first blow must wait until its name has been read. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Game} from '../src/game.js'
import {seedRng,dungeons} from '../src/core.js'
import {routes} from '../src/world.js'
import {geared} from './runs.mjs'
import {spotlight,BEATS} from '../src/spotlight.js'

const lines=fs.readFileSync('src/ui/bosscard.js','utf8'),english=fs.readFileSync('src/lang/en.txt','utf8'),kinds=new Set()
for(const d of dungeons){
 const w=new Game({online:false,rng:seedRng(5)}),p=w.join(geared(9,Math.max(20,d.lv||20),2,2)),zone=routes[d.id].at(-1)
 // A raid's world stands still until enough of its party is there.
 const crew=d.id[0]==='M'?[p,...[1,10].map(h=>w.join(geared(h,Math.max(20,d.lv||20),2,2)))]:[p]
 w.begin(crew,zone,false);const g=p.scene
 if(!g||g.z.id!==zone)continue
 g.mobs.forEach(m=>{m.dead=m.gone=true});g.hurt=()=>0;g.down=()=>{};for(const [i,q] of crew.entries())[q.x,q.y]=[g.z.center[0]-60+i*22,g.z.center[1]+34]
 // The three cards stop a lone hero's world until one is taken.
 const tick=()=>{for(const q of crew)if(q.dealt)w.send(q,{op:'mark',i:0});w.tick(1/30)}
 for(let i=0;i<20;i++)tick()
 const seen=[],fx=g.fx.bind(g);g.fx=(t,o,q)=>{if(t==='beat')seen.push({...q,t:g.t});fx(t,o,q)}
 g.summon(p);const e=g.boss,from=g.t;kinds.add(e.kind)
 assert.deepEqual(seen.map(s=>[s.beat,s.kind,s.name]),[['meet',e.kind,e.name]],d.id)
 for(let i=0;i<600&&!e.cast&&!g.threats.length;i++)tick()
 assert.ok(g.t-from>BEATS.meet/1000,d.id+' strikes before its name is read: '+(g.t-from))
 // Half health: once, however long the fight goes on.
 e.hp=e.mhp*.49
 for(let i=0;i<1500&&seen.length<2;i++)tick()
 assert.equal(seen[1]?.beat,'turn',d.id+' never turns')
 const shades=g.mobs.filter(m=>m.shard&&!m.dead).length
 assert.equal(shades>0,[3,4,6,7].includes(zone),d.id+' shades '+shades)
 for(let i=0;i<300&&g.boss===e;i++){e.hp=e.mhp*.45;tick()}
 assert.equal(seen.filter(s=>s.beat==='turn').length,1)
 g.kill(e,p);assert.equal(seen.at(-1).beat,'fell');assert.equal(seen.filter(s=>s.beat==='fell').length,1)
}
assert.ok(kinds.size>=4,[...kinds].join())
// Three lines for every boss there is, each with its English.
for(const kind of ['stag','curator','warden','wyrm','whale','watch','keeper','judge','host','mute','peddler','sandman']){
 const row=lines.match(new RegExp(' '+kind+":\\['(.+?)','(.+?)','(.+?)'\\]"));assert.ok(row,kind)
 for(const text of row.slice(1))assert.ok(english.includes('\n'+text+'\t'),text)
 assert.ok(!/龙哥|龙骁|第八/.test(row.slice(1).join()),kind+' gives a secret away')
}

// The picture. Same numbers as client.js hands over.
const f=(more={})=>({zone:4,scene:1,me:{x:100,y:100},units:[],threats:[],...more}),focus={x:100,y:100,dx:20,dy:-10}
const beat=name=>({type:'beat',beat:name,kind:'stag',name:'荆冠鹿王',x:200,y:60})
const run=(name,at,opts={},frame=f())=>{const s={};let r=spotlight(s,frame,[beat(name)],1000,focus,opts);for(let t=16;t<=at;t+=16)r=spotlight(s,frame,[],1000+t,focus,opts);return {...r,s}}
{const r=run('meet',900);assert.ok(r.near.x>170&&r.near.zoom>1.25&&r.slow===1)}
// It comes back exactly to where the camera would have been: no jump at the end.
for(const name of ['meet','fell']){
 const s={};let last=null,r=spotlight(s,f(),[beat(name)],0,focus,{})
 for(let t=16;t<BEATS[name]+100;t+=16){r=spotlight(s,f(),[],t,focus,{});if(r.near){if(last)assert.ok(Math.hypot(r.near.x-last.x,r.near.y-last.y)<9,name+' jumps at '+t);last=r.near}}
 assert.ok(Math.hypot(last.x-120,last.y-90)<2&&last.zoom<1.02,name+' ends away from the hero');assert.equal(s.beat,null)
}
// Whoever moves has the camera back within a third of a second; the fall is not cut short.
{const s={};spotlight(s,f(),[beat('meet')],0,focus,{});let r;for(let t=16;t<600;t+=16)r=spotlight(s,f(),[],t,focus,{});assert.ok(r.near)
 for(let t=600;t<940;t+=16)r=spotlight(s,f(),[],t,focus,{busy:true});assert.ok(!r.near)}
{const r=run('meet',900,{},f({threats:[{}]}));assert.ok(!r.near,'a mark on the floor ends the entrance')}
// Half health never touches the camera or the clock; nor does anything without motion.
{const r=run('turn',900);assert.ok(!r.near&&!r.slow)}
{const r=run('fell',400,{motion:false});assert.ok(!r.near&&!r.slow&&r.s.beat)}
{const r=run('fell',400);assert.ok(r.slow<.3&&r.near);assert.equal(run('fell',1700).slow,1)}
// The light: dark below half, back to nothing afterwards, never over a story's own.
{const s={},low=f({boss:7,units:[{id:7,hp:40,mhp:100}]});let r;for(let t=0;t<5000;t+=16)r=spotlight(s,low,[],t,focus,{})
 assert.ok(r.tone.every(v=>v<.9&&v>.5));for(let t=5000;t<16000;t+=16)r=spotlight(s,f(),[],t,focus,{});assert.equal(r.tone,undefined)
 // The same frame drawn again keeps its dusk: no flicker.
 {const s={},seen=[];for(let t=0;t<3000;t+=16){const r=spotlight(s,low,[],t,focus,{});if(r.tone){low.tone=r.tone;low.mood=true}else if(low.mood)low.tone=low.mood=undefined;if(t>500)seen.push(!!r.tone)};assert.ok(seen.every(Boolean));low.tone=low.mood=undefined}
 assert.equal(spotlight({},{...low,tone:[1,1,1]},[],0,focus,{}).tone,undefined)}
console.log('beats ok',[...kinds].join(' '))
