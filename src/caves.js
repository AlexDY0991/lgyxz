/** The seven caves under the large fields, seventeen floors: what they are
 * called, who lives there and what stands where. Every floor is planned as a
 * block model first (tools/mapedit/caves/pNN.js) and painted over; footing,
 * places by name and lamps come from that plan into maps/caves.json. Rooms go
 * by the letters of the plan. Places written here are on the 1500 × 1000
 * picture and scaled.
 * How each cave behaves is in depths.js. lands.js puts them on the map. */
import shapes from './maps/caves.json' with { type: 'json' }
export const MINE=71
const K=1.8,k=v=>Math.round(v*K)
const at=(id,name)=>{const m=shapes[id].marks?.[name];if(!m)throw Error(id+' has no '+name);return m}
const lore=(id,name,x,y,value)=>({id,name,x:k(x),y:k(y),kind:'story',value})
/** The same for a floor whose plan names its places. */
const told=(id,key,name,value)=>lore(key,name,...at(id,'lore'),value)
/** Something to use that the painting already shows; head: where its name goes. */
const thing=(id,name,x,y,hx=x,hy=y-20)=>({id,name,x:k(x),y:k(y),kind:'mechanism',head:[k(hx-x),k(hy-y)],prop:null})
// The painted lamp stands a step behind the place where it is lit.
const posts=id=>Array.from({length:12},(_,n)=>{const [x,y]=at(id,'lamp'+n);return thing('lamp'+n,'矿灯',x,y,x-7,y-34)})
const hoard=id=>box(...at(id,'chest'))
const box=(x,y)=>({id:'chest',name:'旅人的遗箱',kind:'chest',x:k(x),y:k(y)})

/** Packs fill the rooms: the larger the floor, the more of them. `keep` are
 * rooms left empty (the way in), menu is dealt round. */
const spots=[[],[[0,.15]],[[-.5,-.12],[.5,.18]],[[-.55,-.2],[.55,-.12],[0,.55]],[[-.58,-.1],[.58,-.05],[-.18,.6],[.2,-.58]],[[-.62,-.05],[.62,-.02],[-.3,.6],[.34,.58],[0,-.62]]]
function packsOf(id,keep,menu,king,extra){
 const out=[];let n=0
 // Not over a well or a statue's foot: below it, then.
 const clear=(x,y)=>{while(shapes[id].holes.some(([a,b,rx,ry])=>((x-a)/(rx+16))**2+((y-b)/(ry+12))**2<1))y+=9;return {x:Math.round(x),y:Math.round(y)}}
 shapes[id].rooms.forEach(([x,y,rx,ry],i)=>{
  if(keep.includes(shapes[id].rooms[i][4]??i))return
  const size=rx*ry,m=size<2e4?1:size<3.4e4?2:size<6e4?3:size<9.5e4?4:5
  spots[m].forEach(([a,b],j)=>{
   if(king&&(shapes[id].rooms[i][4]??i)===king.room&&j===m-1)return
   out.push({id:'r'+i+'_'+j,...clear(x+a*rx,y+b*ry),enemies:menu[n++%menu.length]})
  })
 })
 for(const [x,y] of extra||[])out.push({id:'x'+n,x:k(x),y:k(y),enemies:menu[n++%menu.length]})
 if(king)out.push({id:'king'+id,x:k(king.x),y:k(king.y),enemies:king.enemies,held:king.held,chief:{name:king.name,hp:king.hp,skill:king.skill,rest:king.rest,body:king.body}})
 return out
}
export const caves={}
/** under: the large field; from/to: the way up and the way down. */
function cave(id,{title,under,band,floor,up,upName,down,downName,keep=['A'],menu,king,extra,points=[],...rest}){
 const first=!floor||floor===1,m=shapes[id].marks
 if(m){up=[...m.spawn,...m.up];down=m.down;if(king)king={...king,x:m.king[0],y:m.king[1]}
  // Fires glow where the plan has lamps, but never those the hero must light.
  rest.fire=shapes[id].lamps.map(([x,y])=>[x,y,30,.3])}
 caves[id]={...shapes[id],name:title,under,band,depth:(floor||1)+1,minLevel:band[0]-1,
  above:first?under:id-1,below:down?id+1:0,spawn:[k(up[0]),k(up[1])],
  points:[{id:'up',name:upName,x:k(up[2]??up[0]),y:k(up[3]??up[1]),kind:'gate',value:first?under:id-1,portal:true},
   ...down?[{id:'down',name:downName,x:k(down[0]),y:k(down[1]),kind:'gate',value:id+1,portal:true}]:[],...points],
  packs:packsOf(id,keep,menu,king,extra),packLevels:null,...rest}
}

