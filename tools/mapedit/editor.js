/**
 * Map editor. Shows a map's painted plate (one image, or the 900 × 600 tiles of
 * a large map) under its data: walkable floors, roads, walls, pits, water,
 * swaying brush, foreground covers, fires, points, foe packs and the spawn.
 * Everything can be drawn, dragged and deleted; the walkable grid the server
 * builds from it is drawn live, and points or packs off the walkable ground are
 * flagged. Maps in src/maps/*.json are saved in place; a map from world.js is
 * exported as JSON to paste back.
 *
 * Mouse: click to select; drag handles or the whole shape; on empty ground,
 * click to start a shape (Enter or double-click ends it); Shift-click starts
 * one on top of another shape. Right-click a corner
 * to delete it, double-click an edge to add one. Space-drag or middle-drag
 * pans, the wheel zooms. Delete removes the selection, Ctrl+Z undoes.
 */
import {zones} from '../../src/world.js'
import {Grid} from '../../src/nav.js'
import {S,MW,MH,sizeOf,code} from '../../src/core.js'

const $=id=>document.getElementById(id)
const canvas=$('view'),g=canvas.getContext('2d')
const served=location.protocol.startsWith('http')
const params=new URLSearchParams(location.search)

const LAYERS={
 floors:{name:'可走区域',kind:'poly',color:'#4fd27f'},
 ways:{name:'道路（带宽度）',kind:'way',color:'#f2c14e'},
 block:{name:'墙与障碍',kind:'poly',color:'#ff4f4f'},
 holes:{name:'坑与柱子',kind:'hole',color:'#ff8f3f'},
 water:{name:'水面',kind:'poly',color:'#48aaff'},
 brush:{name:'草丛（随风动）',kind:'poly',color:'#a6e35f'},
 covers:{name:'前景遮挡',kind:'cover',color:'#d68cff'},
 bridges:{name:'桥',kind:'bridge',color:'#c9a27a'},
 fire:{name:'火光',kind:'fire',color:'#ff9d3a'},
 points:{name:'点位',kind:'point',color:'#ffe08a'},
 packs:{name:'怪物群',kind:'pack',color:'#ff6b6b'},
 spawn:{name:'出生点',kind:'spawn',color:'#7ff6ff'},
}
const KINDS={task:'任务点',gate:'传送门',service:'服务',story:'故事',chest:'宝箱',boss:'首领',exit:'出口',mechanism:'机关',
 portal:'传送阵',bonfire:'篝火（复活点）',cache:'隐藏宝箱',elite:'精英',fieldboss:'野外首领',event:'限时事件',area:'区域名',practice:'演武'}
const MOODS={sun:'晴',sea:'海',ice:'冰',fire:'火'}

let map=null,file=null,layer='floors',sel=null,drawing=null,zoom=1,ox=0,oy=0
let undo=[],redo=[],plate=[],grid=null,gridImage=null,gridError='',offGround=[],dirty=false
const show={plate:true,grid:true,all:true,labels:true}
let mouse={x:0,y:0,sx:0,sy:0},drag=null,space=false

