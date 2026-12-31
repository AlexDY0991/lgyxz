// 修院地窖 · 三层: the back hall and the seated stone
import {dress,figures} from './dress.js'
const F=[[-1140,-320,0],[-560,-860,12],[640,-420,0],[1060,-420,0]]
export default {theta:30,wall:86,F,
rooms:{D:[-420,-460,520,300,-24],A:[-1140,180,-640,560,0],B:[-1180,-400,-480,120,0],C:[-700,-900,-160,-460,12],E:[-120,-1080,440,-520,12],G:[580,-460,1160,40,0],F:[480,-860,960,-520,12],H:[580,100,1160,580,-12],I:[0,360,540,860,-12],J:[-600,360,-40,900,-12],K:[-560,940,-60,1160,-20]},
doors:[[-940,120,-800,180,'B','A','v'],[-640,400,-600,530,'A','J','u'],[-660,-460,-520,-400,'C','B','v'],[-160,-820,-120,-680,'C','E','u'],[440,-780,480,-640,'E','F','u'],[700,-520,840,-460,'F','G','v'],[760,40,900,100,'G','H','v'],[540,420,580,550,'I','H','u'],[-40,520,0,660,'J','I','u'],[-380,900,-240,940,'J','K','v'],[300,-520,440,-460,'E','D','v',1],[-480,-180,-420,-40,'B','D','u'],[520,-160,580,-20,'D','G','u'],[200,300,350,360,'D','I','v',1]],
at:{D:[60,60]},
marks:{up:[-1000,280,'A'],upName:[-1000,214,76],spawn:[-880,380,'A'],king:[40,40,'D'],chest:[-150,1090,'K'],lore:[150,-190,'D'],...figures(F)},
holes:[[-20,-320,-24,110,80,30],[700,285,-12,36,26,20],[800,380,-12,20,16,16]],
build(a){const {shelf,table,candle,lantern,rubble,statue,portal,cloth,buttress,crag,crate,barrel,jar,chest,stub,plank,tomb,box,put,cyl,grate,block,M,T,rr}=a
 dress(a,{lamps:2,n:.8});for(const [u,v,y] of F)statue(u,v,y)
 portal(-1000,200,0,40,72,M.wall);lantern(-1070,220,0);lantern(-930,220,0)
 // the seated figure without a head, on three steps
 for(let i=0;i<3;i++)box(-130+i*16,-446,90-i*16,-236-i*18,-24+i*9,-15+i*9,M.stone,M.floor);box(-78,-420,38,-330,3,40,M.pale,M.pale);put(cyl(52,92,18,34),M.pale,-20,82,-384);for(const s of[-1,1]){put(new T.SphereGeometry(24,14,10),M.pale,-20+s*44,112,-380);put(cyl(13,66,12),M.pale,-20+s*52,78,-364,0,.35,0);put(cyl(17,70,12),M.pale,-20+s*24,48,-322,0,Math.PI/2);box(-20+s*24-14,-296,-20+s*24+14,-268,3,46,M.pale,M.pale)}put(cyl(15,8,14),M.stone,-20,131,-384)
 for(let i=0;i<14;i++)candle(rr(-150,110),rr(-232,-206),-24);for(const u of[-380,-230,200,480])buttress(u,-452,-24,'u');for(const u of[-380,-160,80,460])buttress(u,290,-24,'u');for(const u of[-290,390])for(const v of[-260,-60,140])stub(u,v,-24,v===-60?34:86);grate(60,150,-24);cloth(-300,-456,-24,'u',36,60);cloth(130,-456,-24,'u',36,60);rubble(430,200,-24,40,80);for(const v of[-60,30,120])for(const u of[-140,180])plank(u,v,-24,110,14,0)
 // side chapels, tombs, the mason's shop
 for(let v=-320;v<=50;v+=92)tomb(-560,v,0,'u');for(const u of[-1060,-960,-860])tomb(u,-60,0,'v');for(const u of[-1040,-900,-760])tomb(u,-280,0,'v');candle(-1000,-180,0);stub(-700,-180,0,60)
 table(-760,480,0,'u');candle(-760,478,0);shelf(-720,196,0,'u',100);crate(-1100,520,0,24)
 for(const u of[-640,-480,-380,-280])shelf(u,-884,12,'u',84);for(const u of[-560,-420,-280])table(u,-640,12,'v');candle(-420,-642,12);crag(-220,-520,12,30,6)
 for(let u=-60;u<=400;u+=92)tomb(u,-980,12,'v');for(const u of[-40,60,240])tomb(u,-800,12,'v');lantern(160,-660,12);for(const u of[0,180,380])buttress(u,-1070,12,'u');cloth(90,-1076,12,'u')
 for(const u of[540,640,740,840])shelf(u,-844,12,'u',84);table(620,-660,12,'u');table(860,-660,12,'v');candle(620,-662,12);barrel(920,-570,12)
 // blocks and half-cut figures
 for(const [u,v] of[[940,-300],[1060,-200],[700,-220]]){box(u-34,v-22,u+34,v+22,0,rr(30,50),M.pale,M.pale);block(u,v,0,34,22,30)}put(cyl(16,60,12,10),M.pale,820,30,-330);block(820,-330,0,16,16,30);statue(1080,-60,0);rubble(980,-240,0,40,110,M.pale);plank(760,-90,0,120,12,.4);table(1000,-20,0,'u');candle(1000,-22,0)
 for(let v=200;v<=520;v+=92)tomb(1080,v,-12,'u');for(let v=240;v<=520;v+=92)tomb(940,v,-12,'u');for(const u of[660,1000])buttress(u,108,-12,'u');crag(640,520,-12,34,6)
 for(const u of[80,460])buttress(u,368,-12,'u');for(const [u,v] of[[130,540],[270,540],[410,540],[130,700],[270,700],[410,700]])table(u,v,-12,'v');candle(130,538,-12);candle(410,698,-12);shelf(100,376,-12,'u',90)
 for(let i=0;i<9;i++)barrel(-560+(i%5)*28,400+(i>4?28:0),-12,i===8,.5);for(const v of[560,680])for(const u of[-420,-220])shelf(u,v,-12,'u',130);table(-300,810,-12,'u');candle(-300,808,-12);jar(-90,860,-12)
 chest(-140,1060,-20);candle(-170,1050,-20);for(let u=-500;u<-200;u+=70)tomb(u,1090,-20,'v')
}}