/* 星矿深井, 24-28: dark; the lamps show far and call something. */
const pit=[['hollow','spark'],['hollow','hollow','lantern'],['lamplighter','hollow'],['shard','spark','shard'],['hollow','shard','hollow'],['crystal','spark'],['shard','lantern','shard'],['hollow','lantern','hollow']]
cave(71,{title:'星矿深井 · 一层',under:40,mood:'sea',band:[24,25],floor:1,dark:[.68,.7,.79],lantern:.34,
 subtitle:'灯灭了很多年。点亮它，矿里的东西也看得见你。',
 upName:'回坠星群岛',downName:'坐绞盘下二层',menu:pit,
 points:[...posts(71),hoard(71),told(71,'winch','井口的绞盘','绳子还绷得很直，下面吊着东西。\n\n绞盘上钉着一块木牌：“二层往下，点灯不许过三盏。”')]})
cave(72,{title:'星矿深井 · 二层',under:40,mood:'sea',band:[25,27],floor:2,dark:[.66,.68,.78],lantern:.34,
 subtitle:'木桥架在黑水上。走得越深，晶簇越亮，人声越少。',
 upName:'回一层',downName:'下到三层',menu:pit,
 points:[...posts(72),hoard(72),told(72,'tally','墙上的正字','墙上用粉笔画满了正字，数着下井的日子。\n\n最后一笔没有画完，粉笔还搁在地上。')]})
cave(73,{title:'星矿深井 · 三层',under:40,mood:'sea',band:[27,28],floor:3,dark:[.66,.69,.78],lantern:.34,
 subtitle:'矿挖到这里就停了。那块大晶石，没人敢动第一镐。',
 upName:'回二层',menu:pit,
 king:{room:'D',name:'没升井的人',body:'delver',hp:5.4,skill:'echo',rest:900,enemies:['dial','hollow','hollow']},
 points:[...posts(73),hoard(73),told(73,'meal','没动过的饭盒','饭盒还是满的，摆了两双筷子。\n\n盒盖里刻着：“等你上来一起吃。”')]})

/* 沉船底舱, 21-24: the tide. Low water shows a way across and what sank. */
const hold=[['shell','sailor'],['skiff','shell','skiff'],['sailor','echoes','sailor'],['tally','sailor'],['shell','shell','lantern'],['sailor','skiff'],['echoes','sailor','echoes']]
const fords=id=>[1,2].flatMap(n=>{const a=at(id,'ford'+n+'a'),b=at(id,'ford'+n+'b'),way=(s,p,q)=>({...thing('ford'+n+s,'露出来的船板',...p),to:[k(q[0]),k(q[1])]});return [way('a',a,b),way('b',b,a)]})
const crates=id=>[1,2,3].map(n=>thing('sunk'+n,'露出来的木箱',...at(id,'sunk'+n)))
cave(74,{title:'沉船底舱 · 一层',under:40,mood:'sea',band:[21,22],floor:1,dark:[.94,.94,.96],lantern:.1,
 subtitle:'潮水一天来回好多趟。水退下去的时候，有些东西会露出来。',
 upName:'回旧渡口',downName:'往更底下的舱',menu:hold,
 points:[...fords(74),...crates(74),
  hoard(74),told(74,'board','账房的水牌','“潮高三尺，货在上层；潮退三尺，货在下层。人呢？”\n\n最后两个字，换了一种笔迹。')]})
cave(75,{title:'沉船底舱 · 二层',under:40,mood:'sea',band:[23,24],floor:2,dark:[.88,.89,.93],lantern:.14,
 subtitle:'最底下的一层舱。水声很近，像贴着耳朵。',
 upName:'回一层',menu:hold,
 king:{room:'C',name:'压舱的人',hp:5.2,skill:'ballast',rest:900,enemies:['anchor','sailor','sailor']},
 points:[...fords(75),...crates(75),
  hoard(75),told(75,'boots','船长的靴子','一双靴子整整齐齐摆在舱门口，鞋尖朝外。\n\n船沉的时候，他没打算跑，只是不想把地板踩脏。')]})

/* 鲸骨墓, 27-30: now and then it sings, and everything stands still. */
const bones=[['drowned','echoes'],['skiff','lantern','skiff'],['echoes','echoes','drowned'],['shell','drowned','shell'],['verger','drowned'],['skiff','echoes','lantern'],['drowned','drowned','skiff']]
cave(76,{title:'鲸骨墓 · 一层',under:40,mood:'sea',band:[27,28],floor:1,dark:[.94,.95,.98],lantern:.1,
 subtitle:'骨头里能听见海。每隔一阵，它还会唱一次。',
 upName:'回鲸骨湾',downName:'走进鲸的头骨',menu:bones,
 points:[hoard(76),told(76,'ribbell','拴着铃的肋骨','有人在每根骨头上都拴了一只铃。\n\n守墓人说，鲸睡着的时候会翻身，听见铃响，就唱歌哄它。')]})
