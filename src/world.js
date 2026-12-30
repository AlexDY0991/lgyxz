import { Grid } from './nav.js'
import { areas, dungeons, LEVEL_CAP, LATER, DEPTHS_OPEN } from './core.js'
import field from './maps/field.json' with { type: 'json' }
import isles from './maps/isles.json' with { type: 'json' }
import {SKY_OPEN} from './sky.js'
import snow from './maps/snow.json' with { type: 'json' }
import sands from './maps/sands.json' with { type: 'json' }
export const routes={P0:[8],P1:[1],P2:[5,18,19],P3:[40],S1:[20,9,21,4],S2:[22,10,23,6],S3:[41,42,43],M1:[24,11,13,25,3],M2:[26,12,14,27,7],M3:[44,45,46,47],M4:[48,49,50,51],
 P4:[52],P5:[53],S4:[54,55,56],M5:[57,58,59,60],S5:[61,62,63],M6:[64,65,66,67]}
export const levels={P0:1,P1:1,P2:11,P3:21,S1:8,S2:15,S3:26,M1:20,M2:20,M3:30,M4:30,P4:31,S4:33,M5:35,P5:36,S5:37,M6:40}
/** Level band of each hunting ground. Packs nearer the entrance are lower. */
export const bands={1:[1,20],5:[11,20],18:[12,17],19:[16,20],40:[21,30],52:[31,35],53:[36,40]}
/** Regions built for levels that are not open yet. Nobody can travel there
 * unless the game was started for a look around (Game preview, ?isles). */
export const closed=new Set(Object.keys(levels).filter(k=>levels[k]>LEVEL_CAP||LATER.includes(k)))
/** Dungeons to list, as their places in `dungeons`: solo ones first. Those of
 * a level that is not open yet stay out, unless scouting (?isles). */
export const openDungeons=scout=>dungeons.map((d,i)=>i).filter(i=>scout||!closed.has(dungeons[i].id))
 .sort((a,b)=>(dungeons[a].id[0]==='M')-(dungeons[b].id[0]==='M')||a-b)
/** Not to be entered yet, unless scouting: a closed region, or a cave. */
export const barred=z=>closed.has(z.region)||!!z.under&&!DEPTHS_OPEN
/** From which level somebody may enter a zone. */
export const needOf=z=>z.minLevel??(z.depth>1?bands[z.id][0]:levels[z.region])
export function packLevels(z){
 if(z.packLevels)return z.packLevels
 const b=bands[z.id],out={}
 if(b){
  const d=g=>Math.hypot(g.x-z.spawn[0],g.y-z.spawn[1])
  const order=[...z.packs].sort((u,v)=>d(u)-d(v))
  order.forEach((g,i)=>out[g.id]=Math.round(b[0]+(b[1]-b[0])*i/Math.max(1,order.length-1)))
 }
 return z.packLevels=out
}
export const regions=Object.fromEntries([...areas,...dungeons].map(z=>[z.id,z]))
export const zones={}
const add=(id,name,mood,spawn,data)=>{
 const region=Object.keys(routes).find(k=>routes[k].includes(id))
 const index=routes[region].indexOf(id)
 zones[id]={id,name,mood,spawn,region,index,place:regions[region].name,dungeon:region[0]!=='P',party:region[0]==='M',next:routes[region][index+1],...data}
 zones[id].big=(data.w||900)>900||(data.h||600)>600
}
const cache={}
export const nav=id=>cache[id]??=new Grid(zones[id])
const pt=(id,name,x,y,kind='task',value)=>({id,name,x,y,kind,value})
/** Works by standing there: no button to press. */
const still=b=>({...b,idle:true})
const gate=(id,name,x,y,to)=>pt(id,name,x,y,'gate',to)
const site=(id,name,x,y,service)=>pt(id,name,x,y,'service',service)
const lore=(id,name,x,y,text)=>pt(id,name,x,y,'story',text)
const box=(x,y)=>pt('chest','旅人的遗箱',x,y,'chest')
const pack=(id,x,y,...enemies)=>({id,x,y,enemies})
const boss=(x,y)=>pt('boss','唤醒首领',x,y,'boss')
const go=(x,y,name)=>pt('exit',name,x,y,'exit')
const role=(id,name,x,y)=>pt(id,name,x,y,'mechanism')

