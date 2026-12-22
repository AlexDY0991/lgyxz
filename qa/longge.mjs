// Standalone inspection stage. Builds from the same rig, textures and actor
// factory as the game, without a server, user credentials or WebSocket.
import {build} from 'esbuild'
import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
const code=(await build({entryPoints:['qa/longge-stage.js'],bundle:true,format:'iife',write:false,minify:true,charset:'utf8'})).outputFiles[0].text
const data=(name,mime)=>'data:'+mime+';base64,'+readFileSync('public/'+name).toString('base64')
const files={}
for(const file of readdirSync('public/models'))if(file.endsWith('.glb'))files['model:'+file.slice(0,-4)]=data('models/'+file,'model/gltf-binary')
for(let i=0;i<4;i++)files['surface'+i]=data('surface'+i+'.webp','image/webp')
for(const file of readdirSync('public/audio'))if(file.endsWith('.mp3'))files['audio:'+file.slice(0,-4)]=data('audio/'+file,'audio/mpeg')
mkdirSync('build',{recursive:true})
writeFileSync('build/龙哥·试装.html',`<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><title>龙哥英雄传 · 演武厅</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>
*{box-sizing:border-box}body{margin:0;height:100dvh;overflow:hidden;background:radial-gradient(ellipse at 52% 40%,#39424d,#191e27 44%,#080b10 83%);color:#eddbb7;font-family:"Songti SC",serif}
canvas{position:fixed;inset:0;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}
header,nav,aside{position:fixed;left:max(env(safe-area-inset-left),4vw);user-select:none}
header{top:6vh}small{letter-spacing:.32em;font:12px Georgia;color:#c1a77d}
h1{font-weight:500;letter-spacing:.23em;font-size:clamp(28px,4vw,62px);margin:.25em 0}
p{font-size:13px;letter-spacing:.22em;color:#b9ac98}
nav{bottom:max(5vh,env(safe-area-inset-bottom));display:flex;gap:5px;flex-wrap:wrap}
aside{right:max(env(safe-area-inset-right),4vw);left:auto;top:6vh;display:grid;gap:5px}
button{border:1px solid #82705577;background:#12151adc;color:#cbc1af;font:15px "Songti SC",serif;letter-spacing:.1em;min-height:42px;min-width:74px;cursor:pointer}
button.on,button:hover{color:#ffdf9b;border-color:#ca9f62;background:#32281f}
select{background:#151923;color:#dfc598;padding:8px 12px;font:15px "Songti SC",serif;border:1px solid #b2905966}
nav{max-width:92vw;right:4vw}.audition{display:grid;gap:6px;margin-top:6px;width:max-content}.audition div{display:flex;gap:5px}.audition button{flex:1;font-size:13px;min-height:35px}button:disabled{display:none}
@media(max-width:1150px),(max-height:520px){nav{left:3vw;bottom:3vh;gap:3px}button{padding:0 5px;min-width:44px;font-size:12px;min-height:32px}aside{right:3vw;top:3vh}header{top:3vh;left:3vw}small,p{display:none}h1{font-size:24px}select{padding:6px;font-size:13px}}
</style><body><canvas></canvas><header><small>THE THIRTEENTH CHIME</small><h1>龙哥</h1><p>重甲　·　方天画戟</p><select aria-label="英雄"></select><div class="audition"><select id="music" aria-label="场景音乐"><option value="">场景音乐 · 关</option><option value="p0">云冠港</option><option value="p1">钟鸣原野</option><option value="p2">坠星海崖</option><option value="s1">棘冠兽穴</option><option value="s2">倒影书库</option><option value="m1">逆潮钟庭</option><option value="m2">黑日王座</option></select><div><button id="pick">选角词</button><button id="ult">绝技词</button></div></div></header>
<nav><button class="on">待机</button><button>奔跑</button><button>举盾</button><button>横扫</button><button>重击</button><button>慢走</button><button>急停</button><button>转身</button><button>绝技</button><button>连招</button><button>翻滚</button><button>受击</button><button>倒地</button></nav>
<aside><button id="view">近景</button><button id="spin">环视</button><button id="pause">暂停</button><button id="slow">慢放</button><button id="compare">原模型</button></aside>
<script>globalThis.CHIME_FILES=${JSON.stringify(files)}</script><script>${code.replace(/<\/script/gi,'<\\/script')}</script></body></html>`)
