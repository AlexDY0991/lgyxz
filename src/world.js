import { Grid } from './nav.js'
import { areas, dungeons, LEVEL_CAP } from './core.js'
import field from './maps/field.json' with { type: 'json' }
import isles from './maps/isles.json' with { type: 'json' }
export const routes={P0:[8],P1:[1],P2:[5,18,19],P3:[40],S1:[20,9,21,4],S2:[22,10,23,6],S3:[41,42,43],M1:[24,11,13,25,3],M2:[26,12,14,27,7]}
export const levels={P0:1,P1:1,P2:11,P3:21,S1:8,S2:15,S3:26,M1:20,M2:20}
/** Level band of each hunting ground. Packs nearer the entrance are lower. */
export const bands={1:[1,20],5:[11,20],18:[12,17],19:[16,20],40:[21,30]}
/** Regions built for levels that are not open yet. Nobody can travel there
 * unless the game was started for a look around (Game preview, ?isles). */
export const closed=new Set(Object.keys(levels).filter(k=>levels[k]>LEVEL_CAP))
/** Dungeons to list, as their places in `dungeons`: solo ones first. Those of
 * a level that is not open yet stay out, unless scouting (?isles). */
export const openDungeons=scout=>dungeons.map((d,i)=>i).filter(i=>scout||!closed.has(dungeons[i].id))
 .sort((a,b)=>(dungeons[a].id[0]==='M')-(dungeons[b].id[0]==='M')||a-b)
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
 ways:[[17,541,388,631,353,689,308],[13,602,385,655,362,727,388],[13,550,390,640,449],[28,121,128,104,100],[25,393,316,484,362],[31,336,306,358,403]],
 // The fountain statue hides whoever walks behind it.
 covers:[[262,334,338,334,295,284,299,285,301,290,305,296,306,305,304,312,312,313,314,318,311,322,322,320,330,326,332,342,325,352,300,356,275,352,268,342,270,326,278,320,289,321,287,317,290,312,292,304,290,296,292,290]],
 holes:[[300,334,49,28],[295,297,9,8],[365,276,9]],
 fire:[[160,339,31,.42],[277,256,13,.29],[241,431],[532,289],[405,446]],
 water:[[613,411,687,370,718,399,667,458],[776,323,899,311,899,499,779,537,664,515,734,475,778,429],[22,532,96,482,113,535,65,600,0,600]],
 points:[site('smith','铸匠铺',198,382,'bag'),site('merchant','装备与血药',228,348,'merchant'),site('library','记忆馆',391,291,'skills'),site('reforge','洗炼师',172,408,'bag'),site('vault','仓库',330,300,'vault'),site('pier','飞艇码头',590,372,'party'),site('fair','帆布摊',253,415,'shop'),site('journey','钟楼巡守',547,224,'map'),gate('camp','钟鸣原野 · 1–20 级',469,496,1),gate('w18','雾沼遗庭 · 12 级',430,360,18),gate('w19','断旗要塞 · 16 级',525,540,19),pt('spar','演武场',192,237,'practice'),lore('fountain','坏掉的日晷',357,348,'泉水正从海面升起。鱼商指着飞过塔尖的鳕鱼，对你说，昨晚大钟多响了一声。\n\n壁炉前的龙哥已经向整座港口保证过，天亮前把城拉回来。只剩一个小问题，天根本不会亮。')],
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


