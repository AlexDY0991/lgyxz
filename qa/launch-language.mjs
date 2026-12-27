// Run the same first-frame check as the native shell, including pre-0.8.10 clients.
import fs from 'node:fs'
import {strict as assert} from 'node:assert'
import {runInNewContext} from 'node:vm'
const swift=fs.readFileSync('ios/Game.swift','utf8')
const code=swift.split('let check = """')[1].split('"""')[0].replace('\\(source == .server)','true')
function frame(boot,line,ready=false,version='v'){
 const document={
  getElementById:id=>id==='loading'?{dataset:{boot},hidden:ready}:{innerText:line},
  querySelector:()=>({content:version})
 }
 return runInNewContext(code,{document,window:{CHIME_BUILD:'v',LONGGE_READY:ready}})
}
assert.equal(frame('error','xyz'),'invalid')
assert.equal(frame('loading','失败'),'wait')
assert.equal(frame('loading','ok',true),'ready')
assert.equal(frame('loading','ok',true,'old'),'invalid')
for(const m of ['游戏启动失败','Version sync failed.','The game could not be opened.'])assert.equal(frame(undefined,m),'invalid')
assert.equal(frame(undefined,'Loading'),'wait')
const pbx=fs.readFileSync('ios/Longge.xcodeproj/project.pbxproj','utf8')
for(const [loc,name] of [['en','Legends of Longge'],['zh-Hans','龙哥传说'],['zh-Hant','龍哥傳說']]){
 const file=loc+'.lproj/InfoPlist.strings'
 assert(pbx.includes(file))
 assert.equal(fs.readFileSync('ios/'+file,'utf8').trim(),'"CFBundleDisplayName" = "'+name+'";')
}
console.log('PASS iOS first-frame JS, legacy fallback, version mismatch and localized bundle names')
