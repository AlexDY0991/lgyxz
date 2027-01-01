/** Build the phone boards and frame sequence. First capture each hero into
 * <takes>/<id> with HERO=<id> REEL=1 node qa/peiran-reel.mjs <takes>/<id>.
 * node qa/support-boards.mjs <takes> <out>   (Noto CJK SC fonts)
 */
import sharp from 'sharp'
import fs from 'node:fs'
const [root,folder]=process.argv.slice(2)
if(!root||!folder)throw Error('Expected a takes directory and an output directory')
const out=folder+'/',bg='#101a21'
fs.mkdirSync(out+'frames',{recursive:true})
sharp.concurrency(1)
const file=i=>String(i).padStart(3,'0')+'.jpg'
const specs={
 11:['顾山茶','花城','带刺','#ffaebe','#ff8270','shancha',[
 ['花盾猛击','花瓣随盾冲向前方','冲锋后牵引附近小怪',5],
 ['守护之誓','花瓣合拢，护住自己与队友','荆棘外翻，给自己套盾并嘲讽',12],
 ['山茶旋舞','一圈落花扫过近身敌人','两圈棘刺，相隔 0.4 秒',7],
 ['不落花城','脚下开花，留下守护区域','棘环随身，每秒弹出一轮尖刺',10]]],
 13:['龙小月','蛾群','引灯','#85f8ed','#ffce72','xiaoyue',[
 ['蝶印','六只月蛾分路扑向敌人','灯火飞回两名生命较低的角色',11],
 ['惑心铃','月蛾环绕，迷惑敌人','提灯悬空，同样迷惑敌人',7],
 ['蝶护','群蛾围住自己和队友','两盏灯照亮护盾目标',10],
 ['月下蝶潮','飞蛾向落点盘旋收拢','落点伤敌，暖光连接附近队友',8]]],
 7:['柳行歌','合奏','独奏','#8ffbea','#e4beff','xingge',[
 ['跳音','音符弹向敌人','单目标时五次都命中它',6],
 ['旅歌','谱线连向队友，附近队友加速','金琴悬起，强化自身普攻',11],
 ['休止符','弧形音浪打断敌人','短促音爆打断敌人',7],
 ['巡游终章','谱带向外散开，附近队友获增益','两次音爆，相隔 0.6 秒',9]]],
 10:['苏音','愈歌','浪歌','#89f9dd','#8acfff','suyin',[
 ['人鱼之歌','珍珠沿途治疗','卷浪向前，侧重伤害',7],
 ['浪涌泡泡','护住选中的队友','护住自己，1.1 秒后炸开',12],
 ['珊瑚回响','泉眼升起珍珠，侧重治疗','双浪翻涌，侧重伤害',12],
 ['深海安可','珍珠升起，附近队友也能减冷却','跃鲸破浪，缩短自己的冷却',10]]]
}
const label=(x,y,z,c,t,font='Sans',weight=600)=>'<text x="'+x+'" y="'+y+'" font-family="Noto '+font+' CJK SC" font-weight="'+weight+'" fill="'+c+'" font-size="'+z+'">'+t+'</text>'
const svg=(w,h,t)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+t+'</svg>')
function bar(id,i,s){
 const info=specs[id],entry=info[6][i],c=info[3+s]
 return svg(852,54,'<rect width="852" height="54" fill="'+bg+'"/><rect x="0" width="5" height="54" fill="'+c+'"/>'+label(22,36,25,c,info[1+s],'Serif')+label(110,36,24,'#fcf3df',entry[0],'Serif')+label(270,35,19,'#d0d9df',entry[1+s],'Sans',500)+label(726,35,21,'#c1c9ca',info[0]+'   '+'QWER'[i]))
}
function layers(id,i,n,y=0){
 let a=[]
 for(let s of [0,1]){
  a.push({input:bar(id,i,s),left:0,top:y})
  a.push({input:root+'/'+id+'/'+s+'/'+i+'/'+file(n),left:0,top:y+54})
  y+=446
 }
 return a
}
const save=(list,path)=>sharp({create:{width:852,height:list.length*223,channels:3,background:bg}}).composite(list).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(path)
async function work(){
 for(let id of [11,13,7,10]){
  const info=specs[id],shots=info[6].flatMap((entry,i)=>layers(id,i,entry[3],892*i))
  await save(shots,out+info[5]+'.jpg')
 }
 let j=0
 for(let [id,i,n] of [[11,1,30],[13,0,30],[7,3,30],[10,3,31]]){
  for(let k=0;k<n;k++)await save(layers(id,i,k),out+'frames/'+file(j++))
 }
 const best=[[11,1,12],[13,0,11],[7,3,9],[10,3,10]]
 await save(best.flatMap(([id,i,n],idx)=>layers(id,i,n,892*idx)),out+'four.jpg')
 const rows=[]
 for(let [j,args] of best.entries()){
  const pics=layers(...args)
  for(let way of [0,1])rows.push({input:pics[way*2+1].input,left:way*860,top:j*400})
 }
 await sharp({create:{width:1712,height:1592,channels:3,background:bg}}).composite(rows).png().toBuffer().then(b=>sharp(b).grayscale().jpeg({quality:94}).toFile(out+'contrast.jpg'))
}
await work()