// The nest. A ring road around the two thorn pits. Each knot seals one route.
add(9,'荆棘根道','sun',[156,512],{
 subtitle:'从崖下的根隙进洞。三团绯红的荆棘正随心跳收缩。',
 dim:.92,
 floors:[[82,568,153,474,221,438,258,405,204,334,215,268,256,195,268,139,384,109,502,126,637,166,723,140,765,146,690,183,748,276,763,361,755,419,698,476,630,501,474,451,367,436,286,462,209,498,186,561],
 [117,468,250,416,301,433,234,505,104,555]],
 block:[[284,263,339,204,381,154,464,184,564,199,651,224,693,316,674,381,615,411,527,391,418,392,342,398,290,362,260,313],[721,177,749,155,776,178,744,212]],
 ways:[[27,116,549,247,461,282,412,408,418,521,423,655,469,713,423,731,305,676,210,561,176,402,128,298,157,255,217,229,313,285,388],[18,642,201,730,143,769,106],[21,328,157,258,146]],
 fire:[[218,124],[302,95],[483,170],[651,125],[784,166],[197,294],[268,508],[499,481]],
 water:[[471,321,502,266,589,271,621,301,592,362,471,372],[278,308,376,265,428,274,430,322,384,358,299,352],[82,162,166,166,178,228,102,259],[28,297,144,330,146,390,56,382]],
 points:[pt('knotL','西根结',271,195),pt('knotR','东根结',717,343),role('root','裂开的树根',597,188),box(244,151),go(758,120,'穿过根门')],
 packs:[pack('rootstart',247,445,'moss','hound','moss'),pack('leftA',233,324,'moss','moss','bee'),pack('leftB',285,187,'spike','moss','bee','hound'),pack('top',468,148,'hound','hound','bee'),pack('guard',610,180,'thorn','bee','bee'),pack('rightB',729,343,'spike','bee','hound','moss'),pack('rightA',619,453,'moss','hound','bee'),pack('bloom',439,417,'moss','soldier','bee')]
})
add(4,'兽王巢','sun',[511,528],{
 subtitle:'等鹿角压低，把你和鹿王之间的线延长到树柱。',
 floors:[[484,557,460,413,426,380,331,392,190,443,118,387,85,310,134,315,189,362,246,386,282,373,378,359,414,308,402,239,338,199,370,174,438,209,510,202,591,222,576,259,520,275,567,302,550,346,647,366,638,402,571,422,585,564],[393,145,420,99,486,64,538,132,497,188,465,216]],
 ways:[[31,519,530,502,411,461,354,451,235,429,178],[20,522,402,623,381],[23,441,349,276,396,206,415,156,379,122,333],[28,427,340,517,268,551,238]],
 holes:[[570,435,22,17],[370,294,22],[392,338,13,12],[524,166,26],[596,345,26]],
 fire:[[349,138],[545,153],[725,312,31,.35],[749,114,41,.6],[594,465]],
 water:[[159,147,201,184,224,246,301,320,280,365,240,325,214,305],[283,502,341,425,392,424,348,565,288,575]],
 points:[boss(478,383),role('pole1','西树柱',415,309),role('pole2','北树柱',488,211),role('pole3','东树柱',555,366),lore('antler','折断的犄角',134,350,'鹿角深处藏着一小段血红的荆棘，往外生长。猎人们说，它原本也守着这里。')],
 center:[468,287],packs:[pack('lair',479,443,'moss','bee'),pack('wild',208,416,'spike','bee')]
})

// The archive. Three readable records, two approach wings and a seal puzzle.
add(10,'覆页阶梯','ice',[240,465],{
 subtitle:'一行字在烛光下慢慢浮出。三面镜子里，只有一面照得出真身。',
 floors:[[92,442,132,418,286,387,279,344,365,317,375,300,368,225,340,153,337,60,402,60,453,190,466,247,511,272,598,253,730,230,774,265,772,299,639,330,664,379,773,342,790,371,695,407,636,415,604,383,515,434,387,458,355,441,275,501,110,516],[674,400,778,410,824,429,812,463,684,485],[518,165,586,121,624,140,680,204,652,272,606,251,600,190,572,181],[148,177,276,175,300,216,238,206,198,205,158,221]],
 ways:[[33,163,466,345,407,458,352,589,316,728,278],[35,453,355,404,189,380,100],[23,402,308,428,411,519,382],[17,649,351,684,437],[18,669,282,645,222,613,166],[15,400,197,262,194],[15,353,351,232,352,157,365],[14,487,265,487,304]],
 block:[[472,212,502,205,516,245,474,258],[330,218,364,217,372,273,333,277],[198,376,274,357,278,387,192,401],[712,388,791,365,810,407,693,421],[445,176,466,163,478,192,465,203]],
 fire:[[142,173],[186,141],[241,154],[633,166],[711,399],[670,347],[244,503],[206,384]],
 points:[pt('folioW','西翼残页',191,193),pt('folioE','东翼残页',582,159),role('mirror1','银镜 · 左',362,182),role('mirror2','银镜 · 中',401,154),role('mirror3','银镜 · 右',433,186),box(760,451),go(376,80,'进入藏书中庭')],
 packs:[pack('entrance',351,408,'scribe','mirror','moth'),pack('junction',469,321,'mirror','mirror','moth'),pack('books',214,190,'librarian','moth','mirror'),pack('west',389,231,'mirror','scribe','moth'),pack('east',643,300,'mirror','moth','moth'),pack('keeper',613,177,'librarian','scribe','moth'),pack('cellar',677,431,'mirror','moth','scribe')]
})
add(6,'藏书中庭','ice',[447,517],{
 subtitle:'镜面可以抄走法术，却抄不走落下的墨水。',
 floors:[[389,560,381,462,342,454,416,426,255,418,256,386,307,308,328,254,393,226,507,226,576,257,608,353,651,409,515,430,518,462,510,561],[123,480,157,417,190,357,275,289,315,235,357,234,297,353,229,416,254,455,353,460,370,489,204,506],[527,467,664,433,648,362,593,256,605,271,725,307,741,391,777,473,645,499,520,492]],
 ways:[[20,396,480,232,474,171,443,202,364,289,318,342,317],[21,493,472,651,464,708,429,677,343,620,305,546,312],[20,398,258,448,222,489,250],[18,443,548,428,443],[23,397,409,583,390]],
 holes:[[244,415,17],[213,326,31,18],[672,312,16],[374,443,11],[523,445,11],[283,354,12],[618,366,12]],
 fire:[[257,250],[309,285],[575,281],[614,365],[638,246],[126,418],[740,367],[553,503]],
 points:[boss(448,416),role('page1','封印书页',386,309),role('page2','封印书页',521,351),role('mirrorW','暮镜',325,351),role('mirrorE','晨镜',557,271)],
 center:[454,287],packs:[pack('side',219,466,'mirror','scribe'),pack('shadow',682,434,'scribe','moth'),pack('foyer',455,448,'mirror','mirror')]
})