// The Crown port. Two quays, a fountain with a solid base and navigable lanes.
add(8,'云冠港','sun',[334,392],{
 subtitle:'钟停在午夜，晨光却一直没散。',
 floors:[[71,134,134,117,245,256,304,292,393,280,442,236,614,167,648,176,502,272,464,293,527,358,578,375,543,410,493,393,438,425,605,562,508,578,415,524,326,430,221,451,178,428,153,383,199,340,241,316,182,266,141,205]],
 ways:[[13,541,388,603,368,630,348,685,306],[9,625,351,666,350,722,373],[8,550,393,585,424,641,466],[28,121,128,104,100],[25,393,316,484,362],[31,336,306,358,403]],
 // The arch opening stays transparent. Only the right pier, lintel,
 // rails, and the solid part of the fountain stand in front of a walker.
 covers:[
 [47,147,157,147, 42,146,24,50,122,20,142,68,158,141,137,144,113,77,103,53,90,45,76,45,64,50,54,68,54,96,71,145],
 [397,404,471,365, 397,398,461,364,434,349,439,342,475,360,468,390,406,418],
 [175,470,299,430, 174,467,299,426,300,444,176,484],
 [262,334,338,334,295,284,299,285,301,290,305,296,306,305,304,312,312,313,314,318,311,322,322,320,330,326,332,342,325,352,300,356,275,352,268,342,270,326,278,320,289,321,287,317,290,312,292,304,290,296,292,290]],
 holes:[[300,334,49,28],[295,297,9,8],[365,276,9]],
 fire:[[160,339,31,.42],[277,256,13,.29],[241,431],[532,289],[405,446]],
 // Water inside the southern quay, clear of the dinghy, hull and rigging.
 water:[[624,423,668,383,678,390,674,407,696,414,666,447],
  [796,317,897,312,897,408,845,406,834,428,786,430,786,399,823,394,818,378,793,368],
  [783,448,897,450,897,493,811,507,789,493,753,515,687,524,691,509,752,485],
  [22,532,96,482,113,535,65,600,0,600]],
 points:[site('smith','铸匠铺',198,382,'bag'),site('merchant','装备与血药',228,348,'merchant'),site('library','记忆馆',391,291,'skills'),site('reforge','洗炼师',172,408,'bag'),site('vault','仓库',330,300,'vault'),site('pier','飞艇码头',590,372,'party'),site('fair','帆布摊',253,415,'shop'),site('journey','钟楼巡守',547,224,'map'),site('wick','城门灯下',446,452,'talk'),...SKY_OPEN?[site('pilot','试飞场',378,424,'sky')]:[],gate('camp','钟鸣原野 · 1–20 级',469,496,1),gate('w18','雾沼遗庭 · 12 级',430,360,18),gate('w19','断旗要塞 · 16 级',525,540,19),pt('spar','演武场',192,237,'practice'),lore('fountain','坏掉的日晷',357,348,'泉水正从海面升起。鱼商指着飞过塔尖的鳕鱼，对你说，昨晚大钟多响了一声。\n\n壁炉前的龙骁已经向整座港口保证过，天亮前把城拉回来。只剩一个小问题，天根本不会亮。')],
 packs:[pack('training',137,153,'dummy','dummy','dummy')]
})