cave(77,{title:'鲸骨墓 · 二层',under:40,mood:'sea',band:[29,30],floor:2,dark:[.9,.92,.96],lantern:.12,
 subtitle:'鲸头下面挂着一口裂钟。歌声就是从这里传出去的。',
 upName:'回一层',menu:bones,
 king:{room:'D',name:'听歌的守墓人',body:'listener',hp:5.6,skill:'toll',rest:900,enemies:['verger','echoes','echoes']},
 points:[hoard(77),told(77,'cracked','裂开的大钟','钟裂了一道口子，里面塞满了叠好的纸船。\n\n每只船上写着一个名字，字都是孩子写的。')]})

/* 冰下暗河, 31-34: the ice will not hold a long fight in one place. */
const ice=[['icecrab','frostwolf'],['snowmoth','frostwolf','frostwolf'],['hanger','frozen','snowmoth'],['icecrab','icecrab','snowmoss'],['icelk','frostwolf'],['frozen','hanger','frozen'],['frostwolf','icecrab','frostwolf']]
cave(78,{title:'冰下暗河 · 一层',under:52,mood:'ice',band:[31,32],floor:1,dark:[.94,.96,1],lantern:.1,
 subtitle:'河在冰底下走，人在冰上头走。哪一个地方都别站太久。',
 upName:'回蓝冰峡',downName:'钻进冰窟窿',menu:ice,
 points:[hoard(78),told(78,'boat','冻在冰里的船','船冻在冰里，桨还搭在船沿上。\n\n船底有人用指甲刻了一行字：“水往上流，我们就回不去了。”')]})
cave(79,{title:'冰下暗河 · 二层',under:52,mood:'ice',band:[33,34],floor:2,dark:[.9,.93,.98],lantern:.1,
 subtitle:'冰很厚，也很透。低头看，下面那个影子一直跟着你。',
 upName:'回一层',menu:ice,
 king:{room:'D',name:'冰底下的东西',hp:5.8,skill:'saw',rest:900,enemies:['icelk','frostwolf','frostwolf']},
 points:[hoard(79),told(79,'steps','停住的脚印','脚印走到冰面正中间，停住了，没有往回走的。\n\n旁边搁着一把凿子，和一盏没点过的灯。')]})

/* 修院地窖, 33-36: a great blow wakes the statues along the walls. */
const cells=[['mourner','hanger'],['patron','patron','snowmoth'],['mourner','frozen','mourner'],['hanger','patron'],['burier','mourner'],['frozen','patron','hanger'],['mourner','snowmoth','patron']]
const statue=(n,x,y,hx,hy)=>thing('statue'+n,'墙边的石像',x,y,hx,hy)
const statues=id=>[1,2,3,4,5,6].filter(n=>shapes[id].marks['statue'+n]).map(n=>statue(n,...at(id,'statue'+n),...at(id,'statue'+n+'h')))
cave(80,{keep:[0],title:'修院地窖 · 一层',under:52,mood:'ice',band:[33,34],floor:1,dark:[.92,.93,.97],lantern:.1,
 subtitle:'修院的人走得急，灯都没吹。',
 up:[785,112,790,88],upName:'回旧修院',down:[1292,848],downName:'下到书库',menu:cells,
 fire:[[491,449],[568,358],[876,600],[953,509],[764,415],[972,659],[694,264],[1019,387],[1190,527],[223,273],[310,359],[245,164],[1341,482],[1328,694],[1425,519],[347,723],[491,779],[217,672],[741,56],[828,90],[561,103],[1215,355],[486,582],[703,667],[903,741],[548,644],[594,872],[822,823],[1167,804],[1002,809],[1286,807],[1089,834],[152,503],[254,473]].map(([x,y])=>[k(x),k(y),k(16),.3]),
 points:[statue(1,858,104,862,30),statue(2,915,122,925,58),statue(3,176,678,157,610),statue(4,222,640,198,570),statue(5,1300,520,1280,462),statue(6,1262,570,1243,500),
  box(925,878),lore('roll','点灯的名册',700,288,'每晚谁点灯，谁添油，写得清清楚楚。\n\n最后一页只有一句：“今晚都别去后殿，石像换了位置。”')]})
cave(81,{title:'修院地窖 · 二层',under:52,mood:'ice',band:[34,35],floor:2,dark:[.92,.93,.97],lantern:.1,
 subtitle:'书架还满着，读书的人都成了石头。',
 upName:'回一层',downName:'下到后殿',menu:cells,
 points:[...statues(81),hoard(81),told(81,'book','合不上的书','书页里夹着一根灰白的手指，是石头的。\n\n它还指着那一行：“静坐的人，不可惊动。”')]})
