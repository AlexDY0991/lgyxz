/** 飞行挑战 without a browser: the numbers match the flying game itself, every
 * letter it shows is in its fonts, results are judged by the host's clock, a
 * lost answer can be asked for again, and the boards follow at once.
 *   node qa/sky.mjs */
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
import {COURSES,SKY_OPEN,SKY_TOP,judge,keep,skyBoards,skyLine,skyOk,skyScore,starsOf} from '../src/sky.js'
import {readProfile} from '../src/saves.js'
import {createProfile} from '../src/loot.js'
import {zones} from '../src/world.js'
import {NPCS} from '../src/npcs.js'
import {BOARDS,entry} from '../src/ranks.js'

// The same six courses as the game that is flown.
const levels=readFileSync('sky/game/js/levels.js','utf8')
const own=[...levels.matchAll(/\{ map: '\w+', name: '([^']+)'.*? len: (\d+), t: \[([\d, ]+)\]/g)].map(m=>({name:m[1],len:+m[2],t:m[3].split(',').map(Number)}))
assert.deepEqual(COURSES,own)
// Every Chinese letter it can show is in the fonts that travel with it.
const seen=['page.html','js/main.js','js/levels.js','js/world.js'].map(f=>'sky/game/'+f).concat('sky/pad.html','sky/pad.js').map(f=>readFileSync(f,'utf8').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(^|\s)\/\/.*$/gm,'')).join('')
const have=new Set(readFileSync('public/sky/chars.txt','utf8'))
assert.deepEqual([...new Set(seen)].filter(c=>c>='\u2e80'&&c<'\uff00'&&!have.has(c)),[],'run sky/fonts.py')

// Stars, totals and how they read.
assert.deepEqual([3300,3301,3800,3801,5000,0].map(v=>starsOf(0,v)),[3,2,2,1,1,0])
assert.equal(skyLine(skyScore([3000,0,4000,0,0,0])),'2 关  1:10.00')
assert.equal(skyLine(skyScore([3000,3500,4000,4000,4500,5005])),'6 关  4:00.05')
assert.equal(skyScore([0,0,0,0,0,0]),0)
assert.ok(skyScore([5000,5400,0,0,0,0])>skyScore([2600,0,0,0,0,0]),'more courses beat less time')
// Judging: too fast for the course, sooner than the clock allows, too slow.
const run={i:0,at:0},c={i:0,cs:3300,cut:0}
assert.ok(judge(run,c,33000)&&!judge(run,c,32999)&&!judge(null,c,1e6)&&!judge({i:1,at:0},c,1e6))
assert.ok(judge(run,{...c,cs:3100,cut:1},33000)&&!judge(run,{...c,cs:3100,cut:1},32000),'pickups cost the time they took off')
for(const bad of [{cs:2000},{cs:5001},{cs:0},{cs:-5},{cs:3300.5},{cs:'3300'},{cut:4},{cut:-1},{i:9},{i:'0'}])assert.ok(!judge(run,{...c,...bad},1e6),JSON.stringify(bad))
const p={};assert.deepEqual(keep(p,2,4000),{i:2,cs:4000,was:0,fresh:true});assert.equal(keep(p,2,4100).fresh,false);assert.deepEqual(p.sky,[0,0,4000,0,0,0])
const table=skyBoards([{name:'甲',hero:1,sky:[3000,0,0,0,0,0]},{name:'乙',hero:2,sky:[3100,4000,0,0,0,0]},{name:'丙',hero:3,sky:[3000,0,0,0,0,0]}])
assert.deepEqual(table[0].map(r=>r.name),['乙','丙','甲']);assert.deepEqual(table[1].map(r=>r.rank),[1,1,3],'equal times share a place');assert.equal(table[3].length,0)
// Saves: kept when sound, dropped when not, absent for whoever never flew.
const hero=createProfile(1,false,'甲乙'),copy=sky=>readProfile(JSON.parse(JSON.stringify({...hero,...sky?{sky}:{}})))
assert.deepEqual(copy([1,2,3,0,0,0]).sky,[1,2,3,0,0,0]);assert.equal(copy([1,2]).sky,undefined);assert.equal(copy(['x',0,0,0,0,0]).sky,undefined);assert.equal(copy().sky,undefined)
assert.ok(!skyOk([7000,0,0,0,0,0])&&!skyOk(null))
const board=BOARDS.find(b=>b.id==='sky');assert.ok(board);assert.deepEqual(entry({...hero,sky:[3000,0,0,0,0,0]}).fly,[3000,0,0,0,0,0])
const post=zones[8].points.find(b=>b.value==='sky');assert.equal(!!post,SKY_OPEN);assert.ok(NPCS[post.id])

