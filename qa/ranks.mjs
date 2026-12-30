/** Gear score and leaderboards: scores grow with quality, level and
 * enhancement; boards sort right, show my rank, keep a team's best dungeon
 * time, and let anyone look at a ranked character's gear, online or not. */
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
import {Records,digest} from '../src/records.js'
import {createProfile,addItem,cap,required,slots} from '../src/loot.js'
import {isRaid} from '../src/core.js'
import {createSecret} from '../src/saves.js'
import {openDungeons,closed} from '../src/world.js'
import {makeItem,gearScore,scoreOf,SETS} from '../src/gear.js'
import {build,BOARDS,TOP,entry} from '../src/ranks.js'
import {seedRng} from '../src/core.js'

// Scores: bigger numbers, bigger score, whoever wears the piece.
const rng=seedRng(3),avg=(r,lv)=>{let n=0;for(let i=0;i<300;i++)n+=gearScore(makeItem(r,i%7,lv,rng));return n/300}
assert.ok(avg(0,1)<avg(1,10)&&avg(1,10)<avg(2,20)&&avg(2,20)<avg(3,20)&&avg(3,20)<avg(4,20),'quality and level raise the score')
const t=makeItem(3,0,20,rng)
assert.ok(gearScore(t,10)>gearScore(t,0)*1.45,'enhancement scales the score')
const s=makeItem(4,4,20,()=>.5,0),plain={...s,set:-1}
assert.ok(gearScore(s)>gearScore(plain),'set pieces score a little more')
const str={...t,fx:t.fx.map(([k,v])=>[k==='int'?'str':k,v])},int={...t,fx:t.fx.map(([k,v])=>[k==='str'?'int':k,v])}
assert.equal(gearScore(str),gearScore(int),'the score does not care which class can use it')

// Boards from plain data: order, ties, team dedupe, index.
const fake=(name,lv,score,power)=>({name,hero:1,lv,xp:required(lv),score,st:{atk:power,mag:power/2,power,hp:1,arm:1,res:1,crit:.1,cdmg:1.5,haste:0,dodge:0,heal:0,boss:0}})
const team=(...n)=>n.map(x=>({name:x,hero:2,lv:20}))
const out=build([fake('甲',20,500,90),fake('乙',20,800,80),fake('丙',12,900,95)],[
 {dungeon:0,seconds:300,team:team('甲'),at:1},{dungeon:0,seconds:250,team:team('甲'),at:2},
 {dungeon:0,seconds:280,team:team('乙'),at:3},{dungeon:2,seconds:600,team:team('甲','乙'),at:4},{dungeon:2,seconds:550,team:team('乙','甲'),at:5}])
assert.deepEqual(out.boards.lv.map(r=>r.name),['乙','甲','丙'],'same level: higher gear score first')
assert.deepEqual(out.boards.score.map(r=>r.name),['丙','乙','甲'])
assert.deepEqual(out.boards.atk.map(r=>r.name),['丙','甲','乙'])
assert.deepEqual(out.boards.d0.map(r=>r.v),[250,280],'one row per team, its best time')
assert.equal(out.boards.d2.length,1,'team order does not matter');assert.equal(out.boards.d2[0].v,550)
assert.equal(out.index.d2.get('甲').rank,1)
const older=build([{...fake('丁',20,1,1),best:{S1:200,M1:100}}],[{dungeon:0,seconds:250,team:team('丁'),at:9}])
assert.deepEqual(older.boards.d0.map(r=>[r.v,r.at]),[[200,0]],'an earlier personal best counts on solo boards')
assert.equal(older.boards.d2.length,0,'but not on team boards, where the team is unknown')
assert.equal(build([{...fake('丁',20,1,1),best:{S1:250}}],[{dungeon:0,seconds:250,team:team('丁'),at:9}]).boards.d0[0].at,9,'a tie shows the dated clear')
{const b=build([{...fake('胜者',20,1,1),trio:7},{...fake('常客',20,9,9),trio:2},{...fake('没赢过',20,5,5),trio:0}],[]);assert.deepEqual(b.boards.trio.map(r=>[r.name,r.v]),[['胜者',7],['常客',2]],'wins decide, and nobody without one is listed')
 const p=createProfile(1,false,'甲');assert.equal(entry(p).trio,0);p.counts.trioWin=3;assert.equal(entry(p).trio,3)}
