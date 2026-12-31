/** The seven caves under the large fields, seventeen floors: what they are
 * called, who lives there and what stands where. The shapes were traced on the
 * paintings (tools/mapedit/caves/trace.py) and live in maps/caves.json, in map
 * units; places here are given on the 1500 × 1000 picture and scaled.
 * How each cave behaves is in depths.js. lands.js puts them on the map. */
import shapes from './maps/caves.json' with { type: 'json' }
export const MINE=71
const K=1.8,k=v=>Math.round(v*K)
const lore=(id,name,x,y,value)=>({id,name,x:k(x),y:k(y),kind:'story',value})
/** Something to use that the painting already shows; head: where its name goes. */
const thing=(id,name,x,y,hx=x,hy=y-20)=>({id,name,x:k(x),y:k(y),kind:'mechanism',head:[k(hx-x),k(hy-y)],prop:null})
const lamp=(n,x,y,hx,hy)=>({...thing('lamp'+n,'矿灯',x,y,hx,hy)})
const post=(n,x,y)=>({id:'lamp'+n,name:'矿灯',kind:'mechanism',x:k(x),y:k(y),head:[0,-30],prop:'post'})
const box=(x,y)=>({id:'chest',name:'旅人的遗箱',kind:'chest',x:k(x),y:k(y)})

/** Packs fill the rooms: the larger the floor, the more of them. `keep` are
 * rooms left empty (the way in), menu is dealt round. */
const spots=[[],[[0,.15]],[[-.5,-.12],[.5,.18]],[[-.55,-.2],[.55,-.12],[0,.55]],[[-.58,-.1],[.58,-.05],[-.18,.6],[.2,-.58]],[[-.62,-.05],[.62,-.02],[-.3,.6],[.34,.58],[0,-.62]]]
function packsOf(id,keep,menu,king,extra){
 const out=[];let n=0
 // Not over a well or a statue's foot: below it, then.
 const clear=(x,y)=>{while(shapes[id].holes.some(([a,b,rx,ry])=>((x-a)/(rx+16))**2+((y-b)/(ry+12))**2<1))y+=9;return {x:Math.round(x),y:Math.round(y)}}
 shapes[id].rooms.forEach(([x,y,rx,ry],i)=>{
  if(keep.includes(i))return
  const size=rx*ry,m=size<2e4?1:size<3.4e4?2:size<6e4?3:size<9.5e4?4:5
  spots[m].forEach(([a,b],j)=>{
   if(king&&i===king.room&&j===m-1)return
   out.push({id:'r'+i+'_'+j,...clear(x+a*rx,y+b*ry),enemies:menu[n++%menu.length]})
  })
 })
 for(const [x,y] of extra||[])out.push({id:'x'+n,x:k(x),y:k(y),enemies:menu[n++%menu.length]})
 if(king)out.push({id:'king'+id,x:k(king.x),y:k(king.y),enemies:king.enemies,held:king.held,chief:{name:king.name,hp:king.hp,skill:king.skill,rest:king.rest}})
 return out
}
export const caves={}
/** under: the large field; from/to: the way up and the way down. */
function cave(id,{title,under,band,floor,up,upName,down,downName,keep=[0],menu,king,extra,points=[],...rest}){
 const first=!floor||floor===1
 caves[id]={...shapes[id],name:title,under,band,depth:(floor||1)+1,minLevel:band[0]-1,
  above:first?under:id-1,below:down?id+1:0,spawn:[k(up[0]),k(up[1])],
  points:[{id:'up',name:upName,x:k(up[2]??up[0]),y:k(up[3]??up[1]),kind:'gate',value:first?under:id-1,portal:true},
   ...down?[{id:'down',name:downName,x:k(down[0]),y:k(down[1]),kind:'gate',value:id+1,portal:true}]:[],...points],
  packs:packsOf(id,keep,menu,king,extra),packLevels:null,...rest}
}