// Inverse tide. The outer aqueduct, works below, and the resonant nave.
add(11,'淹没的引水桥','sea',[237,521],{
 subtitle:'海水从残墙的豁口倒灌上来。西侧桥楼里传来两股相互干扰的低音。',
 floors:[[44,313,94,279,139,293,218,328,203,357,167,375,130,388,96,378,62,355],[170,382,210,355,250,422,271,434,241,457,218,432],[372,261,426,241,509,226,585,252,607,294,577,336,536,375,450,388,397,368,370,321],[311,182,405,114,432,113,480,145,537,176,604,208,679,260,656,269,538,224,407,149,329,196],[650,363,826,441,870,454,842,485,625,381]],
 ways:[[15,162,575,281,476,414,366,463,329],[13,279,479,249,438,197,370,93,304],[22,77,331,140,336,192,342],[15,91,278,69,222,143,187],[15,430,255,310,198,245,164],[17,320,201,397,131,480,157,554,191,654,248],[20,517,262,554,198],[18,540,328,645,366,832,456],[17,410,136,368,99,346,79]],
 bridges:[[242,428,283,484,37]],
 holes:[[481,299,56,36],[571,320,12],[414,276,13],[347,227,9],[431,247,11],[290,446,9,7],[392,407,7]],
 fire:[[238,169],[338,141],[440,172],[637,240],[169,301],[609,342],[430,386]],
 water:[[0,4,133,25,144,166,88,190],[214,224,268,214,348,267,354,375,283,417,246,341],[485,479,543,417,591,387,765,466,706,586,327,571,405,472],[56,423,202,473,172,507,0,569],[856,111,900,89,900,349,771,361]],
 points:[pt('soundW','西桥低音',107,323),pt('soundE','断桥高音',751,415),pt('seat','中央钟座',478,367),box(136,192),go(548,193,'下到钟机房'),lore('cut','凿掉的铭文',312,196,'这里有七个人的名字。那第八个，被谁一点点凿掉了？')],
 packs:[pack('start',320,445,'soldier','ray','bee'),pack('water',217,382,'scribe','bee','ray'),pack('sourceW',112,323,'siren','bee','mirror','moth'),pack('pass',394,335,'soldier','ray','moth'),pack('bridge',582,340,'bee','mirror','soldier'),pack('sourceE',751,418,'siren','bee','moth','ray'),pack('bells',519,255,'mirror','ray','soldier','soldier'),pack('treasure',88,212,'hound','bee','ray'),pack('top',406,139,'mirror','moth','soldier')]
})
add(13,'钟机房','ice',[341,526],{
 subtitle:'把断开的传动轴接回两座钟楼。校准时留意盗钟人。',
 floors:[[255,566,300,453,184,419,136,376,226,270,372,288,409,196,266,170,235,197,202,173,256,139,317,156,421,168,464,114,507,41,554,42,538,110,518,191,692,205,726,146,792,157,811,244,724,257,675,229,529,213,510,304,634,325,674,363,664,503,620,515,430,489,397,560]],
 ways:[[21,274,161,466,191,693,211],[20,435,305,503,149,519,75],[18,705,234,736,181,769,170],[26,215,323,111,351],[21,245,165,292,137],[17,737,207,793,234]],
 holes:[[546,414,43,32],[266,312,30,21],[482,311,21,16],[410,175,12]],
 fire:[[268,448],[357,263],[250,255],[679,325],[681,211],[284,148],[452,116],[420,489]],
 water:[[554,228,640,234,607,304,539,281],[305,193,378,203,357,246,293,241]],
 points:[pt('gear','主传动轴',362,352),pt('tuneL','校准西侧铜钟',274,152),pt('tuneR','校准东侧铜钟',741,182),box(624,457),go(523,80,'攀上钟庭')],
 packs:[pack('shaft',394,387,'anchor','soldier','soldier','moth'),pack('guard',249,367,'soldier','mirror','ray'),pack('find',566,354,'mirror','moth','mirror'),pack('main',454,249,'anchor','soldier','moth','ray'),pack('west',289,162,'mirror','mirror','moth'),pack('east',724,215,'mirror','mirror','moth'),pack('end',495,149,'soldier','ray','bee')]
})
add(3,'逆潮大殿','ice',[463,521],{
 subtitle:'先让潮线穿过金钟，再横向闪避。半血后小心折返的回波。',
 floors:[[393,561,383,470,359,433,314,393,311,325,334,223,354,163,431,160,482,218,511,284,565,421,558,497,544,561],[176,479,192,349,259,226,277,231,225,379,252,495],[531,199,575,248,655,335,697,427,645,463,585,367,569,302]],
 ways:[[23,415,505,479,384,467,298,391,185],[13,331,300,281,262,248,267],[16,479,253,532,228,549,241],[18,521,387,611,353],[13,321,471,295,452,316,412]],
 holes:[[512,279,10],[289,367,18],[579,312,21],[244,293,12]],
 // The broken arches in front (and one column) hide whoever walks behind them.
 covers:[[555,512,700,512,568,402,585,396,600,392,612,382,632,374,650,368,662,378,670,395,672,415,668,440,680,460,690,480,692,512,655,512,652,480,645,455,650,440,652,420,645,405,630,402,618,410,608,425,605,450,605,480,608,512,570,512,566,480,563,450,562,420],
  [555,333,600,333,568,262,578,250,592,255,593,300,590,320,596,333,560,334,562,318,566,300],
  [240,548,382,548,252,382,275,388,300,399,315,408,330,414,345,425,360,438,368,452,374,475,377,510,380,548,326,548,324,510,321,475,314,452,304,436,290,426,275,423,263,428,258,442,262,462,270,482,280,500,286,520,288,548,252,548,249,520,246,490,243,460,240,440,236,420,234,408,240,394]],
 fire:[[308,383],[521,268],[537,333],[240,222],[631,296],[720,393],[285,334],[557,470]],
 points:[boss(456,431),role('chime1','落潮钟',339,353),role('chime2','回汐钟',518,356),role('chime3','浮光钟',448,408)],
 center:[406,247],packs:[pack('curtain',423,361,'soldier','soldier','bee')]
})

