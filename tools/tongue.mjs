/** 英文版的词表工具：把游戏里所有会显示的中文找出来，和 src/lang/en.txt 对照。
 *   node tools/tongue.mjs          还缺哪些
 *   node tools/tongue.mjs --all    列出全部
 *   node tools/tongue.mjs --tidy   删掉游戏里已经没有的旧词条
 * 句子里会变的部分写成 {}，例如「还差 {} 级」。 */
import fs from 'node:fs'
import path from 'node:path'
import {parse} from 'acorn'
import {fileURLToPath} from 'node:url'
import {touchHint} from '../src/touch.js'

const root=fileURLToPath(new URL('..',import.meta.url)),HAN=/\p{Script=Han}/u
export const FILE='src/lang/en.txt'
/** Planning notes in design.json that no player sees; the same list as build.mjs. */
const notes=new Set(['ref','refslinks','models','repick','flow','passivecd','read','combo','loop','pins','anchor','budget','extra','items','slotstats','qualities','affix','upgrade','otheritems'])
/** Files whose Chinese never reaches a player's screen. */
const silent=/^src\/(words|lang\/)/
/** Compared or searched with, not shown. */
const tests=new Set(['includes','startsWith','endsWith','indexOf','split','match','matchAll','test','getItem','setItem','has','get'])
/** The same cuts as src/lang/tongue.js makes before it looks a phrase up. */
export const CUT=/\s*[·\n]\s*|\s+\/\s+(?!(?:\d+|\{\}) 层)|\s{2,}|\t/