assert.equal(BOARDS.length,(closed.has('P4')?15:17)+openDungeons().length+2+openDungeons().filter(isRaid).length,'two solo raids and every assisted raid, plus one for every open dungeon, two for the tower and the vigil');assert(openDungeons().length>=4)
const many=build(Array.from({length:70},(_,i)=>fake('人'+i,1+i%20,i,i)),[])
assert.equal(many.boards.score.length,TOP,'top 50 only');assert.equal(many.index.score.get('人0').rank,70,'rank kept past 50')

// Through the real host.
const dir=fs.mkdtempSync(path.join(tmpdir(),'longge-ranks-')),file=path.join(dir,'play.sqlite')
const db=new Records(file),keys=[]
const seed=(name,hero,xp,rank,up=0)=>{
 const k=createSecret(),p=createProfile(hero,false,name)
 p.xp=xp;p.gold=100
 if(rank>=0)for(let j=0;j<7;j++){const it=addItem(p,rank,j,-1,seedRng(j+hero),20);p.equip[j]=it.uid}
 p.up=Array(7).fill(up)
 db.create(digest(k),0,p);keys.push(k);return p
}
const strong=seed('强者',1,cap,4,6),mid=seed('中坚',5,cap,3),low=seed('新人',9,0,-1)
db.close()
const host=await startHost({port:0,host:'127.0.0.1',file})
try{
 const a=new Guest(host.url,9,'新人',keys[2]);await a.join()
 a.send({op:'ranks'})
 await until(()=>a.got.some(m=>m.type==='ranks'),'ranks arrive')
 let r=a.got.findLast(m=>m.type==='ranks')
 assert.deepEqual(r.boards.lv.map(x=>x.name),['强者','中坚','新人'])
 assert.deepEqual(r.boards.score.map(x=>x.name),['强者','中坚','新人'])
 assert.equal(r.boards.score[0].v,scoreOf(slots(strong),strong.up),'score matches the sheet')
 assert.equal(r.mine.lv.rank,3,'my rank');assert.ok(r.next>r.at&&r.every===30*60000,'30-minute clock')
 assert.equal(r.boards.atk[0].v,entry(strong).st.atk)
 // A recorded clear appears after the next rebuild, not before.
 const side=new Records(file);side.addClear('run-1',1,412,[{name:'新人',hero:9,lv:8}]);side.addClear('run-2',1,380,[{name:'中坚',hero:5,lv:20}]);side.close()
 await new Promise(res=>setTimeout(res,1600))
 a.send({op:'ranks'});await until(()=>a.got.filter(m=>m.type==='ranks').length>=2,'second read')
 assert.equal(a.got.findLast(m=>m.type==='ranks').boards.d1.length,0,'boards wait for the clock')
 host.rebuildRanks()
 await new Promise(res=>setTimeout(res,1600))
 a.send({op:'ranks'});await until(()=>a.got.filter(m=>m.type==='ranks').length>=3,'third read')
 r=a.got.findLast(m=>m.type==='ranks')
 assert.deepEqual(r.boards.d1.map(x=>x.v),[380,412]);assert.equal(r.mine.d1.rank,2)
 // Look at an offline character's gear from the board.
 a.send({op:'rankPeek',name:'强者'})
 await until(()=>a.mail.some(m=>m.kind==='peek'),'peek arrives')
 const pk=a.mail.find(m=>m.kind==='peek').data
 assert.equal(pk.name,'强者');assert.ok(pk.away&&pk.bag.length===7&&pk.up[0]===6,'offline gear shown')
 console.log('Ranks: gear score, boards, my rank, dungeon times, refresh clock and peek PASS')
}finally{await host.close()}