// Black sun. The fracture, three altars, then the summit.
add(12,'龙骨裂隙','fire',[402,542],{
 subtitle:'石门上的三只眼都闭着。城墙深处有龙侍在运送光种。',
 dim:.94,
 floors:[[356,564,322,505,242,485,155,523,112,484,204,439,299,390,223,329,207,257,266,213,360,182,334,204,290,235,276,280,294,324,349,369,415,421,556,360,626,314,660,290,649,245,615,199,514,186,468,209,412,176,418,127,526,111,565,110,529,161,632,177,699,223,720,290,698,356,722,411,840,496,831,552,636,398,604,392,437,471,475,549]],
 ways:[[32,394,550,358,457,290,376,243,299,270,237,337,200],[28,321,450,395,461,607,354,659,361,687,273,639,200,504,161,442,148],[28,655,391,765,485],[20,615,351,476,278],[26,365,429,249,461,163,493],[27,453,168,427,146]],
 holes:[[653,269,22,18],[613,329,25,19],[385,400,18,17],[221,428,25,19]],
 fire:[[319,520],[426,479],[383,112],[435,94],[570,353],[694,201],[218,231]],
 water:[[339,231,412,230,452,298,500,339,449,391,345,345,305,281],[519,444,578,419,658,582,566,578],[523,222,630,242,582,291,535,258]],
 points:[pt('sunW','西侧光种',263,255),pt('sunE','东侧光种',687,299),role('eye','裂隙之眼',357,436),box(745,472),go(433,146,'进入日蚀长廊'),lore('dragon','无名旧骨',503,140,'头骨内侧刻着一道日历，每刻都指向同一个时辰。巨龙困在了某个早已过去的清晨。')],
 packs:[pack('stone',333,444,'acolyte','drake','moth'),pack('west',266,329,'drake','acolyte','hound'),pack('guardW',266,255,'wing','acolyte','moth','acolyte'),pack('cut',487,412,'hound','drake','acolyte'),pack('gate',597,385,'drake','drake','moth'),pack('guardE',682,295,'wing','drake','acolyte','acolyte'),pack('jaw',641,221,'acolyte','moth','drake'),pack('inner',481,178,'devour','acolyte','moth'),pack('stash',756,486,'drake','moth','drake')]
})
add(14,'日蚀长廊','fire',[701,538],{
 subtitle:'先找回火种。沿弧桥向西，塔下的日坛还在呼吸。',
 floors:[[678,570,571,508,485,507,382,545,277,552,160,480,108,420,128,333,225,263,229,219,184,168,95,157,33,124,32,76,194,52,244,73,224,143,284,221,249,286,163,346,163,406,221,465,324,508,480,457,567,457,633,480,713,492,753,499,804,565],[229,443,227,376,281,369,432,284,390,245,500,175,559,198,616,147,669,158,633,221,667,257,609,297,675,342,640,380,569,316,528,343,458,312,303,416]],
 ways:[[21,722,538,559,479,492,491,342,530,206,487,124,393,163,322,247,268,255,212,204,153,126,122],[21,266,410,371,350,446,308,531,260,600,213,632,163],[24,250,269,248,203,201,153],[14,143,405,264,405],[15,666,349,609,296],[25,103,110,53,74,69,41]],
 bridges:[[154,404,245,404,28]],
 holes:[[139,90,45,33]],
 fire:[[134,73,35,.55],[110,493],[407,240],[523,334],[660,261],[674,222],[548,162],[771,504]],
 water:[[182,219,191,276,112,337,79,261],[283,205,393,120,325,309,256,335],[380,406,454,367,558,393,488,441],[695,283,813,344,751,461,685,387]],
 points:[pt('disc','重启石盘',267,413),pt('altarW','西翼日坛',171,121),pt('altarN','北翼日坛',455,252),pt('altarE','东翼日坛',589,275),box(60,67),go(625,159,'推开王座大门')],
 packs:[pack('outer',569,487,'drake','acolyte','moth'),pack('ridge',374,525,'acolyte','moth','hound','acolyte'),pack('west',168,450,'drake','drake','acolyte'),pack('arch',222,285,'drake','moth','acolyte'),pack('sunW',205,153,'sunwing','acolyte','drake','moth'),pack('key',271,402,'devour','acolyte','moth'),pack('inner',384,339,'acolyte','acolyte','drake'),pack('sunE',536,257,'sunwing','drake','drake','acolyte','moth')]
})
add(7,'黑日王座','fire',[293,519],{
 subtitle:'钟楼的影子抵达王座。让第二个人走进光圈，别让一个人独自承受龙息。',
 dim:.96,
 floors:[[179,561,296,391,274,354,205,303,249,248,346,198,423,222,454,209,469,171,533,190,522,227,591,246,653,302,583,436,478,408,420,389,348,554]],
 ways:[[28,283,509,355,400,453,334,585,309],[21,254,286,307,318,358,354],[17,274,241,128,199,72,181],[18,595,369,730,393,811,428],[26,496,226,490,188]],
 holes:[[433,412,21,16],[252,316,11],[335,198,11],[574,235,17],[480,400,11]],
 fire:[[465,190],[529,177],[419,403],[583,241],[271,368],[722,336,41,.53],[119,377,47,.51]],
 water:[[0,264,66,278,152,428,119,478,41,394],[695,180,771,262,738,366,700,313],[417,470,575,473,689,541,492,597]],
 points:[boss(361,387),role('sun1','西部日坛',287,271),role('sun2','东部日坛',573,335),role('sun3','南部日坛',464,373)],
 center:[445,277],packs:[pack('curtain',365,368,'acolyte','acolyte','drake')]
})