// Over a real connection, with the host's clock moved by hand.
const real=Date.now;let ahead=0;Date.now=()=>real()+ahead
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0})
try{
 const [a,b]=await Promise.all([new Guest(host.url,1,'飞一').join(),new Guest(host.url,2,'飞二').join()])
 let n=0
 const ask=async(g,m)=>{const k=g.got.filter(m=>m.type==='sky').length;g.send({op:'sky',...m});await until(()=>g.got.filter(m=>m.type==='sky').length>k,'answer');return g.got.findLast(m=>m.type==='sky')}
 const fly=async(g,i,cs,{wait=cs/100+4,cut=0}={})=>{g.send({op:'sky',act:'start',i,n:++n});await new Promise(r=>setTimeout(r,60));ahead+=wait*1000;return ask(g,{act:'end',i,cs,cut,n})}
 let r=await ask(a,{act:'board'});assert.equal(r.boards.length,7);assert.deepEqual(r.mine,Array(7).fill(null));assert.equal(r.done,undefined)
 r=await fly(a,0,3600);assert.deepEqual(r.done,{i:0,cs:3600,was:0,fresh:true,n,rank:1});assert.equal(r.boards[1][0].name,'飞一');assert.equal(r.boards[0].length,1)
 await until(()=>b.got.some(m=>JSON.stringify(m).includes('位列第一')),'a new first place is announced')
 r=await ask(a,{act:'end',i:0,cs:3600,cut:0,n});assert.equal(r.done.fresh,true,'asked again: the same answer')
 r=await fly(b,0,3400);assert.equal(r.done.rank,1);assert.deepEqual(r.boards[1].map(q=>q.name),['飞二','飞一'])
 r=await fly(a,0,3700);assert.equal(r.done.fresh,false);assert.equal(r.done.rank,2);assert.equal(r.mine[1].v,3600,'a slower flight changes nothing')
 r=await fly(a,0,3000,{wait:20});assert.equal(r.done.bad,true,'faster than the clock');r=await fly(a,0,900);assert.equal(r.done.bad,true,'faster than the aircraft')
 r=await ask(a,{act:'end',i:0,cs:3300,cut:0,n:++n});assert.equal(r.done.bad,true,'never started')
 a.send({op:'sky',act:'start',i:1,n:++n});await new Promise(r=>setTimeout(r,60));ahead+=60000
 r=await ask(a,{act:'end',i:1,cs:4000,cut:0,n:n-1});assert.equal(r.done.bad,true);r=await ask(a,{act:'end',i:1,cs:4000,cut:0,n});assert.equal(r.done.rank,1,'a stale answer leaves the running flight alone')
 assert.equal(r.boards[0][0].name,'飞一','two courses beat one');assert.equal(r.boards[0].length,2);assert.ok(r.boards.every(b=>b.length<=SKY_TOP))
 await until(()=>a.profile.sky?.[1]===4000,'written into the character')
 a.send({op:'ranks'});await until(()=>a.got.some(m=>m.type==='ranks'),'ranks');assert.ok(a.got.findLast(m=>m.type==='ranks').boards.sky,'on the general boards too')
 for(const bad of [{act:'start',i:'x'},{act:'start'},{act:'end'},{},{act:'end',i:{},cs:[],n:{}}])a.send({op:'sky',...bad})
 await new Promise(r=>setTimeout(r,200));assert.equal(a.ws.readyState,1)
 for(let i=0;i<60;i++)a.send({op:'sky',act:'board'})
 await new Promise(r=>setTimeout(r,300));assert.ok(a.got.filter(m=>m.type==='sky').length<45,'asked too often: left unanswered')
 a.ws.close();b.ws.close()
}finally{Date.now=real;await host.close()}
console.log('sky: ok')