// ---------- shapes: handles, hit tests, drawing ----------
const pairs=(a,from=0)=>{const out=[];for(let i=from;i+1<a.length;i+=2)out.push(i);return out}
function handles(L,o){
 const k=LAYERS[L].kind
 if(k==='poly')return pairs(o).map(i=>({x:o[i],y:o[i+1],set:(x,y)=>{o[i]=x;o[i+1]=y},del:()=>o.length>6&&o.splice(i,2)}))
 if(k==='way')return pairs(o,1).map(i=>({x:o[i],y:o[i+1],set:(x,y)=>{o[i]=x;o[i+1]=y},del:()=>o.length>5&&o.splice(i,2)}))
 if(k==='cover')return [0,2].map(i=>({x:o[i],y:o[i+1],foot:true,set:(x,y)=>{o[i]=x;o[i+1]=y}}))
  .concat(pairs(o,4).map(i=>({x:o[i],y:o[i+1],set:(x,y)=>{o[i]=x;o[i+1]=y},del:()=>o.length>10&&o.splice(i,2)})))
 if(k==='bridge')return [0,2].map(i=>({x:o[i],y:o[i+1],set:(x,y)=>{o[i]=x;o[i+1]=y}}))
 if(k==='hole'||k==='fire')return [{x:o[0],y:o[1],set:(x,y)=>{o[0]=x;o[1]=y}}]
 if(k==='point'||k==='pack')return [{x:o.x,y:o.y,set:(x,y)=>{o.x=x;o.y=y}}]
 if(k==='spawn')return [{x:o[0],y:o[1],set:(x,y)=>{o[0]=x;o[1]=y}}]
 return []
}
function outline(L,o){
 const k=LAYERS[L].kind
 return k==='poly'?o:k==='cover'?o.slice(4):null
}
function inside(x,y,pts){
 let c=false
 for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
  const x1=pts[i],y1=pts[i+1],x2=pts[j],y2=pts[j+1]
  if((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)c=!c
 }
 return c
}
const segDist=(x,y,a,b,c,d)=>{const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));return Math.hypot(x-a-t*u,y-b-t*v)}
function hit(L,o,x,y){
 const k=LAYERS[L].kind,pad=8/zoom
 const ring=outline(L,o)
 if(ring)return inside(x,y,ring)
 if(k==='way'){for(let i=1;i+3<o.length;i+=2)if(segDist(x,y,o[i],o[i+1],o[i+2],o[i+3])<o[0])return true;return false}
 if(k==='bridge')return segDist(x,y,o[0],o[1],o[2],o[3])<o[4]/2
 if(k==='hole'){const ry=o[3]??o[2]*S;return ((x-o[0])/o[2])**2+((y-o[1])/ry)**2<1}
 if(k==='fire')return Math.hypot(x-o[0],y-o[1])<Math.max(pad,(o[2]||19)*.6)
 if(k==='point'||k==='pack')return Math.hypot(x-o.x,y-o.y)<Math.max(pad,10)
 return false
}
function path(pts,close=true){g.beginPath();for(let i=0;i+1<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);if(close)g.closePath()}
function drawShape(L,o,on,faint){
 const {kind,color}=LAYERS[L],lw=1/zoom
 g.globalAlpha=faint?.45:1
 g.strokeStyle=color;g.fillStyle=color+(on?'55':'2a');g.lineWidth=(on?2.2:1.3)*lw
 if(kind==='poly'){path(o);g.fill();g.stroke()}
 else if(kind==='cover'){path(o.slice(4));g.fill();g.stroke();g.setLineDash([6*lw,4*lw]);path(o.slice(0,4),false);g.lineWidth=3*lw;g.stroke();g.setLineDash([])}
 else if(kind==='way'){
  g.lineCap=g.lineJoin='round';g.strokeStyle=color+(on?'70':'40');g.lineWidth=o[0]*2;path(o.slice(1),false);g.stroke()
  g.strokeStyle=color;g.lineWidth=(on?2:1.2)*lw;path(o.slice(1),false);g.stroke()
 }
 else if(kind==='bridge'){g.lineCap='butt';g.strokeStyle=color+(on?'90':'60');g.lineWidth=o[4];path(o.slice(0,4),false);g.stroke()}
 else if(kind==='hole'){g.beginPath();g.ellipse(o[0],o[1],o[2],o[3]??o[2]*S,0,0,Math.PI*2);g.fill();g.stroke()}
 else if(kind==='fire'){
  g.beginPath();g.arc(o[0],o[1],o[2]||19,0,Math.PI*2);g.fill();g.stroke()
  g.fillStyle=color;g.beginPath();g.arc(o[0],o[1],3*lw,0,Math.PI*2);g.fill()
 }
 else if(kind==='point'||kind==='pack'){
  const r=(kind==='pack'?7:6)*lw,bad=offGround.includes(o)
  g.fillStyle=bad?'#ff2020':color;g.strokeStyle='#120c08';g.lineWidth=2*lw
  g.beginPath()
  if(kind==='pack')g.arc(o.x,o.y,r,0,Math.PI*2);else{g.moveTo(o.x,o.y-r*1.4);g.lineTo(o.x+r,o.y);g.lineTo(o.x,o.y+r*1.4);g.lineTo(o.x-r,o.y);g.closePath()}
  g.fill();g.stroke()
  if(bad){g.strokeStyle='#ff2020';g.lineWidth=2*lw;g.beginPath();g.arc(o.x,o.y,r*2.4,0,Math.PI*2);g.stroke()}
  if(show.labels&&(on||zoom>.55)){
   const label=kind==='pack'?o.id+' · '+(o.enemies||[]).join(' '):(o.name||o.id)+(o.kind&&o.kind!=='task'?' ['+(KINDS[o.kind]||o.kind)+']':'')
   text(label,o.x,o.y-14*lw,on?'#fff':'#f3e6c8')
  }
 }
 else if(kind==='spawn'){
  g.strokeStyle=color;g.lineWidth=2.5*lw;g.beginPath();g.arc(o[0],o[1],10*lw,0,Math.PI*2);g.moveTo(o[0]-16*lw,o[1]);g.lineTo(o[0]+16*lw,o[1]);g.moveTo(o[0],o[1]-16*lw);g.lineTo(o[0],o[1]+16*lw);g.stroke()
  if(show.labels)text('出生点',o[0],o[1]-20*lw,color)
 }
 g.globalAlpha=1
 if(on)for(const h of handles(L,o)){
  g.fillStyle=h.foot?'#ffffff':color;g.strokeStyle='#000';g.lineWidth=1.5*lw
  g.beginPath();g.rect(h.x-4*lw,h.y-4*lw,8*lw,8*lw);g.fill();g.stroke()
 }
}
function text(t,x,y,c){
 g.save();g.translate(x,y);g.scale(1/zoom,1/zoom)
 g.font='600 12px "PingFang SC","Noto Sans CJK SC",sans-serif';g.textAlign='center'
 g.lineWidth=3;g.strokeStyle='#000c';g.strokeText(t,0,0);g.fillStyle=c;g.fillText(t,0,0)
 g.restore()
}
const list=L=>L==='spawn'?[map.spawn]:(map[L]||=[])