// The first large field (3600 × 600·4, art 30): the old high road, the
// windmill meadow, the cedar camp and the red mine in one open map. Traced
// in tools/mapedit; the shapes and packs live in src/maps/field.json.
add(1,'钟鸣原野','sun',field.spawn,{
 subtitle:'暮色停了整整三天。风里又传来第十三声钟鸣。',
 ...field
})
// The second large field (art 40), 21-30: islands left when the sea of clouds
// drained away. Shapes and packs come from tools/mapedit/isles.py.
add(40,'坠星群岛','sea',isles.spawn,{
 subtitle:'云海退了潮，露出一串浮岛。滩上的脚印，全是走进去的。',
 ...isles
})
add(5,'坠星海崖','sea',[299,483],{
 subtitle:'云海之下，有东西正背着一座钟楼游来。',
 floors:[[65,564,192,507,293,465,466,371,434,335,370,286,309,258,239,239,168,223,105,184,51,179,16,146,83,115,159,120,246,160,272,146,346,140,389,156,396,191,352,213,387,248,461,216,506,173,545,174,511,226,512,260,610,261,682,207,708,152,660,120,650,80,722,83,788,177,831,208,772,265,674,303,632,312,661,349,736,350,786,374,794,408,748,430,681,417,634,399,635,474,621,525,570,527,560,403,522,396,482,395,199,534,115,578]],
 ways:[[16,226,516,517,372],[27,449,292,554,352,671,375],[24,564,337,612,293,702,255,752,207],[22,474,291,322,255,198,216,134,156],[18,336,231,335,168],[20,471,257,506,206,521,176],[24,586,467,598,555],[20,97,164,170,150,193,169]],
 holes:[[104,134,42,21],[292,231,10],[505,263,10],[740,309,24,19]],
 water:[[0,295,102,375,343,417,0,529],[345,540,501,424,562,599,307,600],[779,446,899,291,899,599,661,600]],
 fire:[[459,223,14,.19],[691,308,20,.22],[348,205,16,.35]],
 points:[gate('road','返回原野',187,533,1),pt('light1','第一盏 · 海门',424,419),pt('light2','第二盏 · 北阶',459,279),pt('light3','第三盏 · 星盘',321,171),gate('archive','倒影书库',522,181,22),pt('rift1','西侧星隙',81,165),pt('rift2','东侧星隙',763,224),pt('whale','大鸣钟 · 召来巨鲸',558,339),role('wave1','鲸歌 · 东',746,389),role('wave2','鲸歌 · 南',602,493),box(708,110),gate('home','云冠港',595,543,8)],
 packs:[pack('flank',424,409,'scribe','moth','mirror'),pack('gate',518,339,'mirror','moth','moth'),pack('ray',435,265,'ray','scribe','moth'),pack('pod',275,229,'mirror','mirror','moth'),pack('wing',179,192,'wing','moth','scribe'),pack('crystal',499,217,'scribe','moth'),pack('bridge',697,273,'moth','mirror','mirror'),pack('sentinel',764,195,'wing','scribe'),pack('manta',711,380,'ray','moth','moth'),pack('pit',593,485,'mirror','scribe','moth')]
})
add(52,'霜钟雪岭','ice',snow.spawn,{subtitle:'雪停在半空里。山那边，一直是同一个傍晚。',...snow})
add(53,'沉日沙海','fire',sands.spawn,{subtitle:'太阳挂在沙丘上，很多年没有落下去。',...sands})
// The way over to the islands, and from there to the snow, shows once they are open.
if(!closed.has('P3'))zones[5].points.push(gate('isles','坠星群岛',736,107,40))
if(!closed.has('P4'))zones[40].points.push(gate('snow','霜钟雪岭',2790,446,52))

/* Two more hunting grounds, reached through portals in the port (or the
 * map). Each opens at the bottom of its level band and has a road back. */
const home=(x,y)=>gate('home','回云冠港',x,y,8)
add(18,'雾沼遗庭','sea',[440,500],{
 subtitle:'沼水下面是一座城的屋顶。萤光一闪，就有东西在动。',minLevel:12,dim:.9,
 floors:[[300,110,420,100,560,110,620,160,680,200,720,260,690,310,620,320,580,350,560,420,520,470,470,530,420,530,390,470,330,430,270,380,210,300,230,240,280,180]],
 ways:[[12,280,160,240,100,260,72],[14,330,410,240,420,150,470,100,500],[14,560,440,640,460,700,530,760,575],[14,690,320,820,330],[12,680,210,740,150,760,110]],
 points:[home(420,528),box(258,80)],
 packs:[pack('steps',400,350,'moth','scribe','mirror'),pack('court',320,290,'mirror','mirror','moth'),pack('font',300,180,'scribe','moth','scribe'),pack('nave',470,180,'mirror','scribe','moth'),pack('east',610,240,'mirror','mirror','scribe'),pack('pool',560,380,'scribe','moth','mirror'),pack('drown',150,470,'siren','moth'),pack('pier',790,330,'librarian','scribe'),pack('wreck',720,540,'siren','mirror')]
})
add(19,'断旗要塞','sun',[420,520],{
 subtitle:'旗还挂着，守军早没了。夜里有人在城头点火。',minLevel:16,
 floors:[[140,200,200,140,260,120,330,80,420,60,500,40,560,70,640,110,720,140,760,200,760,280,720,340,700,400,640,460,560,500,470,560,380,560,300,500,220,460,140,430,80,400,70,340,90,300,130,260]],
 fire:[[120,270,14,.4],[712,352,14,.4]],
 points:[home(420,556),box(700,380)],
 packs:[pack('gate',300,420,'acolyte','soldier','acolyte'),pack('well',200,330,'acolyte','drake','soldier'),pack('yard',560,420,'acolyte','acolyte','drake'),pack('tower',650,300,'drake','drake','acolyte'),pack('west',330,200,'acolyte','soldier','drake'),pack('keep',500,170,'devour','acolyte'),pack('banner',640,180,'drake','acolyte','acolyte'),pack('hall',450,100,'sunwing','drake'),pack('breach',100,350,'acolyte','drake','acolyte')]
})

