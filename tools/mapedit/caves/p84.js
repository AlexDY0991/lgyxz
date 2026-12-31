// 埋城地下 · 二层: the bath house, the stage, the shops
import {dress,doorsAt} from './dress.js'
import {SAND} from './p83.js'
const D=[[1010,-506,0],[-80,-906,6],[340,-906,6],[940,-446,0],[-920,186,-10]]
export default {theta:28,wall:88,theme:{...SAND,water:0x3f5a56},D,
rooms:{B:[-620,-920,140,-560,6],C:[180,-920,720,-560,6],E:[760,-860,1040,-500,0],D:[-560,-520,300,60,-6],F:[340,-520,1140,-40,0],G:[-1180,-520,-600,120,0],A:[580,0,1180,500,10],H:[-1160,160,-560,520,-10],I:[-520,100,20,640,-14],J:[60,100,540,640,-10],K:[-520,680,20,1080,-22],L:[60,680,500,960,-16]},
doors:[[140,-800,180,-660,'B','C','u'],[720,-740,760,-610,'C','E','u'],[-300,-560,-150,-520,'B','D','v',1],[400,-560,550,-520,'C','F','v'],[820,-500,960,-460,'E','F','v'],[300,-300,340,-150,'D','F','u'],[-600,-300,-560,-160,'G','D','u'],[-940,120,-800,160,'G','H','v'],[-560,300,-520,440,'H','I','u'],[-320,60,-170,100,'D','I','v',1],[100,60,240,100,'D','J','v'],[700,-40,850,0,'F','A','v'],[540,200,580,340,'J','A','u'],[20,280,60,420,'I','J','u'],[-300,640,-160,680,'I','K','v'],[200,640,340,680,'J','L','v'],[20,760,60,890,'K','L','u']],
at:{D:[-120,-40],B:[-240,-640,170,50]},
holes:[[-140,-300,-6,190,92,0]],
marks:{up:[960,90,'A'],upName:[960,24,84],spawn:[820,240,'A'],down:[-1070,430,'H'],chest:[1080,-160,'F'],lore:[-400,-130,'D'],...doorsAt(D)},
build(a){const {table,candle,lantern,rubble,portal,sinkhole,cloth,buttress,crag,crate,barrel,jar,chest,stub,plank,doorset,block,heap,sack,box,put,cyl,beam,shelf,ladder,coil,cart,grate,M,T,rr}=a
 dress(a,{sand:1,lamps:2,n:.7});for(const [u,v,y] of D)doorset(u,v,y,26,58)
 portal(960,12,10,40,72,M.wall);lantern(890,40,10);lantern(1030,40,10);sinkhole(-1070,360,-10,42,32);lantern(-1000,400,-10)
 // the bath: a sunken pool, stone lip and columns round it
 box(-340,-400,60,-200,-6,2,M.stone,M.stone);box(-324,-386,44,-214,-6,2.6,M.wall,M.floor);box(-316,-380,36,-220,-6,3.2,M.water,M.water);for(const u of[-420,140])for(const v of[-430,-300,-170])stub(u,v,-6,v===-300?30:84);for(const u of[-500,-60,240])buttress(u,-512,-6,'u');for(let i=0;i<5;i++)jar(-520+i*18,-480,-6,rr(6,9));table(220,-420,-6,'v');cloth(-110,-516,-6,'u');cloth(100,-516,-6,'u');shelf(-380,-504,-6,'u',90)
 // the stage: boards on trestles, torn curtains
 box(-560,-890,-190,-760,6,34,M.wood,M.wood);block(-470,-830,6,90,70,30);block(-285,-830,6,90,70,30);for(const u of[-560,-190])box(u-5,-770,u+5,-760,34,96,M.wood);put(new T.BoxGeometry(380,4,4),M.wood,-375,96,-765);put(new T.BoxGeometry(70,62,3),M.cloth,-520,64,-765);put(new T.BoxGeometry(56,62,3),M.cloth,-226,64,-765);for(let i=0;i<5;i++)for(let j=0;j<2;j++)box(-510+i*62,-690+j*50,-470+i*62,-680+j*50,6,16,M.wood,M.wood);candle(-90,-700,6)
 const stall=(u,v,y,w=84,d=52)=>{for(const x of[-1,1])for(const z of[-1,1])box(u+x*w/2-3,v+z*d/2-3,u+x*w/2+3,v+z*d/2+3,y,y+(z<0?58:46),M.wood);put(new T.BoxGeometry(w+14,2,d+18),M.cloth,u,y+54,v,0,.22);box(u-w/2,v+d/2-12,u+w/2,v+d/2+4,y,y+20,M.wood,M.wood);for(let i=0;i<4;i++)jar(u-w/2+12+i*18,v+d/2-4,y+18,rr(4,6));sack(u-w/2-14,v+d/2,y);crate(u+w/2+12,v+d/2-6,y,14);block(u,v+4,y,w*.52,d*.5,16)}
 for(const u of[220,460,680])buttress(u,-912,6,'u');stall(560,-850,6);table(320,-720,6,'u');table(560,-700,6,'v');candle(320,-722,6);for(let i=0;i<6;i++)barrel(640+(i%2)*28,-660+Math.floor(i/2)*28,6)
 table(900,-680,0,'u');candle(900,-682,0);shelf(860,-844,0,'u',90);for(let i=0;i<6;i++)jar(rr(960,1020),rr(-830,-790),0,rr(7,11))
 for(const u of[380,640,1100])buttress(u,-512,0,'u');stall(440,-450,0);stall(740,-450,0);stall(560,-110,0);chest(1100,-200,0);block(760,-250,0,30,30,14);put(cyl(30,14,24),M.stone,760,7,-250);put(cyl(22,14.6,20),M.dark,760,7.4,-250);cart(960,-180,0,.5,1)
 for(const u of[-1120,-900,-680])buttress(u,-512,0,'u');for(const u of[-1040,-800])shelf(u,-504,0,'u',90);for(const [u,v] of[[-1040,-300],[-880,-300],[-1040,-120],[-880,-120],[-740,20]])table(u,v,0,'v');candle(-1040,-302,0);candle(-880,-122,0);shelf(-1164,-240,0,'v',160)
 for(const u of[640,1120])buttress(u,8,10,'u');table(1040,320,10,'u');candle(1040,318,10);stall(660,430,10);shelf(1090,20,10,'u',80)
 for(const u of[-1120,-640])buttress(u,168,-10,'u');table(-760,380,-10,'u');candle(-760,378,-10)
 for(const u of[-480,-80])buttress(u,108,-14,'u');stall(-440,200,-14);for(const u of[-360,-180])for(const v of[380,500])table(u,v,-14,'v');candle(-360,378,-14);grate(-60,560,-14)
 for(const u of[300,500])buttress(u,108,-10,'u');stall(420,170,-10);stall(120,560,-10);cart(380,480,-10,1,0);rubble(480,580,-10,30,60)
 for(const u of[-480,-100])buttress(u,688,-22,'u');for(let i=0;i<8;i++)jar(rr(-500,-420),rr(980,1040),-22,rr(8,13));table(-240,880,-22,'u');candle(-240,878,-22);shelf(-420,696,-22,'u',90)
 stall(440,730,-16);crate(100,930,-16,24);beam(260,860,-16,110);table(240,800,-16,'u')
}}
