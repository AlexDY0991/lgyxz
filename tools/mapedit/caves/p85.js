// 埋城地下 · 三层: the lord's house, its court in the middle
import {dress,doorsAt} from './dress.js'
import {SAND} from './p83.js'
const D=[[-480,-886,10],[760,-846,10],[680,174,-16],[-400,374,-10],[390,374,-16]]
export default {theta:24,wall:94,theme:{...SAND,stone:[[176,152,118],[150,126,94],[158,134,100],'#54422e'],flag:[18,18,40]},D,
rooms:{D:[-420,-380,500,320,-10],A:[-1200,-600,-660,-160,0],B:[-620,-900,-60,-420,10],C:[-20,-1000,540,-420,10],E:[580,-860,1020,-420,10],F:[540,-380,1120,120,0],G:[-1100,-120,-460,320,-6],H:[-820,360,-260,860,-10],I:[-220,360,500,860,-16],J:[540,160,1120,700,-16]},
doors:[[-660,-560,-620,-440,'A','B','u'],[-60,-800,-20,-670,'B','C','u'],[540,-760,580,-630,'C','E','u'],[720,-420,860,-380,'E','F','v'],[800,120,940,160,'F','J','v'],[500,480,540,610,'I','J','u'],[-260,560,-220,690,'H','I','u'],[-720,320,-580,360,'G','H','v'],[-980,-160,-840,-120,'A','G','v'],[-460,40,-420,180,'G','D','u'],[500,-180,540,-40,'D','F','u'],[60,320,220,360,'D','I','v',1],[300,-420,440,-380,'C','D','v',1],[-380,-420,-240,-380,'B','D','v',1]],
at:{D:[40,30]},
holes:[[40,-300,-10,150,40,20]],
marks:{up:[-1000,-500,'A'],upName:[-1000,-570,80],spawn:[-880,-380,'A'],king:[40,-60,'D'],chest:[960,-500,'E'],lore:[-160,-210,'D'],...doorsAt(D)},
build(a){const {table,candle,lantern,rubble,portal,cloth,buttress,crag,crate,barrel,jar,chest,stub,plank,doorset,heap,sack,box,put,cyl,statue,shelf,ladder,coil,cart,tomb,col,block,M,T,rr}=a
 dress(a,{sand:1,lamps:2,n:.6,skip:'D'});for(const [u,v,y] of D)doorset(u,v,y,28,60)
 portal(-1000,-586,0,40,74,M.wall);lantern(-1070,-560,0);lantern(-930,-560,0)
 // the court: a colonnade on three sides, the porch where the tax is taken, a dry fountain sunk in sand
 for(const u of[-340,-180,260,420])stub(u,-250,-10,92);for(const v of[-110,40,190]){stub(-340,v,-10,92);stub(420,v,-10,v===40?40:92)}for(const u of[-180,-20])stub(u,250,-10,92)
 for(let i=0;i<3;i++)box(-100+i*14,-372,180-i*14,-262-i*16,-10+i*8,-2+i*8,M.stone,M.floor);box(0,-356,80,-322,14,58,M.wood,M.wood);box(-6,-362,86,-352,14,100,M.wood,M.dark);for(const s of[-1,1]){lantern(40+s*110,-290,-10);put(new T.BoxGeometry(28,96,3),M.cloth,40+s*100,58,-374)}
 put(cyl(74,16,36),M.stone,120,-2,110);put(cyl(62,17,36),M.sand,120,-1.6,110);put(cyl(10,44,12),M.stone,120,20,110);put(cyl(26,6,20,20),M.stone,120,44,110);block(120,110,-10,72,72,16)
 for(let i=0;i<7;i++)chest(-250+(i%4)*34,-200+Math.floor(i/4)*34,-10);for(let i=0;i<14;i++)sack(rr(-280,-130),rr(-170,-110),-10);table(-90,-150,-10,'u');candle(-90,-152,-10);heap(330,240,-10,110,.3);heap(-380,-330,-10,80,.34);heap(-100,300,-10,70,.3);heap(480,-300,-10,70,.34);for(const [u,v] of[[-380,-60],[460,-200],[-380,280],[300,290]])lantern(u,v,-10);rubble(240,-120,-10,30,90)
 cart(-960,-300,0,.4,1);cart(-820,-240,0,-.3,0);for(const u of[-1160,-820])buttress(u,-592,0,'u');for(let i=0;i<8;i++)crate(rr(-1180,-1110),rr(-420,-250),0,rr(18,28))
 for(const u of[-580,-340,-120])buttress(u,-892,10,'u');shelf(-240,-884,10,'u',100);table(-420,-660,10,'v');table(-260,-600,10,'u');candle(-420,-662,10);candle(-260,-602,10);cloth(-160,-896,10,'u')
 for(const u of[20,180,340,500])buttress(u,-992,10,'u');box(120,-920,400,-820,10,24,M.wood,M.wood);box(150,-900,370,-840,24,30,M.cloth,M.cloth);block(260,-860,10,140,50,10);table(100,-660,10,'v');table(420,-640,10,'v');table(260,-700,10,'u');candle(260,-702,10);cloth(100,-996,10,'u',40,64);cloth(420,-996,10,'u',40,64);for(let i=0;i<5;i++)jar(480+rr(-10,30),-940+i*22,10,rr(8,12))
 for(const u of[620,900])buttress(u,-852,10,'u');chest(960,-560,10);shelf(880,-844,10,'u',90);table(780,-640,10,'u');candle(780,-642,10);for(let i=0;i<9;i++)jar(rr(600,660),rr(-660,-560),10,rr(8,13))
 for(const u of[600,960,1090])buttress(u,-372,0,'u');put(cyl(30,14,24),M.stone,900,7,-160);put(cyl(22,14.6,20),M.dark,900,7.4,-160);block(900,-160,0,30,30,14);for(const u of[620,1040])statue(u,-330,0);for(const [u,v] of[[1060,-240],[1060,-120],[1060,0]])table(u,v,0,'v');crag(700,20,0,30,6)
 for(const u of[-1060,-760,-500])buttress(u,-112,-6,'u');for(const v of[-20,110,230])table(-980,v,-6,'u');table(-700,60,-6,'v');table(-700,200,-6,'v');candle(-980,-22,-6);candle(-700,198,-6);shelf(-660,-104,-6,'u',90)
 for(const u of[-780,-300])buttress(u,368,-10,'u');for(let i=0;i<10;i++)barrel(-790+(i%5)*28,440+(i>4?28:0),-10,i>7,.4);shelf(-500,376,-10,'u',90);table(-520,640,-10,'u');candle(-520,638,-10);for(let i=0;i<8;i++)sack(rr(-340,-290),rr(740,820),-10)
 for(const u of[-180,20,260])buttress(u,368,-16,'u');for(const [u,v] of[[-120,520],[-120,700],[180,560],[360,700]])tomb(u,v,-16,'v');heap(200,780,-16,120,.32);table(20,620,-16,'v');candle(20,618,-16);crag(420,560,-16,30,6)
 for(const u of[580,1090])buttress(u,168,-16,'u');shelf(860,176,-16,'u',100);for(const v of[330,470])for(const u of[760,960])shelf(u,v,-16,'u',130);table(820,600,-16,'u');candle(820,598,-16);for(let i=0;i<6;i++)crate(rr(1040,1100),rr(560,660),-16,rr(18,28))
}}
