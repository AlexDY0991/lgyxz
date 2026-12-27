import {RIFT,RIFT_LV} from './boons.js'
/** Everything built for levels 31-40: 霜钟雪岭 and 沉日沙海, the two solo runs
 * and the two raids on them, and the two grounds that belong to no map.
 * world.js calls this with its own helpers; shapes are in map units.
 * What happens on each floor is in frost.js (snow) and dune.js (sands). */
import snow from './maps/snow.json' with { type: 'json' }
import sands from './maps/sands.json' with { type: 'json' }

const oval=(cx,cy,rx,ry,n=28)=>Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI;return [Math.round(cx+Math.cos(a)*rx),Math.round(cy+Math.sin(a)*ry)]}).flat()
export function frontier({add,zones,pt,still,lore,box,pack,boss,go,role,chief}){
 const later=g=>({...g,held:true})
 add(52,'霜钟雪岭','ice',snow.spawn,{subtitle:'雪停在半空里。山那边，一直是同一个傍晚。',...snow})
 add(53,'沉日沙海','fire',sands.spawn,{subtitle:'太阳挂在沙丘上，很多年没有落下去。',...sands})

 /* 雪下驿站, a solo run of level 33. Fire is the only thing that counts. */
 add(54,'风雪路','ice',[60,566],{
  subtitle:'三只火盆，一盏一盏引到驿站门口。风一来，就看谁还亮着。',
  floors:[[0,540,20,500,45,440,60,395,110,360,200,335,300,320,330,300,305,262,315,232,360,215,440,200,495,185,500,140,530,105,600,85,680,78,760,90,840,108,850,130,800,165,740,200,705,240,715,290,680,340,620,370,560,385,510,410,540,450,565,480,540,520,480,570,450,598,0,598]],
  holes:[[270,470,20,14],[525,262,20,14],[662,135,20,14]],
  points:[pt('fire1','山脚的火盆',272,500),pt('fire2','半山的火盆',525,290),pt('fire3','门前的火盆',664,158),box(110,400),go(790,122,'推开驿站的门'),
   lore('signpost','雪里的木牌',360,420,'木牌上写着：“风起的时候别赶路，找一盆火。”\n\n底下有人补了一句：“我赶了。” 字写到一半就断了。')],
  packs:[pack('foot',180,520,'frozen','snowmoss','snowmoss'),pack('one',330,460,'frozen','frostwolf','frostwolf'),pack('slope',420,350,'hanger','frozen','snowmoth'),pack('two',470,240,'frozen','frostwolf','hanger'),pack('ridge',610,310,'frostwolf','frostwolf','snowmoth'),pack('three',610,170,'frozen','hanger','frozen'),
   chief('usher',735,120,'封门的雪客',4.6,'frozen','frostwolf','frostwolf')]
 })
 add(55,'驿站大堂','sun',[270,520],{
  subtitle:'四位客人趴在桌上睡着了，嘴里还念着今晚想喝的那一碗。',
  floors:[[60,210,290,105,410,100,420,120,650,165,700,200,760,260,850,290,890,290,880,370,830,470,790,560,760,598,230,598,235,540,190,440,120,390,40,340,10,310,20,250]],
  holes:[[108,238,36,22],[335,110,32,18],[685,190,32,20],[693,458,45,34]],
  // Where a bowl waits on the counter, and where each guest is asleep.
  points:[pt('bowl1','热姜汤',440,150),pt('bowl2','羊肉面',505,164),pt('bowl3','甜酒酿',570,178),pt('bowl4','苦药茶',632,192),
   pt('guest1','靠墙的客人',122,272),pt('guest2','窗边的客人',338,142),pt('guest3','楼梯旁的客人',690,224),pt('guest4','火炉边的客人',640,480),
   box(860,318),go(800,306,'走进后院'),
   lore('ledgerpage','摊开的账本',250,230,'每一行都写着同样的字：“住一晚，赊着。”\n\n翻到最后一页，日期还是同一天。')],
  packs:[pack('door',300,440,'patron','patron','frozen'),pack('mid',430,320,'patron','hanger','patron'),pack('east',640,340,'patron','patron','snowmoth'),pack('wall',190,320,'hanger','patron'),pack('stove',730,400,'patron','frozen','patron'),
   later(chief('waiter',470,300,'不打烊的伙计',4.8,'patron','patron','hanger'))]
 })
 add(56,'后院','ice',[450,530],{
  subtitle:'三只火炉，一本账。掌柜说，住进来的人都还没退房。',
  floors:[oval(450,365,345,190)],hearths:[[160,320],[455,205],[735,325]],
  fire:[[160,300,18,.4],[455,185,18,.4],[735,305,18,.4]],
  points:[boss(450,330)],flasks:3,
  center:[450,320],packs:[pack('foyer',600,420,'patron','patron','frozen')]
 })

 /* 第四座钟楼, a raid of level 35: up the avalanche slope, through the hall of
  * ice mirrors and the yard of hung bells, to the one who asks for silence. */
 add(57,'雪葬坡','ice',[450,582],{
  subtitle:'两道车辙并排往上。当年他一个人，来回拉了两趟。',
  floors:[[30,598,60,560,90,500,120,400,150,300,200,230,290,170,320,145,400,130,520,130,600,145,640,170,690,230,730,300,750,400,770,500,785,560,790,598]],
  holes:[[258,265,30,18],[645,270,30,18],[182,450,36,22],[712,470,40,24]],
  // The two sledge tracks, where the way is barred, and the lee of each rock.
  tracks:[[[215,585],[245,500],[275,400],[305,300],[330,220],[365,165]],[[690,585],[650,500],[632,400],[610,300],[575,220],[535,165]]],halts:[.45,1],
  lees:[[258,302],[645,307],[182,492],[712,515]],
  points:[still(pt('sledL','左边的雪橇',215,585)),still(pt('sledR','右边的雪橇',690,585)),box(120,470),go(458,140,'走进冰镜厅'),
   lore('rut','车辙',450,360,'两道车辙，左边深，右边浅。\n\n左边拉的是钟。右边那趟，雪橇上只放了一把铲子。')],
  packs:[pack('low',450,480,'mourner','frozen','frozen'),pack('west',250,430,'mourner','frostwolf','snowmoth'),pack('eastA',640,430,'mourner','frostwolf','snowmoth'),pack('mid',450,320,'burier','mourner','frozen'),
   later(pack('ambushL',300,300,'mourner','frozen','frostwolf')),later(pack('ambushR',610,300,'mourner','frozen','frostwolf')),later(chief('sexton',455,200,'雪葬人',5,'burier','mourner','snowmoth'))]
 })
 add(58,'冰镜厅','ice',[290,506],{
  subtitle:'灯在这头，门在那头。中间隔着五面朝错了方向的镜子。',
  floors:[[130,215,200,200,270,165,330,140,430,118,520,112,600,130,660,150,730,185,830,195,890,240,895,310,870,380,850,440,790,460,700,500,690,580,680,598,370,598,300,520,230,480,170,470,110,430,80,370,75,290,95,235]],
  lamp:[165,180],lens:[715,45],
  points:[pt('glass1','西边的冰镜',222,374),pt('glass2','中间的冰镜',470,329),pt('glass3','北边的冰镜',462,191),pt('glass4','东边的冰镜',785,297),pt('glass5','南边的冰镜',612,560),box(110,300),go(712,186,'打开冰门'),
   lore('lampnote','灯座上的字',190,226,'“别点灯。灯一亮，他们就会来问我，那天为什么不说话。”\n\n灯是新点的。')],
  packs:[pack('door',330,460,'mourner','frozen','snowmoth'),pack('west',180,320,'frozen','frozen','mourner'),pack('north',420,200,'burier','mourner'),pack('mid',560,330,'mourner','snowmoth','frozen'),pack('east',800,330,'burier','frozen'),
   later(chief('lensman',640,260,'擦镜子的人',5,'mourner','frozen','snowmoth'))]
 })
 add(59,'挂钟庭','ice',[205,468],{
  subtitle:'七棵老松，挂满了小钟。风一吹，就有人在里面喊自己的名字。',
  floors:[[20,265,60,170,180,120,300,92,420,62,560,58,640,85,700,115,770,150,860,190,885,240,890,340,860,390,770,430,690,490,640,530,560,570,470,580,340,575,290,530,230,500,180,470,130,420,60,390,15,330]],
  holes:[[165,220,45,22],[452,132,45,22],[632,238,45,22],[442,312,45,22],[128,375,45,22],[795,360,45,22],[512,508,45,22]],
  points:[pt('pine1','西北的松树',165,256),pt('pine2','北边的松树',452,168),pt('pine3','东北的松树',632,274),pt('pine4','中间的松树',442,348),pt('pine5','西边的松树',160,408),pt('pine6','东边的松树',780,396),pt('pine7','南边的松树',512,544),box(866,300),go(740,150,'走进第四座钟楼'),
   lore('silentbell','没有刻字的小钟',330,200,'这一口没有名字，只刻着一个字：“不。”\n\n刻得很轻，要侧着光才看得见。')],
  packs:[pack('west',250,340,'mourner','frozen','snowmoth'),pack('mid',540,390,'burier','mourner'),pack('north',340,140,'mourner','snowmoth','frozen'),pack('east',760,260,'burier','frozen','mourner'),
   later(chief('ringer',540,330,'摘钟的人',5,'mourner','hanger','hanger'))]
 })
 add(60,'哑钟之前','ice',[440,530],{
  subtitle:'他把那口钟背在身上，也把那句话背在身上。',dim:.98,
  floors:[oval(440,385,365,160)],bigbell:[465,268],
  points:[boss(440,356),{...role('snowbell','雪里的大钟',465,268)}],
  center:[440,350],packs:[pack('foyer',600,430,'burier','mourner','mourner','frozen')]
 })

 /* 沙漏集市, a solo run of level 37: follow the hooded buyer, keep three
  * glasses from running dry, and settle with the one who collects bells. */
 add(61,'夜市','fire',[60,560],{
  subtitle:'什么都有价钱。最贵的，是别人刻了名字的小钟。',
  floors:[[0,430,60,385,150,350,250,300,290,260,330,215,450,185,560,140,640,110,700,85,740,75,790,90,780,120,730,165,690,210,610,250,540,290,500,340,500,380,470,420,380,445,310,500,270,598,0,598]],
  // The way the hooded buyer walks, and the corners where he stops.
  route:[[120,500],[250,420],[380,360],[450,290],[520,225],[620,175],[720,120]],stops:[2,4,6],
  points:[box(430,220),go(754,96,'钻进钟库的门'),
   lore('stall','收摊的木牌',210,372,'“今日收：昨天一个，后天两个。\n明天不收，太多了，没人要。”')],
  packs:[pack('low',170,520,'hawker','hawker','goldbug'),later(pack('stop1',380,380,'hawker','buyer','hawker')),later(pack('stop2',530,240,'buyer','hawker','goldbug')),later(chief('broker',690,160,'替人开价的掮客',4.8,'buyer','hawker','hawker'))]
 })
 add(62,'钟库','fire',[280,456],{
  subtitle:'架子上全是小钟。三只大沙漏压着它们，漏空了，就再也敲不响。',
  floors:[[75,330,100,280,200,220,330,140,420,95,500,90,620,130,740,180,840,220,870,270,850,330,820,400,780,470,720,560,700,598,370,598,320,530,210,420,90,380]],
  points:[pt('glassL','西边的沙漏',210,327),pt('glassT','北边的沙漏',452,157),pt('glassR','东边的沙漏',703,333),box(810,360),go(735,200,'走进收钟人的帐篷'),
   lore('tags','钟上的价签',560,200,'每口钟上都拴着价签，写的不是钱：“换一个早晨。”“换他多说一句话。”\n\n有一张是空白的，只画了个问号。')],
  packs:[pack('west',300,370,'hawker','buyer','brasscrab'),pack('east',610,390,'hawker','buyer','goldbug'),
   later(chief('cashier',470,320,'看库房的账房',4.8,'buyer','hawker','goldbug'))]
 })
 add(63,'收钟人的帐篷','fire',[440,545],{
  subtitle:'“别急着走。你身上，还有一刻钟没卖给我。”',
  floors:[oval(440,370,360,205)],stalls:[[190,330],[305,440],[440,480],[575,440],[690,330]],
  points:[boss(440,336)],flasks:3,
  center:[440,326],packs:[pack('foyer',600,430,'hawker','buyer','hawker')]
 })

 /* 第五座钟楼, a raid of level 40: hold back the sand, level it, walk in the
  * shade, and let the last grain fall. */
 add(64,'沉沙庭','fire',[420,545],{
  subtitle:'沙从三道闸口往里灌。堵不住，楼上就再也听不见钟。',
  floors:[[75,290,110,240,180,215,290,190,430,180,600,190,690,220,740,250,800,280,845,310,850,370,800,430,740,490,650,545,520,570,380,560,320,510,290,450,240,415,160,410,100,420,65,380]],
  points:[pt('pile','沙袋堆',275,430),pt('sluice1','西边的闸口',165,268),pt('sluice2','北边的闸口',435,216),pt('sluice3','东边的闸口',650,250),box(110,396),go(745,272,'走进平沙厅'),
   lore('tide','墙上的刻线',560,220,'沙淹到哪一年，就刻一道线。最上面那道离屋顶只剩一掌宽。\n\n旁边写着：“再翻一次，就再翻一次。”')],
  packs:[pack('gate',470,470,'sander','sander','goldbug'),pack('west',220,330,'sander','brasscrab','sandray'),pack('east',680,340,'hourguard','sander'),pack('north',430,290,'sander','sandray','brasscrab'),
   later(chief('sluicer',480,330,'不肯关闸的人',5,'hourguard','sander','sander'))]
 })
 add(65,'平沙厅','fire',[260,455],{
  subtitle:'左边重，沙往左流；右边重，沙往右流。它只想停在中间。',
  floors:[[130,310,170,260,230,215,330,205,600,205,700,210,770,230,820,290,830,360,800,420,760,480,740,520,640,545,600,570,420,570,370,520,240,480,190,440,120,400]],
  plates:[[275,320],[627,330]],gauge:[451,268],
  points:[still(pt('plateL','左边的踏板',275,320)),still(pt('plateR','右边的踏板',627,330)),box(800,330),go(755,226,'走进日影厅'),
   lore('level','水平尺',470,520,'一把很长的水平尺，气泡停在正中间。\n\n尺背上刻着：“平了就好。平了，就不用再翻。”')],
  packs:[pack('west',260,380,'sander','goldbug','sandray'),pack('mid',450,400,'hourguard','sander'),pack('east',650,410,'sander','brasscrab','sander'),
   later(chief('scaler',450,340,'称沙子的人',5,'hourguard','sander','sandray'))]
 })
 add(66,'日影厅','fire',[270,420],{
  subtitle:'影子在走，太阳没动。跟紧它。',dim:1.06,
  floors:[oval(470,300,330,170)],sun:[470,300],
  points:[box(180,300),go(725,232,'走上最后一层'),
   lore('shadowmark','地上的影子',330,220,'石板上画着一个人的影子，拉得很长。画的人写着：“他站在这儿等过。”\n\n影子的脚边，还有半枚脚印。')],
  packs:[pack('west',330,330,'sander','sander','sandray'),pack('mid',500,260,'hourguard','brasscrab'),pack('east',640,340,'sander','goldbug','goldbug'),
   later(chief('gnomon',480,290,'站成日晷的人',5,'hourguard','sander','sander'))]
 })
 add(67,'最后一粒沙','fire',[440,515],{
  subtitle:'他把沙漏翻过来，再翻过来。只要不看见它漏完，今天就还没有过去。',dim:.98,
  floors:[oval(440,360,365,165)],glasses:[[125,350],[448,212],[770,350]],shades:[[250,300],[610,290],[340,440],[560,440],[440,300]],
  points:[boss(440,336),role('hour1','西边的沙漏',160,352),role('hour2','北边的沙漏',448,232),role('hour3','东边的沙漏',728,352)],
  center:[440,326],packs:[pack('foyer',600,420,'hourguard','sander','sander','sandray')]
 })

 /* No road leads to these trials: vigil.js opens them. */
 const apart=(id,art,name,place,subtitle,mood,spawn,floor,more={})=>zones[id]={id,art,name,place,subtitle,mood,spawn,region:'P4',index:0,next:undefined,dungeon:true,party:false,trial:true,minLevel:31,big:false,
  floors:[floor],ways:[],holes:[],points:[],packs:[],...more}
 apart(68,68,'守夜场','守夜战','钟在，夜就守得住。','ice',[450,372],oval(450,335,370,165),{holes:[[450,270,55,25]],bell:[450,270],gates:[[95,330],[805,330],[450,190],[450,482]]})
 apart(RIFT,69,'时间裂隙','时间裂隙','拾起散落的时光，封住裂隙。','ice',[440,525],oval(440,370,330,200),{region:'rift',minLevel:RIFT_LV})
 apart(69,69,'回响之塔','回响之塔','一层一声，数到听不见为止。','ice',[440,525],oval(440,370,330,200))
}
