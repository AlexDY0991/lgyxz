// 埋城地下 · 一层: streets under the sand
import {dress,doorsAt} from './dress.js'
export const SAND={stone:[[172,150,116],[158,137,104],[148,126,95],'#5a4833'],flag:[16,14,34],rock:0xa8906a,rock2:0xb59c74,smooth:1,vary:12}
const D=[[-260,-866,4],[760,-866,0],[1060,-346,-6],[-1040,-86,-6],[-420,664,-16]]
export default {theta:30,wall:88,theme:SAND,D,
rooms:{A:[-1120,-560,-620,-140,10],B:[-580,-880,480,-600,4],C:[520,-880,960,-400,0],D:[-580,-560,480,20,0],E:[520,-360,1120,60,-6],F:[-1160,-100,-620,380,-6],G:[-580,60,-40,600,-10],H:[0,60,560,600,-10],I:[600,100,1180,600,-18],J:[-580,640,-40,1040,-16],K:[0,640,460,920,-16]},
doors:[[-620,-500,-580,-360,'A','D','u'],[480,-800,520,-660,'B','C','u'],[-420,-600,-260,-560,'B','D','v',1],[180,-600,340,-560,'B','D','v',1],[640,-400,790,-360,'C','E','v'],[480,-240,520,-90,'D','E','u'],[-960,-140,-820,-100,'A','F','v'],[-620,120,-580,260,'F','G','u'],[-380,20,-230,60,'D','G','v',1],[140,20,290,60,'D','H','v',1],[-40,300,0,440,'G','H','u'],[560,320,600,460,'H','I','u'],[800,60,950,100,'E','I','v'],[-400,600,-250,640,'G','J','v'],[180,600,320,640,'H','K','v'],[-40,740,0,860,'J','K','u']],
at:{D:[-50,-230]},
marks:{up:[-940,-460,'A'],upName:[-940,-530,84],spawn:[-820,-320,'A'],down:[1080,500,'I'],chest:[900,-480,'C'],lore:[100,-520,'D'],...doorsAt(D)},
build(a){const {table,candle,lantern,rubble,portal,sinkhole,cloth,buttress,crag,crate,barrel,jar,chest,stub,plank,doorset,block,heap,sack,box,put,cyl,beam,shelf,ladder,coil,cart,M,T,rr}=a
 dress(a,{sand:1,lamps:2,n:.7});for(const [u,v,y] of D)doorset(u,v,y,26,58)
 portal(-940,-546,10,40,72,M.wall);lantern(-1010,-520,10);lantern(-870,-520,10);sinkhole(1080,430,-18,42,32);lantern(1010,470,-18)
 const stall=(u,v,y,w=84,d=52)=>{for(const x of[-1,1])for(const z of[-1,1])box(u+x*w/2-3,v+z*d/2-3,u+x*w/2+3,v+z*d/2+3,y,y+(z<0?58:46),M.wood);const o=put(new T.BoxGeometry(w+14,2,d+18),M.cloth,u,y+54,v,0,.22);box(u-w/2,v+d/2-12,u+w/2,v+d/2+4,y,y+20,M.wood,M.wood);for(let i=0;i<4;i++)jar(u-w/2+12+i*18,v+d/2-4,y+18,rr(4,6));sack(u-w/2-14,v+d/2,y);crate(u+w/2+12,v+d/2-6,y,14);block(u,v+4,y,w*.52,d*.5,16)}
 const well=(u,v,y)=>{put(cyl(30,14,24),M.stone,u,y+7,v);put(cyl(22,14.6,20),M.dark,u,y+7.4,v);for(const s of[-1,1])box(u+s*30-3,v-3,u+s*30+3,v+3,y,y+54,M.wood);put(cyl(3,66,8),M.wood,u,y+52,v,0,0,Math.PI/2);block(u,v,y,32,28,20)}
 // the square: a well, stalls along the north side, a banner over the way
 well(-60,-270,0);for(const u of[-500,-190,-20,130,400])stall(u,-500,0);for(const u of[-480,60,420])stall(u,-40,0);for(const u of[-540,-120,90,440])buttress(u,-552,0,'u');rubble(300,-160,0,30,70);cart(-300,-120,0,.4,0)
 for(const u of[-540,-400,-90,120,420])buttress(u,-872,4,'u');stall(-480,-820,4);stall(60,-820,4);stall(300,-820,4);table(-150,-700,4,'u');cloth(-20,-876,4,'u');cloth(200,-876,4,'u');jar(-340,-850,4,9);jar(-320,-846,4,8)
 for(const u of[560,900])buttress(u,-872,0,'u');chest(900,-520,0);shelf(640,-864,0,'u',90);table(700,-640,0,'v');table(820,-560,0,'u');candle(700,-642,0);crate(560,-460,0,24);for(let i=0;i<7;i++)jar(rr(840,940),rr(-840,-800),0,rr(7,11))
 for(const u of[560,900])buttress(u,-352,-6,'u');stall(620,-290,-6);stall(980,-60,-6);crag(560,10,-6,26,5);for(let i=0;i<6;i++)barrel(860+(i%3)*28,-320+(i>2?26:0),-6,i===5,.4)
 for(const u of[-1120,-940,-700])buttress(u,-92,-6,'u');table(-880,120,-6,'u');table(-760,240,-6,'v');candle(-880,118,-6);shelf(-1144,180,-6,'v',160);stall(-960,280,-6)
 table(-900,-240,10,'u');candle(-900,-242,10);cart(-700,-220,10,1,1)
 for(const u of[-540,-180])buttress(u,68,-10,'u');block(-300,330,-10,58,58,4);put(cyl(60,10,30),M.stone,-300,-5,330);put(cyl(50,11,30),M.dark,-300,-4.6,330);for(let i=0;i<5;i++)jar(-220+i*16,520,-10,rr(7,10));stall(-480,500,-10);stub(-160,180,-10,40);stub(-440,200,-10,66)
 for(const u of[60,380,520])buttress(u,68,-10,'u');stall(80,130,-10);stall(440,130,-10);stall(420,480,-10);cart(200,440,-10,.7,0);rubble(80,540,-10,30,60)
 for(const u of[640,1100])buttress(u,108,-18,'u');shelf(720,118,-18,'u',90);table(760,320,-18,'u');candle(760,318,-18);crag(1130,180,-18,30,6);for(let i=0;i<7;i++)crate(rr(640,720),rr(520,570),-18,rr(16,26))
 for(const u of[-540,-200])buttress(u,648,-16,'u');table(-240,820,-16,'v');table(-460,860,-16,'u');candle(-240,818,-16);for(let i=0;i<6;i++)barrel(-560+i*27,1000,-16,i===3)
 stall(80,700,-16);stall(380,720,-16);beam(260,860,-16,120);beam(290,850,-16,90);ladder(420,660,-16)
}}
