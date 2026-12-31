// 沙漏地宫 · 一层: under the hourglasses
import {dress} from './dress.js'
export const CLOCK={stone:[[104,99,96],[88,84,83],[112,105,97],'#33302f'],flag:[20,20,44],rock:0x4b4644,rock2:0x6d655c,vary:11}
export default {theta:14,wall:92,theme:CLOCK,
rooms:{D:[-420,-440,440,340,-10],A:[-1080,380,-620,800,0],B:[-1180,-160,-460,340,6],C:[-1160,-800,-460,-200,12],E:[-420,-940,440,-480,12],F:[480,-960,1080,-480,12],G:[480,-440,1180,60,0],H:[480,100,1180,560,-12],I:[-580,380,0,880,-10],J:[40,380,440,880,-16],K:[480,600,1080,900,-16]},
doors:[[-960,340,-820,380,'B','A','v'],[-620,520,-580,650,'A','I','u'],[-900,-200,-760,-160,'C','B','v'],[-460,-700,-420,-570,'C','E','u'],[440,-760,480,-630,'E','F','u'],[720,-480,860,-440,'F','G','v'],[820,60,960,100,'G','H','v'],[680,560,820,600,'H','K','v'],[440,690,480,820,'J','K','u'],[0,560,40,690,'I','J','u'],[-460,20,-420,160,'B','D','u'],[440,-160,480,-20,'D','G','u'],[-60,-480,90,-440,'E','D','v',1],[-340,340,-200,380,'D','I','v',1],[180,340,320,380,'D','J','v',1]],
at:{D:[10,150],J:[250,480,110,50]},holes:[[10,-120,-10,130,130,30]],
marks:{up:[-940,480,'A'],upName:[-940,414,80],spawn:[-840,620,'A'],down:[1010,370,'H'],chest:[960,-880,'F'],lore:[190,-60,'D']},
build(a){const {table,candle,lantern,rubble,portal,sinkhole,cloth,buttress,crag,crate,barrel,jar,chest,stub,plank,heap,box,put,cyl,statue,shelf,hourglass,gear,grate,tube,block,M,T,rr}=a
 dress(a,{sand:.7,lamps:2,n:.5,skip:'D'});portal(-940,394,0,40,74,M.wall);lantern(-1010,420,0);lantern(-870,420,0)
 // the great glass over a round stage of brass and stone, sand falling through the floor
 put(cyl(128,12,56),M.stone,10,-4,-120);put(cyl(112,20,56),M.top,10,0,-120);gear(10,-120,13,104);hourglass(10,-120,14,210,.7);for(let i=0;i<8;i++){const t=i/8*6.283+.39;stub(10+Math.cos(t)*250,-90+Math.sin(t)*210,-10,i%3===1?44:98)}
 for(const u of[-380,-200,200,400])buttress(u,-432,-10,'u');for(const [u,v] of[[-380,-300],[400,-300],[-380,260],[400,240]])lantern(u,v,-10);heap(-330,-380,-10,90,.36);heap(360,300,-10,110,.3);heap(-120,-20,-10,60,.24);gear(-250,250,-9,54);gear(-170,290,-9,30);rubble(260,180,-10,30,80)
 // the way down: a round stair under a brass ring, shut while the sand still runs
 put(cyl(70,8,40),M.stone,1010,-10,290);gear(1010,290,-5,64);put(cyl(40,2,30),new T.MeshBasicMaterial({color:0x08090c}),1010,-3,290);block(1010,290,-12,66,60,0);for(const s of[-1,1]){hourglass(1010+s*110,250,-12,70,.5)}for(const u of[520,760,1140])buttress(u,108,-12,'u');shelf(640,116,-12,'u',90);table(620,420,-12,'u');candle(620,418,-12);crag(1130,520,-12,30,6)
 for(const u of[-1140,-900,-680,-500])buttress(u,-152,6,'u');for(const u of[-1040,-600])hourglass(u,-40,6,96,.3);gear(-820,120,7,90);gear(-690,190,7,44);table(-1080,200,6,'v');candle(-1080,198,6);for(const v of[60,240])statue(-520,v,6)
 for(const u of[-1120,-900,-700,-500])buttress(u,-792,12,'u');for(const u of[-1010,-800,-600])shelf(u,-782,12,'u',100);for(const [u,v] of[[-980,-560],[-760,-560],[-980,-380],[-600,-420]])table(u,v,12,'v');candle(-980,-562,12);candle(-600,-422,12);hourglass(-780,-380,12,60,.6);ladder_(a,-560,-770,12)
 for(const u of[-380,-190,200,400])buttress(u,-932,12,'u');for(const u of[-290,0,300])hourglass(u,-860,12,120,.5);gear(-180,-660,13,60);gear(200,-640,13,80);tube([[-290,14,-820],[-200,14,-720],[0,14,-700],[200,14,-640]],3,M.brass,20);lantern(20,-620,12)
 for(const u of[520,760,1040])buttress(u,-952,12,'u');chest(960,-920,12);shelf(640,-944,12,'u',100);for(const v of[-800,-680,-560])hourglass(1030,v,12,60,.4);table(660,-700,12,'v');table(820,-620,12,'u');candle(660,-702,12);heap(560,-560,12,90,.34)
 for(const u of[520,960,1140])buttress(u,-432,0,'u');gear(1080,-200,1,86);gear(980,-110,1,40);for(const u of[620,900])statue(u,-380,0);table(640,-60,0,'u');candle(640,-62,0);stub(820,-160,0,60);crag(1120,20,0,30,6)
 table(-760,680,0,'u');candle(-760,678,0);barrel(-1040,700,0);crate(-1040,740,0,24)
 for(const u of[-540,-400,-40])buttress(u,388,-10,'u');for(const [u,v] of[[-430,560],[-430,740],[-180,560],[-180,740]])hourglass(u,v,-10,84,.5);grate(-300,650,-10);lantern(-300,560,-10)
 for(const u of[80,400])buttress(u,388,-16,'u');gear(240,640,-15,100);gear(120,740,-15,40);lantern(340,480,-16);heap(120,840,-16,90,.34)
 for(const u of[520,900,1040])buttress(u,608,-16,'u');for(let i=0;i<8;i++)crate(rr(980,1050),rr(780,870),-16,rr(18,28));table(760,760,-16,'u');table(620,740,-16,'v');candle(760,758,-16);hourglass(900,740,-16,50,.8)
}}
const ladder_=(a,u,v,y)=>a.ladder(u,v,y)
