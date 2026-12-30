/** longge-net: the server's five-minute line reads back, says where to look and
 * names nobody. And what a hero gains is on disk within half a second. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {read,verdict,table} from '../tools/deploy/net.mjs'
import {startHost} from '../server.mjs'
import {Guest,until} from './rooms.mjs'
const row=(o={})=>({t:'2026-12-31T04:00:00.000Z',n:10,ms:60,worst:120,far:0,rough:0,slow:0,hitch:20,...o})
const log='started\n'+JSON.stringify({net:row()})+'\nxx {"net":broken\n'
assert.equal(read(log).length,1);assert.equal(verdict(read(log)),'网络正常。');assert.match(table(read(log)),/12:00.*在线 10 人/)
assert.match(verdict([row({hitch:900})]),/服务器自己停顿/);assert.match(verdict([row({rough:6})]),/带宽/);assert.match(verdict([row({rough:1})]),/少数人/);assert.match(verdict([row({slow:4})]),/画质/);assert.match(verdict([]),/还没有记录/)
const dir=fs.mkdtempSync(path.join(tmpdir(),'longge-lines-')),file=path.join(dir,'a.sqlite'),host=await startHost({file,host:'127.0.0.1',port:0})
try{
 const a=await new Guest(host.url,1,'存盘一').join(),p=[...host.world.people.values()][0]
 a.send({op:'pingTime',ms:80,slack:120,fps:58});a.send({op:'pingTime',ms:'x',slack:null})
 const db=new DatabaseSync(file,{readOnly:true}),gold=()=>JSON.parse(db.prepare('SELECT profile FROM hero').get().profile).gold
 for(let i=0;i<3;i++){p.data.gold+=77;p.data.v++;const want=p.data.gold;await until(()=>gold()>=want,'saved',900)}
 assert.equal(host.world.people.size,1);db.close();a.ws.close()
}finally{await host.close();fs.rmSync(dir,{recursive:true,force:true})}
console.log('PASS network notes and prompt saving')
