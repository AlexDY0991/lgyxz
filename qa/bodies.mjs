// 图片转 3D 的角色：权重正确、动作里没有拉丝、鞋底踩在地面上。
import {build} from 'esbuild'
import {strict as assert} from 'node:assert'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {launch} from './browser.mjs'
const code=(await build({entryPoints:['qa/bodies-stage.js'],bundle:true,format:'iife',write:false,charset:'utf8'})).outputFiles[0].text
const files={};for(const f of readdirSync('public/models'))files['model:'+f.slice(0,-4)]='data:model/gltf-binary;base64,'+readFileSync('public/models/'+f).toString('base64')
const browser=await launch()
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.addScriptTag({content:'globalThis.CHIME_FILES='+JSON.stringify(files)});await page.addScriptTag({content:code})
 for(const r of await page.evaluate(()=>check())){
  console.log(JSON.stringify(r))
  assert.ok(!r.missing,r.file+' did not load')
  assert.ok(r.bones&&r.weight<1e-4,r.file+' weights')
  assert.ok(r.stretch<.3,r.file+' tears: '+r.where)
  for(const [k,v] of Object.entries(r.fist))assert.ok(k==='nock'?v<.03:v>=9,r.file+' hand is off the weapon: '+k+' '+v)
  assert.ok(r.triangles<15000&&statSync('public/models/'+r.file+'.glb').size<900e3,r.file+' is too heavy for a phone')
  for(const [k,y] of Object.entries(r.soles))assert.ok(y>-.06&&y<.09,r.file+' '+k+' sole at '+y)
 }
 assert.deepEqual(errors,[])
 console.log('PASS painted bodies')
}finally{await browser.close()}