function pieces(html){
 // Text between tags, and the attributes a player can see or hear.
 if(!/<\/?[a-z]/i.test(html))return [html]
 const out=[]
 for(const m of html.matchAll(/(?:placeholder|aria-label|title|alt|data-none)="([^"]*)"/g))out.push(m[1])
 return out.concat(html.replace(/<style[\s\S]*?<\/style>/g,'').split(/<[^>]*>|^[^<]*>|<[^>]*$/))
}
export function collect(){
 const found=new Map()
 const add=(raw,file)=>{
  for(const p of pieces(raw))for(let s of p.split(CUT)){
   s=s.trim().replace(/\{\d\}/g,'{}').replace(/^(\{\}[\s，。：:、]*)+(?=\{\})/,'')
   if(!HAN.test(s))continue
   // Gear names come as lists of single words.
   for(const q of file==='src/gear.js'&&/^\p{Script=Han}+( \p{Script=Han}+)+$/u.test(s)?s.split(' '):[s])if(!found.has(q))found.set(q,file)
  }
 }
 const read=f=>fs.readFileSync(path.join(root,f),'utf8')
 const js=[]
 const walk=d=>{for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true})){const p=d+'/'+e.name;if(e.isDirectory())walk(p);else if(p.endsWith('.js')&&!silent.test(p))js.push(p)}}
 walk('src')
 // The flying game is a page of its own. The neon signs of its city stay as they are.
 const sky=['levels','main'].map(n=>'sky/game/js/'+n+'.js')
 for(const f of [...js.sort(),'server.mjs','sky/pad.js',...sky]){
  const tree=parse(read(f),{ecmaVersion:'latest',sourceType:f.startsWith('sky')?'script':'module',allowHashBang:true})
  const wordy=n=>n.type==='BinaryExpression'&&n.operator==='+'?wordy(n.left)||wordy(n.right):n.type==='TemplateLiteral'||n.type==='Literal'&&typeof n.value==='string'
  // One sentence, however many pieces it is glued together from.
  const glue=(n,later)=>{
   // (n+1) is a sum, not words.
   if(n.type==='BinaryExpression'&&n.operator==='+'&&wordy(n))return glue(n.left,later)+glue(n.right,later)
   if(n.type==='Literal')return typeof n.value==='string'||typeof n.value==='number'?String(n.value):'{}'
   if(n.type==='TemplateLiteral')return n.quasis.map((q,i)=>q.value.cooked+(i<n.expressions.length?glue(n.expressions[i],later):'')).join('')
   later.push(n);return '{}'
  }
  const visit=(n,up)=>{
   if(!n||typeof n!=='object')return
   if(Array.isArray(n)){for(const x of n)visit(x,up);return}
   if(!n.type)return
   if(n.type==='ImportDeclaration'||n.type==='ExportAllDeclaration')return
   if(n.type==='BinaryExpression'&&/^[!=]==?$/.test(n.operator)){for(const s of [n.left,n.right])if(s.type!=='Literal')visit(s,n);return}
   if(n.type==='SwitchCase'){visit(n.consequent,n);return}
   if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'){
    const {object:o,property:p}=n.callee
    if(o.name==='console')return
    if(tests.has(p.name)){visit(o,n);for(const a of n.arguments)if(a.type!=='Literal')visit(a,n);return}
    if(/^replace/.test(p.name)){visit(o,n);visit(n.arguments[1],n);return}
   }
   if(n.type==='Property'){if(n.computed)visit(n.key,n);visit(n.value,n);return}
   if(n.type==='Literal'||n.type==='TemplateLiteral'||n.type==='BinaryExpression'&&n.operator==='+'&&wordy(n)){
    const later=[],s=glue(n,later)
    if(HAN.test(s))add(s,f)
    for(const l of later)visit(l,n)
    return
   }
   for(const k in n)if(k!=='type'&&k!=='start'&&k!=='end'&&k!=='loc')visit(n[k],n)
  }
  visit(tree,null)
 }
 let from='src/design.json'
 const go=v=>{if(typeof v==='string')add(v,from);else if(v&&typeof v==='object')for(const [k,w] of Object.entries(v))if(!notes.has(k))go(w)}
 go(JSON.parse(read(from)))
 for(from of fs.readdirSync(path.join(root,'src/maps')).filter(f=>f.endsWith('.json')).sort().map(f=>'src/maps/'+f))go(JSON.parse(read(from)))
 add(read('index.html').replace(/^[\s\S]*<body>/,'').replace(/<!--[\s\S]*?-->/g,''),'index.html')
 for(const f of ['sky/game/page.html','sky/pad.html'])add(read(f).replace(/^[\s\S]*<body[^>]*>/,'').replace(/<!--[\s\S]*?-->/g,''),f)
 // On a phone a key is a button: the same hints, reworded.
 for(const [s,f] of [...found])if(touchHint(s)!==s&&!found.has(touchHint(s)))found.set(touchHint(s),f)
 return found
}
/** en.txt: 中文 <tab> English, one to a line; lines that start with # are headings. */
export function table(){
 const out=new Map(),file=path.join(root,FILE)
 if(fs.existsSync(file))for(const l of fs.readFileSync(file,'utf8').split('\n')){
  if(!l||l[0]==='#')continue
  const [zh,en]=l.split('\t');if(en!==undefined)out.set(zh,en)
 }
 return out
}
/** Written back in the order of the source, so that a sentence sits with its neighbours. */
export function write(have,found=collect()){
 const by=new Map()
 for(const [zh,f] of found)if(have.has(zh)){if(!by.has(f))by.set(f,[]);by.get(f).push(zh)}
 const spare=[...have.keys()].filter(k=>!found.has(k))
 let s='# 英文词表：中文 <Tab> 英文。{} 是会变的部分；英文里要换顺序就写 {2} {1}。\n# [y|ies] 按前面的数字选单数或复数，[s] 等于 [|s]。\n# 改完运行 node tools/tongue.mjs 看还缺哪些。\n'
 for(const [f,list] of by)s+='\n# '+f+'\n'+list.map(k=>k+'\t'+have.get(k)).join('\n')+'\n'
 if(spare.length)s+='\n# 只在运行时拼出来的话\n'+spare.map(k=>k+'\t'+have.get(k)).join('\n')+'\n'
 fs.mkdirSync(path.dirname(path.join(root,FILE)),{recursive:true});fs.writeFileSync(path.join(root,FILE),s)
}
/** The button that changes the language is in that language; two only try out a
 * font; the last three are the syllables of a Chinese name (door.js has its own English ones). */
export const same=new Set(['中文','A0海','飞','听 归 长 晚 青 南 星 云 孤 夜 小 阿','风 舟 灯 雪 川 笛 桥 桐 渡 岚 禾 砚','客 生 行 歌 来 远 声 眠'])
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const found=collect(),have=table(),all=process.argv.includes('--all')
 if(process.argv.includes('--tidy')){
  for(const l of fs.readFileSync(path.join(root,FILE),'utf8').split('# 只在运行时拼出来的话')[0].split('\n')){const zh=l.split('\t')[0];if(have.has(zh)&&!found.has(zh)){have.delete(zh);console.log('删掉 '+zh)}}
  write(have,found)
 }
 let last='',n=0
 for(const [s,f] of found)if(all||!have.has(s)&&!same.has(s)){if(f!==last)console.log('\n## '+(last=f));console.log(s);n++}
 console.log('\n'+(all?'共 ':'还缺 ')+n+' 条')
}