// ---------- rendering ----------
function render(){
 if(!map)return
 const W=canvas.clientWidth,H=canvas.clientHeight,dpr=devicePixelRatio||1
 if(canvas.width!==Math.round(W*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)}
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#15161a';g.fillRect(0,0,W,H)
 g.setTransform(dpr*zoom,0,0,dpr*zoom,-ox*zoom*dpr,-oy*zoom*dpr)
 const [w,h]=sizeOf(map)
 g.fillStyle='#24262c';g.fillRect(0,0,w,h)
 if(show.plate)for(const p of plate)if(p.img.complete&&p.img.naturalWidth)g.drawImage(p.img,p.x,p.y,p.w,p.h)
 if(show.grid&&gridImage){g.imageSmoothingEnabled=false;g.globalAlpha=.42;g.drawImage(gridImage,0,0,grid.W*3,grid.H*3);g.globalAlpha=1;g.imageSmoothingEnabled=true}
 g.strokeStyle='#ffffff30';g.lineWidth=1/zoom
 for(let x=MW;x<w;x+=MW){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
 for(let y=MH;y<h;y+=MH){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
 for(const L of Object.keys(LAYERS)){
  if(L!==layer&&!show.all)continue
  for(const o of list(L))if(o)drawShape(L,o,sel&&sel.layer===L&&sel.o===o,L!==layer)
 }
 if(drawing){
  const {color}=LAYERS[layer]
  g.strokeStyle=color;g.lineWidth=2/zoom;g.setLineDash([5/zoom,4/zoom])
  path([...drawing.pts,mouse.x,mouse.y],false);g.stroke();g.setLineDash([])
  for(let i=0;i<drawing.pts.length;i+=2){g.fillStyle=color;g.fillRect(drawing.pts[i]-3/zoom,drawing.pts[i+1]-3/zoom,6/zoom,6/zoom)}
 }
 g.setTransform(1,0,0,1,0,0)
}
let frame=0
const paint=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;render()})}