/* 星矿深井, 24-28: dark; the lamps show far and call something. */
const pit=[['miner','spark'],['miner','miner','lantern'],['shard','spark','shard'],['miner','shard','miner'],['crystal','spark'],['shard','lantern','shard'],['miner','lantern','miner'],['dial','miner']]
cave(71,{title:'星矿深井 · 一层',under:40,mood:'sea',band:[24,25],floor:1,dark:[.13,.14,.21],
 subtitle:'灯灭了很多年。点亮它，矿里的东西也看得见你。',
 up:[210,738,110,728],upName:'回坠星群岛',down:[1190,455],downName:'坐绞盘下二层',menu:pit,
 extra:[[560,280],[350,220],[480,90],[830,108],[1090,130],[1395,560],[960,820],[1130,880],[1080,665],[1290,650],[1000,765]],
 gems:[[58,390,40,.34],[95,250,36,.3],[360,100,30,.26],[668,192,30,.3],[1062,70,46,.34],[962,245,36,.32],[1385,190,34,.3],[1468,330,44,.34],[1435,550,34,.3],[1462,640,44,.34],[860,850,36,.3],[1130,880,34,.3]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 fire:[[60,695,40,.5],[164,650,30,.42]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[lamp(1,476,660,455,630),lamp(2,498,520,480,500),lamp(3,400,366,383,345),lamp(4,490,322,467,300),lamp(5,935,440,955,385),lamp(6,866,503,880,485),
  lamp(7,735,664,718,665),lamp(8,1318,462,1340,455),post(9,700,96),post(0,1180,150),post(10,950,840),post(11,1260,640),
  box(300,178),lore('winch','井口的绞盘',1110,452,'绳子还绷得很直，下面吊着东西。\n\n绞盘上钉着一块木牌：“二层往下，点灯不许过三盏。”')]})
cave(72,{title:'星矿深井 · 二层',under:40,mood:'sea',band:[25,27],floor:2,dark:[.12,.15,.22],
 subtitle:'木桥架在黑水上。走得越深，晶簇越亮，人声越少。',
 up:[300,250,232,240],upName:'回一层',down:[1218,722],downName:'下到三层',menu:pit,
 gems:[[95,470,60,.36],[430,45,40,.32],[985,45,50,.32],[1275,145,44,.36],[1440,465,60,.36],[1335,880,60,.34],[1420,265,30,.3],[620,350,28,.26]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 fire:[[222,185,40,.55]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[post(1,430,300),post(2,600,240),post(3,822,262),post(4,1070,310),post(5,1290,240),post(6,360,480),post(7,570,600),post(8,800,460),post(9,1050,540),post(0,1130,740),post(10,560,810),post(11,190,690),
  box(1290,300),lore('tally','墙上的正字',1100,205,'墙上用粉笔画满了正字，数着下井的日子。\n\n最后一笔没有画完，粉笔还搁在地上。')]})
cave(73,{title:'星矿深井 · 三层',under:40,mood:'sea',band:[27,28],floor:3,dark:[.13,.17,.24],
 subtitle:'矿挖到这里就停了。那块大晶石，没人敢动第一镐。',
 up:[250,780,190,775],upName:'回二层',menu:pit,
 king:{room:3,x:700,y:590,name:'没升井的人',hp:5.4,skill:'echo',rest:900,enemies:['dial','miner','miner']},
 gems:[[845,430,130,.5],[165,215,44,.34],[75,415,34,.3],[1255,90,40,.32],[1450,410,44,.34],[1320,910,70,.36],[100,580,34,.3]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 fire:[[160,750,40,.55],[1235,180,34,.45]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[post(1,360,700),post(2,180,440),post(3,340,420),post(4,650,180),post(5,850,185),post(6,1120,275),post(7,1240,540),post(8,1080,820),post(9,600,860),post(0,560,560),post(10,960,590),post(11,1240,720),
  box(740,150),lore('meal','没动过的饭盒',1190,215,'饭盒还是满的，摆了两双筷子。\n\n盒盖里刻着：“等你上来一起吃。”')]})

/* 沉船底舱, 21-24: the tide. Low water shows a way across and what sank. */
const hold=[['shell','drowned'],['skiff','shell','skiff'],['drowned','echoes','drowned'],['shell','shell','lantern'],['drowned','skiff'],['echoes','drowned','echoes']]
const ford=(n,x,y,u,v)=>[{...thing('ford'+n+'a','露出来的船板',x,y),to:[k(u),k(v)]},{...thing('ford'+n+'b','露出来的船板',u,v),to:[k(x),k(y)]}]
cave(74,{title:'沉船底舱 · 一层',under:40,mood:'sea',band:[21,22],floor:1,dark:[.6,.6,.66],
 subtitle:'潮水一天来回好多趟。水退下去的时候，有些东西会露出来。',
 up:[340,300,310,285],upName:'回旧渡口',down:[960,742],downName:'往更底下的舱',menu:hold,
 fire:[[305,240,34,.4],[1005,240,16,.3],[1185,300,16,.3],[295,430,16,.3]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[...ford(1,760,568,870,668),...ford(2,466,313,645,428),
  thing('sunk1','露出来的木箱',1160,535),thing('sunk2','露出来的木箱',470,780),thing('sunk3','露出来的木箱',1020,235),
  box(1050,300),lore('board','账房的水牌',560,235,'“潮高三尺，货在上层；潮退三尺，货在下层。人呢？”\n\n最后两个字，换了一种笔迹。')]})
cave(75,{title:'沉船底舱 · 二层',under:40,mood:'sea',band:[23,24],floor:2,dark:[.56,.57,.64],
 subtitle:'最底下的一层舱。水声很近，像贴着耳朵。',
 up:[260,625,200,620],upName:'回一层',menu:hold,
 king:{room:2,x:770,y:330,name:'压舱的人',hp:5.2,skill:'ballast',rest:900,enemies:['anchor','drowned','drowned']},
 fire:[[175,580,40,.5],[572,195,16,.3],[886,160,16,.3],[1040,170,16,.3],[462,190,16,.3],[1022,490,16,.3]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[...ford(1,430,355,600,625),...ford(2,900,350,1080,565),
  thing('sunk1','露出来的木箱',240,300),thing('sunk2','露出来的木箱',1270,300),thing('sunk3','露出来的木箱',800,680),
  box(1280,620),lore('boots','船长的靴子',1100,240,'一双靴子整整齐齐摆在舱门口，鞋尖朝外。\n\n船沉的时候，他没打算跑，只是不想把地板踩脏。')]})

/* 鲸骨墓, 27-30: now and then it sings, and everything stands still. */
const bones=[['drowned','echoes'],['skiff','lantern','skiff'],['echoes','echoes','drowned'],['shell','drowned','shell'],['verger','drowned'],['skiff','echoes','lantern'],['drowned','drowned','skiff']]
cave(76,{title:'鲸骨墓 · 一层',under:40,mood:'sea',band:[27,28],floor:1,dark:[.62,.68,.78],
 subtitle:'骨头里能听见海。每隔一阵，它还会唱一次。',
 up:[290,490,232,478],upName:'回鲸骨湾',down:[1230,412],downName:'走进鲸的头骨',menu:bones,
 fire:[[190,450,36,.5]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[box(940,820),lore('ribbell','拴着铃的肋骨',470,255,'有人在每根骨头上都拴了一只铃。\n\n守墓人说，鲸睡着的时候会翻身，听见铃响，就唱歌哄它。')]})
cave(77,{title:'鲸骨墓 · 二层',under:40,mood:'sea',band:[29,30],floor:2,dark:[.58,.65,.76],
 subtitle:'鲸头下面挂着一口裂钟。歌声就是从这里传出去的。',
 up:[270,255,215,225],upName:'回一层',menu:bones,
 king:{room:3,x:745,y:520,name:'听歌的守墓人',hp:5.6,skill:'toll',rest:900,enemies:['verger','echoes','echoes']},
 fire:[[175,150,34,.45],[1150,145,16,.35],[1210,155,16,.35]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[box(1300,280),lore('cracked','裂开的大钟',735,465,'钟裂了一道口子，里面塞满了叠好的纸船。\n\n每只船上写着一个名字，字都是孩子写的。')]})

/* 冰下暗河, 31-34: the ice will not hold a long fight in one place. */
const ice=[['icecrab','frostwolf'],['snowmoth','frostwolf','frostwolf'],['hanger','frozen','snowmoth'],['icecrab','icecrab','snowmoss'],['icelk','frostwolf'],['frozen','hanger','frozen'],['frostwolf','icecrab','frostwolf']]
cave(78,{title:'冰下暗河 · 一层',under:52,mood:'ice',band:[31,32],floor:1,dark:[.62,.7,.84],
 subtitle:'河在冰底下走，人在冰上头走。哪一个地方都别站太久。',
 up:[1300,290,1330,245],upName:'回蓝冰峡',down:[345,890],downName:'钻进冰窟窿',menu:ice,
 fire:[[1348,160,36,.5],[230,140,16,.35],[448,100,16,.35]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[box(930,140),lore('boat','冻在冰里的船',165,600,'船冻在冰里，桨还搭在船沿上。\n\n船底有人用指甲刻了一行字：“水往上流，我们就回不去了。”')]})
cave(79,{title:'冰下暗河 · 二层',under:52,mood:'ice',band:[33,34],floor:2,dark:[.56,.65,.82],
 subtitle:'冰很厚，也很透。低头看，下面那个影子一直跟着你。',
 up:[1200,625,1272,632],upName:'回一层',menu:ice,keep:[6],
 king:{room:3,x:745,y:350,name:'冰底下的东西',hp:5.8,skill:'saw',rest:900,enemies:['icelk','frostwolf','frostwolf']},
 fire:[[1275,560,30,.5]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[box(300,215),lore('steps','停住的脚印',760,680,'脚印走到冰面正中间，停住了，没有往回走的。\n\n旁边搁着一把凿子，和一盏没点过的灯。')]})

/* 修院地窖, 33-36: a great blow wakes the statues along the walls. */
const cells=[['mourner','hanger'],['patron','patron','snowmoth'],['mourner','frozen','mourner'],['hanger','patron'],['burier','mourner'],['frozen','patron','hanger'],['mourner','snowmoth','patron']]
const statue=(n,x,y,hx,hy)=>thing('statue'+n,'墙边的石像',x,y,hx,hy)
cave(80,{title:'修院地窖 · 一层',under:52,mood:'ice',band:[33,34],floor:1,dark:[.92,.93,.97],lantern:.1,
 subtitle:'修院的人走得急，灯都没吹。',
 up:[785,112,790,88],upName:'回旧修院',down:[1292,848],downName:'下到书库',menu:cells,
 fire:[[491,449],[568,358],[876,600],[953,509],[764,415],[972,659],[694,264],[1019,387],[1190,527],[223,273],[310,359],[245,164],[1341,482],[1328,694],[1425,519],[347,723],[491,779],[217,672],[741,56],[828,90],[561,103],[1215,355],[486,582],[703,667],[903,741],[548,644],[594,872],[822,823],[1167,804],[1002,809],[1286,807],[1089,834],[152,503],[254,473]].map(([x,y])=>[k(x),k(y),k(16),.3]),
 points:[statue(1,858,104,862,30),statue(2,915,122,925,58),statue(3,176,678,157,610),statue(4,222,640,198,570),statue(5,1300,520,1280,462),statue(6,1262,570,1243,500),
  box(925,878),lore('roll','点灯的名册',700,288,'每晚谁点灯，谁添油，写得清清楚楚。\n\n最后一页只有一句：“今晚都别去后殿，石像换了位置。”')]})
cave(81,{title:'修院地窖 · 二层',under:52,mood:'ice',band:[34,35],floor:2,dark:[.55,.58,.72],
 subtitle:'书架还满着，读书的人都成了石头。',
 up:[1220,245,1272,215],upName:'回一层',down:[350,885],downName:'下到后殿',keep:[2],menu:cells,
 fire:[[1285,150,36,.5],[1150,155,16,.35],[90,480,16,.35],[1230,560,16,.35]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[statue(1,335,175,338,80),statue(2,645,210,637,110),statue(3,880,210,893,110),statue(4,1140,185,1150,100),statue(5,690,492,735,400),statue(6,745,510,800,415),
  box(1370,850),lore('book','合不上的书',560,560,'书页里夹着一根灰白的手指，是石头的。\n\n它还指着那一行：“静坐的人，不可惊动。”')]})
cave(82,{title:'修院地窖 · 三层',under:52,mood:'ice',band:[35,36],floor:3,dark:[.5,.54,.7],
 subtitle:'石像坐在最里面。它没有头，却好像一直在看你。',
 up:[235,830,170,810],upName:'回二层',menu:cells,keep:[4],
 king:{room:3,x:750,y:560,name:'没有头的石像',hp:6,skill:'past',rest:900,enemies:['burier','mourner','mourner']},
 fire:[[90,770,36,.5],[158,300,18,.4],[1355,300,18,.4],[620,400,16,.35],[1010,400,16,.35]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[statue(1,125,325,93,235),statue(2,235,305,233,160),statue(3,1290,305,1318,180),statue(4,1390,330,1413,230),
  box(760,155),lore('neck','平平的脖颈',850,520,'石像没有头，脖颈断得很平。\n\n底座上刻着：“它睁过一次眼，大家就把它的头请走了。”')]})

/* 埋城地下, 36-38: each day another door stands open. */
const town=[['sander','buyer'],['fennec','goldbug','fennec'],['hawker','hawker','buyer'],['sander','sandmoss','sander'],['hourguard','sander'],['buyer','goldbug','hawker'],['fennec','sander','fennec']]
const door=(n,x,y,hx,hy)=>thing('door'+n,'关着的门',x,y,hx,hy)
cave(83,{title:'埋城地下 · 一层',under:53,mood:'fire',band:[36,36],floor:1,dark:[.7,.63,.6],
 subtitle:'沙子底下还是一座城。每天，有一扇门会自己开。',
 up:[230,265,160,255],upName:'回埋城',down:[1165,875],downName:'往下一条街',menu:town,
 fire:[[125,205,34,.5]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[door(1,560,185,545,120),door(2,1055,190,1055,110),door(3,1345,400,1325,370),door(4,155,700,165,670),door(5,560,890,540,870),
  box(970,235),lore('seal','门上的封条',700,205,'封条写着今天的日子，墨还没干。\n\n每天都有人来换一张，可这城埋了三百年了。')]})
cave(84,{title:'埋城地下 · 二层',under:53,mood:'fire',band:[37,37],floor:2,dark:[.66,.59,.57],
 subtitle:'澡堂、戏台、铺子，都还在等客人。',
 up:[1255,830,1320,820],upName:'回一层',down:[205,665],downName:'去城主的院子',menu:town,keep:[6],
 fire:[[1345,790,36,.5]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[door(1,305,190,300,110),door(2,430,215,440,170),door(3,800,210,800,130),door(4,1310,330,1310,290),door(5,560,620,520,640),
  box(1180,360),lore('clogs','湿着的木屐',560,845,'池子早就干了，池边那双木屐却还是湿的。\n\n鞋底写着号码：七。澡堂只有六个柜子。')]})
cave(85,{title:'埋城地下 · 三层',under:53,mood:'fire',band:[37,38],floor:3,dark:[.62,.55,.55],
 subtitle:'城主的院子。大门朝外，锁却在里面。',
 up:[340,235,300,218],upName:'回二层',menu:town,
 king:{room:3,x:750,y:370,name:'还在收税的城主',hp:6,skill:'sand',rest:900,enemies:['hourguard','sander','sander']},
 fire:[[290,165,34,.5]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[door(1,700,125,740,65),door(2,1220,205,1220,140),door(3,1230,500,1220,470),door(4,265,560,260,570),door(5,850,620,835,640),
  box(1050,560),lore('tax','收税的木箱',690,615,'箱子上了三把锁，里面全是沙。\n\n账上写着：“城主说，沙也算钱，一粒都不许少。”')]})

/* 沙漏地宫, 38-40: the way to the bottom opens every three hours. */
const glass=[['hourguard','goldbug'],['sandray','goldbug','sandray'],['brasscrab','sander','brasscrab'],['sander','sander','goldbug'],['dunelk','fennec'],['hourguard','sander'],['sandray','brasscrab','goldbug']]
cave(86,{title:'沙漏地宫 · 一层',under:53,mood:'fire',band:[38,39],floor:1,dark:[.62,.57,.58],
 subtitle:'上面的沙漏到底，往下的门才开一会儿。',
 up:[225,775,165,765],upName:'回沙漏坟场',down:[1262,540],downName:'下到沙漏底下',menu:glass,
 fire:[[118,695,36,.5],[565,125,34,.45],[1105,130,34,.45],[130,300,36,.45],[1440,400,34,.45]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[box(1100,830),lore('rail','栏杆上的字',1130,470,'“上面的沙漏完了，下面的门才开。进去的人说，他只待了一盏茶。外头的人说，他去了三年。”')]})
cave(87,{title:'沙漏地宫 · 二层',under:53,mood:'fire',band:[39,40],floor:2,hours:true,dark:[.6,.56,.6],
 subtitle:'这里的沙往上流，也往下流。站久了，就不知道来了多久。',
 up:[680,850,740,865],upName:'回一层',menu:glass,keep:[6],
 king:{room:1,x:755,y:480,name:'倒沙的人',hp:9,skill:'sand',held:true,enemies:['hourguard','sander','sander','sandray']},
 fire:[[751,120,50,.5],[180,190,40,.45],[1240,190,40,.45],[740,800,30,.45],[1125,320,20,.4]].map(([x,y,r,a])=>[k(x),k(y),k(r),a]),
 points:[box(1160,690),lore('leak','漏沙的裂缝',640,270,'玻璃裂了一道缝，沙从缝里往外漏，漏掉的比剩下的还多。\n\n有人拿手帕堵过。手帕也快成沙了。')]})

/** Where they hang together with the open air. */
const mouth=(id,name,x,y)=>({id:'mouth'+id,name,x,y,kind:'gate',value:id,portal:true,depths:true})
export const mouths={
 40:[mouth(74,'沉船底舱',800,1330),mouth(71,'星矿深井',3130,2006),mouth(76,'鲸骨墓',1900,1935)],
 52:[mouth(78,'冰下暗河',2480,1735),mouth(80,'修院地窖',3010,1255)],
 53:[mouth(83,'埋城地下',700,1290),mouth(86,'沙漏地宫',3130,1330)]}