/* Dungeon approaches and middle floors: clear every foe, beat the floor's
 * lieutenant, then the exit opens. */
const chief=(id,x,y,name,hp,...enemies)=>({...pack(id,x,y,...enemies),chief:{name,hp}})
add(20,'荆棘外洞','sun',[420,480],{
 subtitle:'根须在头顶交缠。洞里的东西闻到了你的血。',sweep:true,dim:.9,
 floors:[[200,140,300,110,420,120,520,160,600,230,660,300,700,360,680,430,600,470,500,480,400,500,300,480,230,430,260,360,230,300,180,240]],
 points:[go(300,140,'根隙深处')],
 packs:[pack('moss',330,410,'moss','moss','bee'),pack('pool',500,430,'hound','bee'),pack('root',380,300,'hound','moss','bee'),pack('bones',570,330,'hound','hound'),pack('vein',470,220,'bee','bee','moss'),pack('east',640,400,'spike','moss'),chief('fang',320,190,'荆牙狼王',4.5,'spike','hound','hound')]
})
add(21,'兽径','sun',[430,560],{
 subtitle:'鹿王的地盘到了。路上全是被拖行的痕迹。',sweep:true,dim:.92,
 floors:[[392,600,372,480,350,360,330,260,362,180,412,110,440,20,520,20,520,120,552,200,572,300,540,400,512,500,482,600]],
 points:[go(482,40,'兽王巢')],
 packs:[pack('low',450,470,'hound','hound','bee'),pack('brush',420,380,'moss','hound','bee'),pack('bend',470,300,'spike','hound'),pack('high',430,220,'hound','bee','bee'),chief('horn',476,130,'惊角鹿首',4.2,'wind','hound','moss')]
})
add(22,'禁书回廊','ice',[450,520],{
 subtitle:'书架倒成了墙。每面镜子里都有人在读书。',sweep:true,dim:.94,
 floors:[[220,120,400,110,560,120,700,160,760,260,740,380,700,470,600,520,450,540,300,520,200,470,160,380,180,260]],
 holes:[[245,200,24,70],[545,380,26,58],[465,372,15,32],[325,245,8],[670,285,9]],
 points:[go(450,128,'覆页阶梯')],
 packs:[pack('door',330,450,'scribe','moth'),pack('aisle',610,460,'mirror','scribe'),pack('west',330,340,'mirror','mirror','moth'),pack('east',650,350,'scribe','scribe','moth'),pack('shelf',380,200,'mirror','scribe','moth'),pack('lamp',630,220,'librarian','moth'),chief('warden',480,180,'典狱书灵',4.5,'librarian','scribe','mirror')]
})
add(23,'淹页阅览室','ice',[380,520],{
 subtitle:'水没过脚踝。漂着的书页上，字还在写。',sweep:true,
 floors:[[140,180,300,140,400,110,600,100,700,170,800,250,790,330,700,400,620,470,500,520,380,540,250,520,180,450,120,350,110,260]],
 holes:[[432,350,48,20],[345,460,40,28],[215,262,34,18],[752,285,14]],
 water:[[140,180,300,140,250,300,120,330]],
 points:[go(470,150,'藏书中庭')],
 packs:[pack('steps',250,400,'mirror','scribe'),pack('table',530,450,'scribe','scribe','moth'),pack('desk',300,320,'mirror','moth','mirror'),pack('lect',620,330,'librarian','scribe'),pack('shelf',700,230,'mirror','mirror','scribe'),pack('nook',210,210,'moth','scribe','mirror'),chief('drown',430,190,'溺页咏者',4.5,'siren','mirror','scribe')]
})
add(24,'潮钟前庭','sea',[420,520],{
 subtitle:'坠落的大钟还在响。潮水每涨一次，就有东西爬上岸。',sweep:true,
 floors:[[300,120,450,110,600,110,700,140,800,180,840,300,800,420,700,470,600,520,450,540,330,520,260,460,310,400,340,330,300,260,280,180]],
 holes:[[555,262,44,36],[642,262,13,28]],
 points:[go(780,200,'淹没的引水桥')],
 packs:[pack('quay',400,450,'soldier','soldier','moth'),pack('steps',560,450,'mirror','scribe','soldier'),pack('arch',380,330,'mirror','mirror','moth'),pack('wall',690,400,'soldier','scribe','scribe'),pack('hut',430,200,'anchor','soldier'),pack('tide',650,170,'siren','mirror'),pack('pier',770,320,'soldier','mirror','moth'),chief('rust',720,240,'锈锚监工',5,'anchor','soldier','soldier')]
})
add(25,'铸钟熔间','fire',[400,500],{
 subtitle:'炉火没熄过。新铸的钟里，有一口在敲自己。',sweep:true,
 floors:[[200,170,300,140,450,130,600,150,700,200,720,300,680,380,620,450,520,500,400,520,280,500,210,420,220,330,180,250]],
 fire:[[110,370,40,.6],[730,80,36,.55]],
 points:[go(450,150,'逆潮大殿')],
 packs:[pack('grate',300,420,'soldier','mirror','soldier'),pack('chain',550,430,'scribe','soldier','moth'),pack('mold',300,280,'mirror','mirror','scribe'),pack('gear',620,300,'anchor','soldier'),pack('core',450,330,'soldier','soldier','scribe'),pack('pipe',570,210,'siren','moth'),pack('bellows',330,200,'mirror','soldier','moth'),chief('smith',450,215,'熔钟匠',5,'devour','soldier','mirror')]
})
add(26,'龙冢','fire',[430,570],{
 subtitle:'古龙的骸骨横在路上。骨缝里还冒着热气。',sweep:true,
 floors:[[300,200,420,170,560,180,640,230,620,300,560,360,520,420,490,500,480,600,388,600,378,500,348,400,300,330,260,270]],
 points:[go(410,190,'龙骨裂隙')],
 packs:[pack('path',430,480,'acolyte','drake','moth'),pack('ribs',400,380,'drake','drake','acolyte'),pack('lava',530,330,'acolyte','acolyte','moth'),pack('skull',320,290,'devour','drake'),pack('spine',560,240,'drake','acolyte','acolyte'),chief('grave',460,240,'骨翼守墓者',5,'sunwing','drake','acolyte')]
})
add(27,'日殿前厅','fire',[450,540],{
 subtitle:'日纹在地上发烫。阶梯尽头，就是黑日王座。',sweep:true,
 floors:[[200,180,300,150,450,130,600,130,700,180,720,280,680,380,640,450,560,520,450,560,300,540,200,480,160,380,170,280]],
 ways:[[26,560,150,560,60]],
 holes:[[690,255,12]],
 points:[go(560,72,'黑日王座')],
 packs:[pack('gate',300,460,'acolyte','acolyte','drake'),pack('pyre',600,450,'drake','drake','moth'),pack('west',250,320,'acolyte','devour'),pack('east',650,330,'acolyte','drake','acolyte'),pack('wing',350,220,'sunwing','acolyte'),pack('altar',600,220,'drake','acolyte','moth'),pack('sun',450,400,'acolyte','acolyte','drake'),chief('priest',470,200,'黑日祭司',5,'siren','acolyte','drake')]
})

