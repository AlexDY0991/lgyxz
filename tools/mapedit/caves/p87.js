// 沙漏地宫 · 二层: the floor of the glass
import {dress} from './dress.js'
import {CLOCK} from './p86.js'
export default {theta:0,wall:96,theme:CLOCK,
rooms:{B:[-520,-500,520,300,-24],A:[-280,660,280,1060,0],C:[-340,-980,340,-540,6],D:[-1220,-860,-380,-360,6],E:[380,-860,1220,-360,6],F:[-1220,-320,-560,300,-4],G:[560,-320,1220,300,-4],H:[-1200,340,-320,820,-8],I:[320,340,1200,820,-8],M:[-280,340,280,620,-12]},
doors:[[-80,620,80,660,'M','A','v',1],[-90,300,90,340,'B','M','v',1],[-320,420,-280,550,'H','M','u'],[280,420,320,550,'M','I','u'],[-960,300,-810,340,'F','H','v'],[810,300,960,340,'G','I','v'],[-960,-360,-810,-320,'D','F','v'],[810,-360,960,-320,'E','G','v'],[-380,-800,-340,-670,'D','C','u'],[340,-800,380,-670,'C','E','u'],[-80,-540,80,-500,'C','B','v',1],[-560,-120,-520,30,'F','B','u'],[520,-120,560,30,'B','G','u']],
at:{B:[0,10],A:[0,850,130,70]},holes:[[0,-790,6,96,96,40]],
marks:{up:[120,940,'A'],upName:[180,930,60],spawn:[0,820,'A'],king:[0,-60,'B'],chest:[1100,720,'I'],lore:[130,-700,'C']},
build(a){const {table,candle,lantern,rubble,cloth,buttress,crag,crate,barrel,jar,chest,stub,plank,heap,box,put,cyl,statue,shelf,hourglass,gear,grate,tube,rail,block,disc,M,T,rr}=a
 dress(a,{sand:.8,lamps:2,n:.4,skip:'BCA'})
 // up again: a stair in the south hall
 box(150,890,262,980,0,4,M.stone,M.floor);for(let i=0;i<6;i++)box(180+i*13,900,193+i*13,970,0,8+i*9,M.stone,M.floor);block(220,935,0,48,40,20);lantern(150,880,0);lantern(-230,720,0);lantern(230,720,0);lantern(-230,980,0);for(const u of[-240,240])statue(u,790,0);barrel(-250,860,0);crate(-250,900,0);crate(-248,926,0,14)
 // the glass itself, floor to ceiling
 for(let i=0;i<3;i++)put(cyl(118-i*12,9,56),i%2?M.brass:M.stone,0,10+i*8,-790);hourglass(0,-790,32,250,.55);for(const s of[-1,1]){hourglass(s*240,-880,6,120,.5);lantern(s*170,-620,6);lantern(s*300,-640,6);statue(s*290,-740,6)}for(const u of[-300,-150,150,300])buttress(u,-972,6,'u');heap(-60,-690,6,90,.3);heap(90,-880,6,110,.34)
 // the great floor: a dial of brass set in the stone, columns round it
 disc(0,-90,-23.4,270,270,M.top,1);{const g=(r,t)=>{const o=put(new T.TorusGeometry(r,t,8,90),M.brass,0,-22,-90,0,Math.PI/2)};g(262,4);g(206,3);g(60,3)}for(let i=0;i<12;i++){const t=i/12*6.283;put(new T.BoxGeometry(i%3?26:46,2.4,i%3?6:10),M.brass,Math.cos(t)*234,-22,-90+Math.sin(t)*234,-t)}put(new T.BoxGeometry(190,3,8),M.brass,70,-21,-130,.42);put(new T.BoxGeometry(120,3,10),M.brass,-40,-21,-60,-.6)
 for(const s of[-1,1]){for(const v of[-420,-210,0,210])stub(s*400,v,-24,v===0?50:110);for(const u of[180,320,470])buttress(s*u,-492,-24,'u');lantern(s*470,-330,-24);lantern(s*470,-160,-24);lantern(s*470,150,-24);lantern(s*230,250,-24);heap(s*440,260,-24,100,.32);heap(s*470,-460,-24,90,.36);gear(s*300,210,-23,46)}
 // halls either side
 for(const s of[-1,1]){const X=(u)=>s*u
  for(const u of[440,660,900,1180])buttress(X(u),-852,6,'u');for(const u of[560,780,1040])hourglass(X(u),-780,6,120,.5);gear(X(640),-560,7,84);gear(X(760),-480,7,44);table(X(1040),-560,6,'v');candle(X(1040),-562,6);lantern(X(900),-600,6)
  for(const u of[600,760,1040,1190])buttress(X(u),-312,-4,'u');for(const v of[-180,-20,140])hourglass(X(1140),v,-4,80,.4);gear(X(880),20,-3,110);gear(X(740),110,-3,50);statue(X(640),-250,-4);lantern(X(700),-60,-4)
  for(const u of[420,700,1160])buttress(X(u),348,-8,'u');for(const u of[520,780])for(const v of[520,690])table(X(u),v,-8,'v');candle(X(520),518,-8);candle(X(780),688,-8);shelf(X(560),356,-8,'u',110);gear(X(1030),560,-7,70);crag(X(400),760,-8,30,6)}
 chest(1140,690,-8);for(const s of[-1,1]){hourglass(s*200,420,-12,90,.6);lantern(s*120,580,-12)}grate(0,480,-12)
}}