/* Deeper layers of the hunting grounds, like floors of a tower. Each is the
 * same ground at a darker hour with tougher, different foes: a portal near
 * the far end leads down, a way back waits at the arrival point. Ids are
 * 100 + ground*10 + depth (112 = high road, layer 2). */
const deeper={
 2:{moss:'hound',bee:'moth',hound:'mirror',soldier:'acolyte',iron:'spike',wind:'anchor',moth:'scribe',mirror:'drake',scribe:'acolyte',wing:'sunwing',ray:'librarian'},
 3:{moss:'drake',bee:'scribe',hound:'acolyte',soldier:'mirror',iron:'spike',wind:'devour',moth:'drake',mirror:'acolyte',scribe:'mirror',wing:'sunwing',ray:'siren'}
}
const hours={2:['暮色二层','sea',.86],3:['长夜三层','fire',.76]}
export const layers=[]
export const layerId=(base,depth)=>depth<=1?base:100+base*10+depth
export function addLayers(base,depth=3,step=4){
 const z=zones[base],grid=nav(base)
 const far=[...z.packs].sort((u,v)=>Math.hypot(v.x-z.spawn[0],v.y-z.spawn[1])-Math.hypot(u.x-z.spawn[0],u.y-z.spawn[1]))[0]
 const near=(x,y)=>{const q=grid.nearest(x,y);return [q.x,q.y]}
 const [dx,dy]=near(far.x+(far.x<450?-26:26),far.y+(far.y<300?-18:18))
 const [ux,uy]=near(z.spawn[0]+24,z.spawn[1]-14)
 for(let d=1;d<=depth;d++){
  const id=layerId(base,d),here=d===1?z:null
  const down=d<depth?gate('down','通往'+hours[d+1][0],dx,dy,layerId(base,d+1)):null
  if(here){if(down)here.points.push({...down,portal:true});here.depth=1;continue}
  const [label,mood,dim]=hours[d]
  const sub=deeper[d]
  const points=z.points.filter(b=>b.kind==='service'||b.kind==='chest').map(b=>({...b}))
  points.push({...gate('up','回到'+(d===2?z.name:hours[d-1][0]),ux,uy,layerId(base,d-1)),portal:true})
  if(down)points.push({...down,portal:true})
  zones[id]={...z,id,name:z.name+' · '+label,mood,dim,art:z.art??base,depth:d,base,points,
   subtitle:d===2?'暮色漫过来，熟悉的路上换了一批更凶的东西。':'天彻底黑了。这里的怪物只在长夜里出没。',
   packs:z.packs.map(g=>({...g,enemies:g.enemies.map(k=>sub[k]||k)})),packLevels:null,next:undefined}
  // Each layer is step levels harder, but never more than 4 above the cap.
  const top=LEVEL_CAP+4,up=v=>Math.min(top,v+step*(d-1))
  bands[id]=[up(bands[base][0]),up(bands[base][1])]
  // A hand-placed map keeps its layout of levels, raised by the same step.
  if(z.packLevels)zones[id].packLevels=Object.fromEntries(Object.entries(packLevels(z)).map(([k,v])=>[k,up(v)]))
  layers.push(id)
 }
}
for(const b of [1,5])addLayers(b)
/** Exploration of a big map: named places walked into and hidden caches searched. */
export const exploreIds=z=>[...(z.sites||[]).map(s=>'site:'+s.id),...(z.points||[]).filter(b=>b.kind==='cache').map(b=>b.id)]
export const explored=(z,d)=>{const ids=exploreIds(z);return {got:ids.filter(i=>d.seen?.includes(i)).length,all:ids.length}}

/* Dungeons, caves and the duelling grounds arrive with the 3D view: lands.js. */
export const surveyor={add,pt,still,gate,site,lore,box,pack,boss,go,role}