/* 失钟镇, a solo run of level 26. The same evening over and over: three doors
 * to knock on, the register in the town hall, and the watchman upstairs. */
add(41,'沉水长街','sea',[128,540],{
 subtitle:'家家亮着灯，锅里正冒热气。这顿晚饭，他们吃了很多年。',
 floors:[[14,596,34,556,100,512,190,470,218,438,262,402,284,372,322,350,350,330,352,306,322,282,297,262,293,218,308,214,350,238,395,262,425,278,470,282,503,266,532,246,556,220,582,200,600,182,612,150,640,118,668,96,700,78,706,56,764,52,772,84,744,112,724,140,690,170,664,200,640,226,618,250,600,270,592,300,602,325,632,352,668,368,700,392,750,425,800,458,832,482,818,496,762,482,700,456,650,432,622,414,602,386,580,370,545,374,512,390,484,398,452,384,436,402,420,424,396,440,372,464,342,480,318,500,312,520,290,524,270,530,252,560,246,596],
  [128,166,190,152,202,122,232,122,286,152,290,176,262,184,238,186,206,200,140,184]],
 ways:[[17,282,172,300,226]],
 holes:[[467,338,44,30]],
 fire:[[168,146,20,.5],[320,248,9,.2],[388,194,9,.2],[526,322,9,.2],[603,292,9,.2],[692,350,12,.25],[764,410,9,.2],[309,506,9,.2]],
 points:[pt('doorSmith','铁匠铺的门',196,168),pt('doorCloth','布店的门',589,198),pt('doorHome','潮生家的门',668,382),box(806,478),
  lore('townwell','广场上的井',430,372,'井水里映着一轮月亮。\n\n井沿上有人用指甲划道，划一晚，记一道。划到后来，整圈石头都划满了。'),
  // What it shows depends on who looks: src/moments.js.
  lore('window41','亮着的窗',236,448,'窗里亮着灯，桌上摆着一副空碗筷。'),
  go(740,72,'推开镇公所的门')],
 packs:[pack('low',210,520,'echoes','drowned','echoes'),pack('smith',240,160,'drowned','lantern','echoes'),pack('lane',338,262,'echoes','lantern','drowned'),pack('well',400,390,'drowned','echoes','lantern'),pack('cloth',610,214,'verger','echoes'),pack('home',640,378,'drowned','echoes','drowned'),pack('gate',690,120,'echoes','echoes','lantern')]
})
add(42,'镇公所','sea',[450,436],{
 subtitle:'长桌上摆满了饭菜。墙边挂着外套，外套的主人一个也不在。',
 floors:[[258,176,300,168,322,160,392,162,404,150,404,92,498,92,498,150,510,162,600,158,650,168,690,192,734,226,742,268,688,298,680,330,694,430,714,456,788,460,796,474,748,500,690,520,566,520,560,498,540,466,505,456,395,456,362,466,352,492,312,500,308,520,206,520,150,470,112,438,122,400,136,342,170,326,186,310,190,258,206,246,246,216]],
 fire:[[84,256,14,.35],[166,92,10,.25],[240,130,9,.25],[312,136,9,.25],[453,30,10,.3],[321,490,10,.3],[394,496,10,.3],[500,496,10,.3],[658,146,9,.25],[770,500,10,.3],[745,325,12,.25]],
 points:[pt('ledger','点名册',244,232),lore('supper','没动过的晚饭',676,392,'菜还是热的，筷子一双没动。\n\n每个位子前面都压着一张纸条，写的是同一句话：“等大家到齐了再吃。”'),go(450,104,'登上更楼')],
 packs:[pack('hall',450,330,'echoes','drowned','lantern'),pack('desk',300,240,'verger','echoes'),pack('coats',640,226,'echoes','echoes','drowned'),pack('table',622,420,'drowned','lantern','drowned'),pack('tide',240,430,'drowned','echoes','lantern'),
  {...chief('clerk',450,262,'昨日的书办',4.6,'verger','echoes','echoes'),held:true}]
})
add(43,'更楼','sea',[716,528],{
 subtitle:'五盏灯，一面锣。他把这一晚，敲了很多很多遍。',
 floors:[[164,300,182,260,216,226,262,196,312,177,362,165,408,160,412,178,520,178,524,160,576,166,632,181,682,206,716,236,740,272,744,312,728,346,700,374,668,396,700,432,744,480,790,540,800,560,716,592,690,592,650,540,610,488,576,440,556,446,520,458,466,464,400,458,350,447,300,430,250,408,206,380,172,346]],
 holes:[[440,474,9,7]],
 covers:[[426,478,456,478,436,480,435,424,421,420,408,408,402,388,404,368,412,354,402,345,418,340,418,316,434,312,442,338,462,342,456,360,461,384,456,404,450,416,450,480]],
 fire:[[174,250,20,.35],[318,104,14,.3],[592,114,14,.3],[726,246,20,.35],[430,386,20,.35]],
 bulbs:{lamp1:[176,248,34,196,306],lamp2:[318,104,24,324,190],lamp3:[592,112,24,590,190],lamp4:[727,246,34,690,320],lamp5:[430,386,36,430,424]},
 points:[boss(450,316),role('lamp1','西灯',200,302),role('lamp2','西北灯',326,196),role('lamp3','东北灯',590,196),role('lamp4','东灯',690,316),role('lamp5','南灯',392,418)],
 center:[450,248],packs:[pack('foyer',590,370,'echoes','echoes','lantern')]
})

// The way over to the islands shows once they are open.
if(!closed.has('P3'))zones[5].points.push(gate('isles','坠星群岛',736,107,40))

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
  zones[id]={...z,id,name:z.name+' · '+label,mood,dim,art:base,depth:d,base,points,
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
/** The duelling ground: the hall of the black sun, with only the middle terrace
 * open. No road leads here; src/duel.js brings the two heroes in and out. */
zones[30]={...zones[7],id:30,art:7,name:'黑日斗场',place:'竞技场',subtitle:'一对一  ·  属性平衡  ·  不能喝药',arena:true,party:false,index:0,next:undefined,
 spawn:[318,318],floors:[[240,305,327,212,436,234,528,254,588,276,636,306,584,430,470,412,292,350]],ways:[],holes:[],points:[],packs:[],center:undefined}
export const explored=(z,d)=>{const ids=exploreIds(z);return {got:ids.filter(i=>d.seen?.includes(i)).length,all:ids.length}}