// ---------- walkable grid preview ----------
let gridTimer=0
function rebuild(){
 clearTimeout(gridTimer)
 gridTimer=setTimeout(()=>{
  try{grid=new Grid(map);gridError=''}catch(e){grid=null;gridError=e.message}
  gridImage=null;offGround=[]
  if(grid){
   const c=document.createElement('canvas');c.width=grid.W;c.height=grid.H
   const x=c.getContext('2d'),data=x.createImageData(grid.W,grid.H)
   for(let i=0;i<grid.LEN;i++)if(grid.cells[i])data.data.set([90,255,150,255],4*i)
   x.putImageData(data,0,0);gridImage=c
   for(const o of [...map.points||[],...map.packs||[]])if(!grid.open(o.x,o.y))offGround.push(o)
  }
  status();paint()
 },120)
}

// ---------- editing ----------
const snap=()=>JSON.stringify(map)
function mark(){undo.push(snap());if(undo.length>120)undo.shift();redo.length=0;dirty=true;title()}
function changed(){rebuild();panel();paint()}
function restore(from,to){if(!from.length)return;to.push(snap());map=JSON.parse(from.pop());sel=null;drawing=null;dirty=true;title();changed()}
const round=n=>Math.round(n)
function finish(){
 if(!drawing)return
 const pts=drawing.pts.map(round),k=LAYERS[layer].kind
 if((k==='way'&&pts.length>=4)||(k!=='way'&&pts.length>=6)){
  mark()
  let o=pts
  if(k==='way')o=[24,...pts]
  if(k==='cover'){
   const xs=pts.filter((_,i)=>i%2===0),ys=pts.filter((_,i)=>i%2===1),y=Math.max(...ys)
   o=[Math.min(...xs),y,Math.max(...xs),y,...pts]
  }
  list(layer).push(o);sel={layer,o}
 }
 drawing=null;changed()
}
function place(x,y){
 const k=LAYERS[layer].kind;x=round(x);y=round(y)
 let o
 if(k==='hole')o=[x,y,16]
 else if(k==='fire')o=[x,y]
 else if(k==='bridge')o=[x-40,y,x+40,y,30]
 else if(k==='point')o={id:uniq('p'),name:'新点位',x,y,kind:'task'}
 else if(k==='pack')o={id:uniq('pack'),x,y,enemies:['moss','moss']}
 else if(k==='spawn'){mark();map.spawn=[x,y];sel={layer,o:map.spawn};changed();return}
 else{drawing={pts:[x,y]};paint();return}
 mark();list(layer).push(o);sel={layer,o};changed()
}
function uniq(base){
 const used=new Set([...map.points||[],...map.packs||[]].map(o=>o.id))
 for(let i=1;;i++)if(!used.has(base+i))return base+i
}
function remove(){
 if(!sel||sel.layer==='spawn')return
 mark();const a=list(sel.layer);a.splice(a.indexOf(sel.o),1);sel=null;changed()
}

