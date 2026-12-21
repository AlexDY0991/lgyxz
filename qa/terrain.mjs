// Builds build/地形样板.html: the 3D terrain trial of 冷杉旧驿道, standalone.
// Same rig, textures and actor factory as the game; no server or account.
import {build} from 'esbuild'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const code=(await build({entryPoints:['qa/terrain-stage.js'],bundle:true,format:'iife',write:false,minify:true,charset:'utf8'})).outputFiles[0].text
const data=(name,mime)=>'data:'+mime+';base64,'+readFileSync('public/'+name).toString('base64')
const files={'model:longge':data('models/longge.glb','model/gltf-binary')}
for(let i=0;i<4;i++)files['surface'+i]=data('surface'+i+'.webp','image/webp')
for(const k of ['road','dirt','meadow','forest'])files['ground:'+k]=data('ground/'+k+'.webp','image/webp')
mkdirSync('build',{recursive:true})
writeFileSync('build/地形样板.html',`<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><title>龙哥英雄传 · 3D 地形样板</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>
*{box-sizing:border-box}body{margin:0;height:100dvh;overflow:hidden;background:#111;color:#eddbb7;font-family:"Songti SC",serif}
canvas{position:fixed;inset:0;touch-action:none}
header{position:fixed;left:max(env(safe-area-inset-left),24px);top:20px;pointer-events:none;text-shadow:0 1px 3px #000}
h1{font-weight:500;letter-spacing:.2em;font-size:22px;margin:0 0 4px}p{margin:0;font-size:13px;letter-spacing:.12em;color:#c9bda5}
nav{position:fixed;right:max(env(safe-area-inset-right),20px);top:20px;display:grid;gap:6px}
button{border:1px solid #82705577;background:#12151add;color:#cbc1af;font:14px "Songti SC",serif;letter-spacing:.08em;min-height:38px;min-width:104px;cursor:pointer}
button:hover{color:#ffdf9b;border-color:#ca9f62}
</style><body><canvas></canvas>
<header><h1>冷杉旧驿道 · 3D 地形样板</h1><p id="status">加载中…</p></header>
<nav><button id="mood">暮色</button><button id="zoom">镜头：同游戏</button><button id="grassBtn">草：开</button><button id="quality">画质：高</button></nav>
<script>globalThis.CHIME_FILES=${JSON.stringify(files)}</script><script>${code.replace(/<\/script/gi,'<\\/script')}</script></body></html>`)
console.log('build/地形样板.html')
