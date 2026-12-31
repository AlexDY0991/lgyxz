// 沉船底舱 · 一层: a great ship on its side of the reef, its deck torn off; holds either side of the walking deck
import {hull} from './dress.js'
export default {theta:22,wall:62,grid:10,thick:14,theme:{wood:1,out:'none',water:0x24474a},
// one long gangway from stern to bow, holds to port and starboard, the well flooded amidships
rooms:{A:[-1240,-150,-800,190,14],W:[-800,-70,980,90,0],B:[-760,-560,-250,-90,-10],C:[-230,-600,330,-90,-10],D:[350,-560,900,-90,-10],E:[-760,110,-330,520,-22],F:[-60,110,430,560,-22],G:[450,110,930,540,-22],H:[1000,-330,1290,300,10]},
doors:[[-800,-70,-800,90,'A','W','u'],[-560,-90,-440,-70,'B','W','v'],[0,-90,120,-70,'C','W','v'],[600,-90,720,-70,'D','W','v'],[-620,90,-500,110,'W','E','v'],[120,90,250,110,'W','F','v'],[640,90,760,110,'W','G','v'],[980,-50,1000,70,'W','H','u'],[-250,-420,-230,-300,'B','C','u'],[330,-420,350,-300,'C','D','u'],[430,300,450,420,'F','G','u']],
at:{},
// where the water stands through the floor
holes:[[-520,330,-22,84,46,0],[150,400,-22,104,52,0],[620,440,-22,112,56,0]],
marks:{up:[-1130,20,'A'],upName:[-1170,-20,60],spawn:[-1000,40,'A'],down:[1160,150,'H'],ford1a:[-430,440,'E'],ford1b:[20,430,'F'],ford2a:[-300,-470,'B'],ford2b:[-180,-520,'C'],sunk1:[830,430,'G'],sunk2:[-690,440,'E'],sunk3:[260,-500,'C'],chest:[1200,-250,'H'],lore:[-1010,-90,'A']},
build({box,put,barrel,crate,rubble,plank,lantern,candle,table,shelf,ladder,coil,sack,jar,rail,rr,R,M,T,cyl,tube,anchor,bucket,cloth,sinkhole,chest,beam,portal,disc}){
 hull({box,put,tube,R,rr,M,T})
 for(let u=-700;u<=900;u+=200){for(const v of[-78,100]){box(u-7,v-7,u+7,v+7,-60,96,M.wood,M.dark)}if(R()<.6)put(new T.BoxGeometry(11,11,rr(120,190)),M.wood,u,100,rr(-20,40),rr(-.1,.1),rr(-.1,.1))}
 // the hull is open to starboard amidships: a floor of water with broken planks
 for(let i=0;i<30;i++)plank(rr(-320,-80),rr(120,560),-60,rr(40,130),rr(7,12),rr(0,3));for(let i=0;i<10;i++)crate(rr(-300,-90),rr(140,680),-64,rr(18,30));for(let i=0;i<9;i++)barrel(rr(-700,700),rr(600,760),-66,1,rr(0,3))
 // way up, the stern cabin
 portal(-1150,-128,14,30,60,M.wood);lantern(-1090,-120,14);lantern(-1210,-115,14);table(-960,-100,14,'u');candle(-960,-102,14);shelf(-900,-134,14,'u',90);coil(-860,150,14);crate(-1200,150,14,22);crate(-1175,160,14);barrel(-840,-120,14);ladder(-1030,-130,14)
 // rope and sail store, galley, cargo
 for(let i=0;i<8;i++)coil(rr(-740,-560),rr(-540,-470),-10,rr(9,16));cloth(-480,-556,-10,'u',90,40);for(let i=0;i<9;i++)sack(rr(-460,-300),rr(-545,-505),-10);barrel(-735,-300,-10);barrel(-735,-270,-10);crate(-730,-230,-10,24);lantern(-420,-330,-10);lantern(-650,-190,-10)
 box(-170,-590,20,-545,-10,34,M.stone,M.stone);for(const u of[-130,-75,-20]){box(u-16,-546,u+16,-540,-4,18,M.flame,M.flame);put(cyl(15,8,16),M.iron,u,38,-567)}table(150,-300,-10,'u');table(150,-250,-10,'u');shelf(240,-590,-10,'u',110);candle(150,-300,-10);jar(60,-570,-10);jar(78,-562,-10,6);barrel(300,-560,-10);barrel(300,-530,-10);bucket(20,-520,-10);lantern(-60,-260,-10)
 for(let i=0;i<16;i++)crate(rr(740,880),rr(-545,-420),-10+(i>11?17:0),rr(18,30));for(let i=0;i<8;i++)barrel(380+i*24,-540,-10,i%3===2,.4);sack(560,-540,-10);sack(585,-535,-10);lantern(620,-330,-10);lantern(830,-200,-10);rubble(420,-150,-10,6,30,M.wood)
 // starboard: lower and wet
 for(let i=0;i<9;i++)crate(rr(-740,-640),rr(320,500),-22,rr(16,28));for(let i=0;i<6;i++)barrel(rr(-560,-380),rr(470,505),-22,i%2,.6);disc(-520,330,-22,90,54,M.water,1.4);lantern(-420,180,-22);plank(-450,400,-22,120,10,.4)
 anchor(330,480,-22,1.5,.5);for(let i=0;i<9;i++)put(new T.TorusGeometry(8,2,6,12),M.iron,260-i*15,-19,470-(i%3)*8,rr(0,3),Math.PI/2);disc(150,400,-22,110,60,M.water,1.4);barrel(-30,160,-22);barrel(-30,185,-22);crate(-25,530,-22,24);lantern(380,160,-22);beam(60,530,-22,120);beam(90,520,-22,90)
 for(let i=0;i<7;i++)crate(rr(860,915),rr(130,250),-22,rr(18,28));disc(620,440,-22,120,64,M.water,1.4);lantern(560,170,-22);for(let i=0;i<7;i++)jar(rr(470,520),rr(490,530),-22,rr(6,10));plank(700,380,-22,150,10,-.3);beam(850,500,-22,110)
 // the bow store and the hatch down
 sinkhole(1160,210,10,40,30);chest(1210,-280,10);lantern(1060,-270,10);lantern(1080,200,10);coil(1040,-200,10,14);crate(1260,-180,10,24);crate(1262,-150,10);barrel(1265,60,10);shelf(1130,-316,10,'u',90);rubble(1030,270,10,5,18,M.wood)
 for(const [u,v] of[[-600,0],[-250,-20],[-20,30],[330,-10],[560,30],[850,0]]){plank(u,v,0,rr(60,110),8,rr(-.4,.4))}lantern(-700,-50,0);lantern(-330,70,0);lantern(270,-52,0);lantern(520,72,0);lantern(900,-52,0);coil(-120,64,0);barrel(420,-50,0);crate(-180,-48,0)
 rail(-320,86,-80,86,0)
}}