cave(82,{title:'修院地窖 · 三层',under:52,mood:'ice',band:[35,36],floor:3,dark:[.88,.89,.95],lantern:.12,
 subtitle:'石像坐在最里面。它没有头，却好像一直在看你。',
 upName:'回二层',menu:cells,
 king:{room:'D',name:'没有头的石像',body:'headless',hp:6,skill:'past',rest:900,enemies:['burier','mourner','mourner']},
 points:[...statues(82),hoard(82),told(82,'neck','平平的脖颈','石像没有头，脖颈断得很平。\n\n底座上刻着：“它睁过一次眼，大家就把它的头请走了。”')]})

/* 埋城地下, 36-38: each day another door stands open. */
const town=[['sander','buyer'],['fennec','goldbug','fennec'],['hawker','hawker','buyer'],['sander','sandmoss','sander'],['hourguard','sander'],['buyer','goldbug','hawker'],['fennec','sander','fennec']]
const doors=id=>[1,2,3,4,5].map(n=>thing('door'+n,'关着的门',...at(id,'door'+n),...at(id,'door'+n+'h')))
cave(83,{title:'埋城地下 · 一层',under:53,mood:'fire',band:[36,36],floor:1,dark:[.97,.95,.93],lantern:.08,
 subtitle:'沙子底下还是一座城。每天，有一扇门会自己开。',
 upName:'回埋城',downName:'往下一条街',menu:town,
 points:[...doors(83),hoard(83),told(83,'seal','门上的封条','封条写着今天的日子，墨还没干。\n\n每天都有人来换一张，可这城埋了三百年了。')]})
cave(84,{title:'埋城地下 · 二层',under:53,mood:'fire',band:[37,37],floor:2,dark:[.95,.93,.92],lantern:.08,
 subtitle:'澡堂、戏台、铺子，都还在等客人。',
 upName:'回一层',downName:'去城主的院子',menu:town,
 points:[...doors(84),hoard(84),told(84,'clogs','湿着的木屐','池子早就干了，池边那双木屐却还是湿的。\n\n鞋底写着号码：七。澡堂只有六个柜子。')]})
cave(85,{title:'埋城地下 · 三层',under:53,mood:'fire',band:[37,38],floor:3,dark:[.95,.93,.92],lantern:.08,
 subtitle:'城主的院子。大门朝外，锁却在里面。',
 upName:'回二层',menu:town,
 king:{room:'D',name:'还在收税的城主',body:'taxer',hp:6,skill:'sand',rest:900,enemies:['hourguard','sander','sander']},
 points:[...doors(85),hoard(85),told(85,'tax','收税的木箱','箱子上了三把锁，里面全是沙。\n\n账上写着：“城主说，沙也算钱，一粒都不许少。”')]})

/* 沙漏地宫, 38-40: the way to the bottom opens every three hours. */
const glass=[['hourguard','goldbug'],['sandray','goldbug','sandray'],['brasscrab','sander','brasscrab'],['sander','sander','goldbug'],['dunelk','fennec'],['hourguard','sander'],['sandray','brasscrab','goldbug']]
cave(86,{title:'沙漏地宫 · 一层',under:53,mood:'fire',band:[38,39],floor:1,dark:[.94,.92,.92],lantern:.1,
 subtitle:'上面的沙漏到底，往下的门才开一会儿。',
 upName:'回沙漏坟场',downName:'下到沙漏底下',menu:glass,
 points:[hoard(86),told(86,'rail','栏杆上的字','“上面的沙漏完了，下面的门才开。进去的人说，他只待了一盏茶。外头的人说，他去了三年。”')]})
cave(87,{title:'沙漏地宫 · 二层',under:53,mood:'fire',band:[39,40],floor:2,hours:true,dark:[.92,.9,.92],lantern:.12,
 subtitle:'这里的沙往上流，也往下流。站久了，就不知道来了多久。',
 upName:'回一层',menu:glass,
 king:{room:'B',name:'倒沙的人',body:'pourer',hp:9,skill:'sand',held:true,enemies:['hourguard','sander','sander','sandray']},
 points:[hoard(87),told(87,'leak','漏沙的裂缝','玻璃裂了一道缝，沙从缝里往外漏，漏掉的比剩下的还多。\n\n有人拿手帕堵过。手帕也快成沙了。')]})

/** Where they hang together with the open air. */
const mouth=(id,name,x,y)=>({id:'mouth'+id,name,x,y,kind:'gate',value:id,portal:true,depths:true})
export const mouths={
 40:[mouth(74,'沉船底舱',800,1330),mouth(71,'星矿深井',3130,2006),mouth(76,'鲸骨墓',1900,1935)],
 52:[mouth(78,'冰下暗河',2480,1735),mouth(80,'修院地窖',3010,1255)],
 53:[mouth(83,'埋城地下',700,1290),mouth(86,'沙漏地宫',3130,1330)]}
