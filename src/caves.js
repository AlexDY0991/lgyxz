/** 星矿深井: the caves under the isles, their floors and their dark. No imports:
 * world.js and the screen both read this; the rules are in depths.js.
 * DEPTHS_OPEN lets everybody in; until then only a look around (?isles,
 * offline) finds the way down. */
export const DEPTHS_OPEN=false
export const MINE=71

const P=(id,x,y,...enemies)=>({id,x,y,enemies})
const lamp=(n,x,y,hx,hy,more)=>({id:'lamp'+n,name:'矿灯',kind:'mechanism',x,y,head:[hx-x,hy-y],prop:null,...more})
const post=(n,x,y)=>({id:'lamp'+n,name:'矿灯',kind:'mechanism',x,y,head:[0,-30],prop:'post'})
export const caves={[MINE]:{
 name:'星矿深井 · 一层',mood:'sea',w:1800,h:1200,art:71,under:40,depth:2,minLevel:23,
 subtitle:'灯灭了很多年。点亮它，矿里的东西也看得见你。',
 spawn:[300,935],band:[24,25],
 dark:[.13,.14,.21],
 floors:[
  // 入口平台、往下的木阶、去大矿室的斜桥
  [212,918,262,890,372,886,455,944,484,928,482,985,322,1048,282,1030,215,985],
  [318,1036,478,970,535,1045,640,1100,720,1165,540,1178,440,1130,385,1085],
  [375,887,612,710,694,757,457,943],
  // 大矿室和晶洞凹室
  [388,530,448,522,520,490,600,524,700,500,745,522,815,520,925,582,935,632,985,656,1040,682,985,712,945,738,890,770,800,750,735,750,690,757,608,712,550,690,526,665,540,630,500,606,440,575],
  [812,518,850,498,935,498,946,540,926,584],
  // 左上矿室
  [392,454,458,424,522,490,446,530],
  [222,405,300,330,360,296,440,284,482,300,542,345,572,354,500,388,462,426,392,456,350,442,310,447,260,426],
  [300,332,312,286,395,256,432,284],
  // 斜桥、右下平台、木阶、井口平台
  [880,756,944,722,1150,853,1106,911],
  [1050,938,1075,920,1106,911,1150,855,1207,832,1285,856,1312,882,1370,922,1412,962,1396,1002,1340,1040,1270,1042,1196,1012,1115,965],
  [1207,832,1217,812,1346,702,1408,728,1280,853],
  [1262,592,1300,546,1380,514,1480,507,1545,540,1602,570,1622,610,1590,660,1588,700,1500,712,1425,708,1408,728,1346,702,1300,672,1262,630],
  // 上方长廊尽头
  [1330,228,1400,208,1500,216,1560,262,1598,288,1530,306,1452,300,1430,258,1355,246]],
 ways:[[15,470,308,505,298,560,275,650,236,765,186,820,182,865,176,950,184,1040,190,1095,181,1200,201,1290,228,1370,232]],
 holes:[[638,615,36,20],[1318,992,42,25],[1442,600,78,44],[1410,560,16,34]],
 covers:[
  [606,612,664,636, 606,588,638,580,664,600,662,636,632,628,608,612],
  [1282,1000,1354,1012, 1282,966,1316,956,1356,976,1352,1008,1318,1020,1288,1000]],
 fire:[[196,922,60,.5],[168,816,34,.42]],
 // 紫晶自己会亮一点
 gems:[[232,300,52,.34],[498,208,40,.3],[970,515,40,.32],[1003,622,40,.3],[803,130,40,.3],[1040,150,36,.24],[1398,182,40,.28],[1290,455,46,.3],[1650,572,44,.3],[1590,225,60,.32],[1650,705,44,.3],[806,812,44,.28],[508,650,26,.22]],
 points:[
  {id:'up',name:'回坠星群岛',x:246,y:916,kind:'gate',value:40},
  lamp(1,467,419,449,378),lamp(2,618,524,611,458),lamp(3,548,684,543,634),lamp(4,694,752,700,708),
  lamp(5,958,728,963,680),lamp(6,1330,690,1328,640),lamp(7,1068,926,1049,882),
  post(8,1040,184),post(9,1520,250),post(0,1570,652),
  {id:'chest',name:'旅人的遗箱',x:590,y:1140,kind:'chest'},
  {id:'winch',name:'井口的绞盘',x:1360,y:655,kind:'story',value:'绳子还绷得很直，下面吊着东西。\n\n绞盘上钉着一块木牌：“二层往下，点灯不许过三盏。”'}],
 packs:[
  P('ramp',545,838,'miner','spark'),P('hall',720,630,'miner','miner','lantern'),P('rails',560,560,'miner','spark','miner'),
  P('alcove',880,530,'shard','spark','shard'),P('ledge',880,690,'miner','shard'),P('steps',500,1060,'shard','spark'),
  P('west',330,370,'crystal','spark'),P('westup',430,320,'miner','lantern'),P('span',700,214,'spark','spark'),
  P('gallery',980,184,'miner','lantern','miner'),P('far',1220,206,'shard','shard'),P('end',1470,256,'dial','miner'),
  P('cart',1190,900,'miner','miner','spark'),P('dump',1230,990,'shard','lantern','shard'),P('stairs',1318,780,'miner','spark'),
  P('well',1510,560,'crystal','lantern'),P('wellS',1480,680,'miner','miner','shard')],
 packLevels:null
}}
/** Where it hangs together with the open air. */
export const mouths={40:{id:'down',name:'星矿深井',x:3130,y:2006,kind:'gate',value:MINE,portal:true,depths:true}}

/** Client: the night of a cave on this frame. The lantern goes with the hero. */
export function gloom(f,z,now=0){
 if(!z?.dark)return
 f.tone=z.dark
 const [x,y]=[f.me.x,f.me.y],flick=1+.025*Math.sin(now*9)+.02*Math.sin(now*14.7),list=[[x,y-6,62*flick,.56,[1,.72,.42]]]
 for(const b of f.points||[])if(b.lit&&b.id.startsWith?.('lamp'))list.push([b.x,b.y-8,128*flick,.8,[1,.7,.36]])
 for(const q of z.fire||[])list.push(q)
 for(const [a,b,r,k] of z.gems||[])list.push([a,b,r,k,[.62,.34,1]])
 f.lights=list
}