// ---------- side panel ----------
function field(label,value,set,type='text',options){
 const row=document.createElement('label');row.textContent=label
 let input
 if(options){input=document.createElement('select');for(const [k,v] of Object.entries(options)){const o=new Option(v+'  '+k,k);input.add(o)};input.value=value??''}
 else{input=document.createElement('input');input.type=type;input.value=value??''}
 input.onchange=()=>{mark();set(type==='number'?+input.value:input.value);changed()}
 row.append(input);return row
}
function panel(){
 const box=$('props');box.replaceChildren()
 const head=document.createElement('h3')
 if(!sel){
  head.textContent='地图';box.append(head)
  const [w,h]=sizeOf(map)
  box.append(field('编号 id',map.id,v=>map.id=+v,'number'),field('名字',map.name,v=>map.name=v),field('氛围',map.mood,v=>map.mood=v,'text',MOODS),
   field('副标题',map.subtitle,v=>map.subtitle=v),field('底图编号 art',map.art??map.id,v=>map.art=+v,'number'),
   field('宽（900 的倍数）',w,v=>{map.w=Math.max(MW,Math.round(v/MW)*MW);loadPlate()},'number'),field('高（600 的倍数）',h,v=>{map.h=Math.max(MH,Math.round(v/MH)*MH);loadPlate()},'number'))
  return
 }
 const {layer:L,o}=sel,k=LAYERS[L].kind
 head.textContent=LAYERS[L].name;box.append(head)
 if(k==='way')box.append(field('半宽',o[0],v=>o[0]=v,'number'))
 if(k==='hole')box.append(field('横半径',o[2],v=>o[2]=v,'number'),field('纵半径（空=自动）',o[3]??'',v=>v===''||v===0?o.splice(3):o[3]=v,'number'))
 if(k==='fire')box.append(field('光照半径',o[2]??19,v=>o[2]=v,'number'),field('亮度',o[3]??.36,v=>o[3]=v,'number'))
 if(k==='bridge')box.append(field('桥宽',o[4],v=>o[4]=v,'number'))
 if(k==='point')box.append(field('id',o.id,v=>o.id=v),field('名字',o.name,v=>o.name=v),field('类型',o.kind,v=>o.kind=v,'text',KINDS),field('值（目标地图 / 服务 / 文本）',o.value,v=>o.value=/^\d+$/.test(v)?+v:v))
 if(k==='pack')box.append(field('id',o.id,v=>o.id=v),field('怪物（空格分开）',(o.enemies||[]).join(' '),v=>o.enemies=v.split(/[\s,，]+/).filter(Boolean)),
  field('等级（空=按距离）',o.lv??'',v=>v?o.lv=v:delete o.lv,'number'))
 const info=document.createElement('p');info.className='hint'
 info.textContent=k==='point'||k==='pack'?`坐标 ${o.x}, ${o.y}`+(offGround.includes(o)?'  ·  不在可走区域上！':''):'拖动方块改形状；右键方块删角；双击边加角；Delete 删除整个。'
 box.append(info)
}
function status(){
 const [w,h]=sizeOf(map)
 const cell=grid?grid.open(mouse.x,mouse.y):false
 $('status').textContent=`${map.name} · ${w}×${h}`+(map.w||map.h?`（${w/MW}×${h/MH} 块）`:'')+
  `   ·   光标 ${round(mouse.x)}, ${round(mouse.y)}${cell?' 可走':''}`+
  (grid?`   ·   可走格 ${grid.count}`:'')+(gridError?'   ·   ⚠ '+gridError:'')+
  (offGround.length?`   ·   ⚠ ${offGround.length} 个点位/怪物群不在可走区域上：`+offGround.map(o=>o.name||o.id).join('、'):'')
 $('status').className=gridError||offGround.length?'warn':''
}
function title(){$('file').textContent=(file?file:'world.js · 只能导出')+(dirty?' · 未保存':'')}
function layersBar(){
 const bar=$('layers');bar.replaceChildren()
 Object.entries(LAYERS).forEach(([L,v],i)=>{
  const b=document.createElement('button');b.className=L===layer?'on':''
  b.innerHTML=`<i style="background:${v.color}"></i>${v.name}<small>${L==='spawn'?'':list(L).length}</small>`
  b.title='快捷键 '+(i<9?i+1:'')
  b.onclick=()=>{layer=L;sel=null;drawing=null;layersBar();panel();paint()}
  bar.append(b)
 })
}

// ---------- loading ----------
function loadPlate(){
 const [w,h]=sizeOf(map),art=code(map.art??map.id)
 const src=n=>(served?'/public/':'../../public/')+n+'.webp'
 plate=[]
 if(w>MW||h>MH){
  const overview={img:new Image(),x:0,y:0,w,h};overview.img.src=src('map'+art);overview.img.onload=paint;plate.push(overview)
  for(let r=0;r<h/MH;r++)for(let c=0;c<w/MW;c++){
   const p={img:new Image(),x:c*MW,y:r*MH,w:MW,h:MH};p.img.onload=paint;p.img.onerror=()=>{};p.img.src=src('land'+art+'_'+c+'_'+r);plate.push(p)
  }
 }else{const p={img:new Image(),x:0,y:0,w:MW,h:MH};p.img.onload=paint;p.img.src=src('land'+art);plate.push(p)}
 fit()
}
function fit(){
 const [w,h]=sizeOf(map),W=canvas.clientWidth,H=canvas.clientHeight
 zoom=Math.min(W/w,H/h)*.96;ox=(w-W/zoom)/2;oy=(h-H/zoom)/2;paint()
}
function open(m,f){
 // world.js zones carry derived fields; keep only map data.
 const skip=new Set(['region','index','place','dungeon','party','next','packLevels'])
 map=JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(m).filter(([k])=>!skip.has(k)))))
 file=f;sel=null;drawing=null;undo=[];redo=[];dirty=false
 title();layersBar();panel();loadPlate();rebuild()
}
async function pickList(){
 const pick=$('pick');pick.replaceChildren()
 if(served){
  const files=await fetch('/maps').then(r=>r.json()).catch(()=>[])
  for(const f of files)pick.add(new Option('📄 '+f,'file:'+f))
 }
 for(const z of Object.values(zones))pick.add(new Option(z.id+' · '+z.name+(z.w?' （大地图）':''),'zone:'+z.id))
}
async function choose(v){
 if(dirty&&!confirm('当前地图还没保存，确定切换？'))return
 if(v.startsWith('file:')){const f=v.slice(5);open(await fetch('/maps/'+f).then(r=>r.json()),f)}
 else open(zones[v.slice(5)],null)
 $('pick').value=v
}
async function save(){
 if(!file){
  if(!served)return exportJson()
  const name=prompt('存为 src/maps/ 下的文件名（字母数字）','field'+map.id)
  if(!name||!/^[a-z0-9_-]+$/i.test(name))return
  file=name+'.json'
 }
 const r=await fetch('/maps/'+file,{method:'PUT',body:JSON.stringify(map,null,1)})
 if(!r.ok)return alert('保存失败：'+await r.text())
 dirty=false;title();pickList().then(()=>$('pick').value='file:'+file)
}
function exportJson(){
 const blob=new Blob([JSON.stringify(map,null,1)],{type:'application/json'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(file||'map'+map.id+'.json');a.click()
}
function create(){
 if(dirty&&!confirm('当前地图还没保存，确定新建？'))return
 const id=+prompt('新大地图编号（不要和已有地图重复）','30');if(!id)return
 const cols=+prompt('横向几块（每块 900 宽）','4')||4,rows=+prompt('纵向几块（每块 600 高）','4')||4
 const w=cols*MW,h=rows*MH,cx=w/2,cy=h/2
 open({id,name:'新大地图',mood:'sun',w,h,art:id,spawn:[cx,cy],subtitle:'',
  floors:[[cx-120,cy-80,cx+120,cy-80,cx+120,cy+80,cx-120,cy+80]],ways:[],holes:[],block:[],water:[],brush:[],fire:[],points:[],packs:[]},'field'+id+'.json')
 dirty=true;title()
}

// ---------- input ----------
const toMap=(sx,sy)=>({x:ox+sx/zoom,y:oy+sy/zoom})
function grab(x,y){
 if(sel)for(const h of handles(sel.layer,sel.o))if(Math.abs(h.x-x)<7/zoom&&Math.abs(h.y-y)<7/zoom)return {h}
 const order=[layer]
 for(const L of order){
  const a=list(L)
  for(let i=a.length-1;i>=0;i--)if(a[i]&&hit(L,a[i],x,y))return {o:a[i],layer:L}
 }
 return null
}
canvas.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('mousedown',e=>{
 // Enter must end a shape, not press the last button clicked.
 document.activeElement?.blur?.()
 const r=canvas.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top,{x,y}=toMap(sx,sy)
 if(e.button===1||space||(e.button===2&&!grab(x,y)?.h)){drag={pan:true,sx,sy,ox,oy};return}
 // Shift-click always starts a new shape, even on top of another one.
 const got=drawing||e.shiftKey&&e.button===0?null:grab(x,y)
 if(e.button===2){if(got?.h?.del){mark();got.h.del();changed()}return}
 if(drawing){drawing.pts.push(round(x),round(y));paint();return}
 if(got?.h){mark();drag={h:got.h};return}
 if(got?.o){sel={layer:got.layer,o:got.o};mark();drag={move:got.o,layer:got.layer,x,y,moved:false};panel();paint();return}
 if(sel&&!e.shiftKey){sel=null;panel();paint();return}
 sel=null;place(x,y)
})
addEventListener('mousemove',e=>{
 const r=canvas.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top
 Object.assign(mouse,toMap(sx,sy),{sx,sy})
 if(drag?.pan){ox=drag.ox-(sx-drag.sx)/zoom;oy=drag.oy-(sy-drag.sy)/zoom}
 else if(drag?.h){drag.h.set(round(mouse.x),round(mouse.y));rebuild()}
 else if(drag?.move){
  const dx=round(mouse.x-drag.x),dy=round(mouse.y-drag.y)
  if(dx||dy){moveBy(drag.layer,drag.move,dx,dy);drag.x+=dx;drag.y+=dy;drag.moved=true;rebuild()}
 }
 if(map){status();paint()}
})
addEventListener('mouseup',()=>{
 if(drag?.move&&!drag.moved)undo.pop()
 if(drag&&!drag.pan)panel()
 drag=null
})
canvas.addEventListener('dblclick',e=>{
 if(drawing)return finish()
 if(!sel)return
 const ring=outline(sel.layer,sel.o)||(LAYERS[sel.layer].kind==='way'?sel.o:null)
 if(!ring)return
 const o=sel.o,from=LAYERS[sel.layer].kind==='way'?1:LAYERS[sel.layer].kind==='cover'?4:0,{x,y}=mouse
 let best=-1,d=12/zoom
 for(let i=from;i+1<o.length;i+=2){
  const j=i+2<o.length?i+2:(from===1?-1:from)
  if(j<0)continue
  const q=segDist(x,y,o[i],o[i+1],o[j],o[j+1]);if(q<d){d=q;best=i}
 }
 if(best>=0){mark();o.splice(best+2,0,round(x),round(y));changed()}
})
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 const before=toMap(mouse.sx,mouse.sy)
 zoom=Math.min(8,Math.max(.05,zoom*Math.exp(-e.deltaY*.0015)))
 ox=before.x-mouse.sx/zoom;oy=before.y-mouse.sy/zoom;paint()
},{passive:false})
function moveBy(L,o,dx,dy){
 const k=LAYERS[L].kind
 if(k==='point'||k==='pack'){o.x+=dx;o.y+=dy;return}
 const from=k==='way'?1:0,to=k==='hole'||k==='fire'||k==='spawn'?2:k==='bridge'?4:o.length
 for(let i=from;i+1<to;i+=2){o[i]+=dx;o[i+1]+=dy}
}
addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return
 if(e.code==='Space'){space=true;e.preventDefault()}
 if(e.key==='Enter')finish()
 if(e.key==='Escape'){drawing=null;sel=null;panel();paint()}
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?restore(redo,undo):restore(undo,redo)}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}
 const n=+e.key
 if(n>=1&&n<=9&&!e.ctrlKey&&!e.metaKey){layer=Object.keys(LAYERS)[n-1];sel=null;drawing=null;layersBar();panel();paint()}
})
addEventListener('keyup',e=>{if(e.code==='Space')space=false})
addEventListener('resize',paint)
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()})
for(const [k,label] of Object.entries({plate:'底图',grid:'可走格',all:'其他图层',labels:'名字'})){
 const b=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=show[k]
 c.onchange=()=>{show[k]=c.checked;paint()};b.append(c,label);$('toggles').append(b)
}
$('pick').onchange=e=>choose(e.target.value)
$('save').onclick=save;$('export').onclick=exportJson;$('fit').onclick=fit;$('new').onclick=create
$('save').hidden=!served

// Test hook: window.editor
window.editor={get map(){return map},get grid(){return grid},get offGround(){return offGround.map(o=>o.id)},get error(){return gridError},
 choose,fit,save,set layer(L){layer=L;sel=null;drawing=null;layersBar();panel()},get layer(){return layer},get drawing(){return drawing?.pts},get dirty(){return dirty},view:()=>({zoom,ox,oy})}
await pickList()
await choose(params.get('map')?(params.get('map').endsWith('.json')?'file:':'zone:')+params.get('map'):'zone:1')
document.title='地图编辑器'
