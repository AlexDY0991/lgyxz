// 修院地窖 · 二层: the scripture stores
import {dress,figures} from './dress.js'
const F=[[-420,-400,0],[340,-1020,16],[-60,-1020,16],[420,-396,0],[-1200,-560,-8]]
export default {theta:26,wall:80,F,
rooms:{A:[600,-780,1040,-460,24],B:[-540,-420,560,120,0],C:[-160,-1060,560,-460,16],D:[-680,-900,-200,-460,16],E:[-1240,-640,-720,-60,-8],F:[-1180,-20,-580,480,-16],G:[-540,160,40,700,-20],H:[80,160,640,700,-20],I:[600,-420,1120,120,0],J:[680,160,1180,640,-28],K:[-540,740,40,1100,-36],L:[80,740,520,980,-30]},
doors:[[560,-720,600,-580,'C','A','u'],[760,-460,900,-420,'A','I','v'],[-200,-760,-160,-620,'D','C','u'],[120,-460,280,-420,'C','B','v',1],[-440,-460,-300,-420,'D','B','v',1],[-720,-600,-680,-480,'E','D','u'],[-980,-60,-840,-20,'E','F','v'],[-580,-10,-540,110,'F','B','u'],[-340,120,-190,160,'B','G','v',1],[260,120,410,160,'B','H','v',1],[560,-220,600,-80,'B','I','u'],[840,120,980,160,'I','J','v'],[640,380,680,520,'H','J','u'],[40,340,80,480,'G','H','u'],[-340,700,-190,740,'G','K','v'],[40,820,80,940,'K','L','u'],[240,700,380,740,'H','L','v']],
at:{B:[10,-130]},
marks:{up:[900,-690,'A'],upName:[900,-750,100],spawn:[800,-600,'A'],down:[-360,1000,'K'],chest:[1100,520,'J'],lore:[20,-60,'B'],...figures(F)},
build(a){const {shelf,table,candle,lantern,rubble,statue,portal,sinkhole,cloth,buttress,crag,ladder,crate,barrel,jar,chest,stub,plank,tomb,box,M,rr}=a
 dress(a,{lamps:2,n:.8});for(const [u,v,y] of F)statue(u,v,y)
 portal(900,-764,24,40,72,M.wall);lantern(830,-740,24);lantern(970,-740,24);sinkhole(-330,1040,-36,42,32);lantern(-260,1000,-36)
 // the reading hall: piers, long tables in two rows, one great book on a stand
 for(const u of[-500,-240,0,240,500])buttress(u,-412,0,'u');for(const u of[-420,-120,130,460])buttress(u,110,0,'u')
 for(const u of[-380,-260,200,320])for(const v of[-230,-60])table(u,v,0,'v');box(-16,-150,40,-118,0,22,M.wood,M.wood);box(-20,-154,44,-114,22,27,M.pale,M.pale);candle(-40,-130,0);candle(60,-130,0);for(const [u,v] of[[-380,-232],[-260,-62],[200,-62],[320,-232]])candle(u,v,0)
 cloth(-370,-416,0,'u');cloth(190,-416,0,'u');shelf(-90,-404,0,'u',120);shelf(80,-404,0,'u',120)
 // stacks
 for(const v of[-900,-790,-680]){for(const u of[-70,40])shelf(u,v,16,'u',96);for(const u of[330,440])shelf(u,v,16,'u',96)}for(const u of[60,160,250,470])shelf(u,-1044,16,'u',84);table(190,-800,16,'v');candle(190,-802,16);ladder(180,-1036,16);crag(500,-520,16,34,6)
 for(const u of[-620,-520,-420,-320])shelf(u,-884,16,'u',88);shelf(-664,-660,16,'v',180);for(const v of[-740,-620])shelf(-400,v,16,'u',150);table(-540,-560,16,'u');candle(-540,-562,16);jar(-250,-560,16)
 for(const u of[-1100,-1000,-900,-800])shelf(u,-624,-8,'u',90);shelf(-1224,-300,-8,'v',180);for(const v of[-460,-330])for(const u of[-1060,-900])shelf(u,v,-8,'u',110);table(-880,-170,-8,'u');candle(-880,-172,-8);crate(-1190,-120,-8,24)
 for(const u of[-1100,-1000,-700])shelf(u,-6,-16,'u',90);shelf(-1164,240,-16,'v',200);for(const u of[-960,-800])for(const v of[180,310])table(u,v,-16,'v');candle(-960,178,-16);candle(-800,308,-16);rubble(-660,420,-16,30,70)
 for(const u of[-480,-100])buttress(u,170,-20,'u');for(const v of[330,440,550])for(const u of[-400,-140])shelf(u,v,-20,'u',130);table(-270,620,-20,'u');candle(-270,618,-20);crag(-500,640,-20,30,6)
 for(const u of[140,560])buttress(u,170,-20,'u');for(const u of[180,320,460])table(u,320,-20,'v');for(const u of[180,320,460])table(u,470,-20,'v');candle(180,318,-20);candle(460,468,-20);for(const u of[480,570])shelf(u,176,-20,'u',86);cloth(430,166,-20,'u')
 for(const v of[-330,-240,-60,40])tomb(1060,v,0,'u');for(const u of[660,1000])shelf(u,-404,0,'u',90);table(760,-60,0,'u');table(860,-240,0,'v');candle(860,-242,0);barrel(630,90,0)
 for(const u of[760,1060,1140])shelf(u,176,-28,'u',88);for(const v of[330,460])for(const u of[820,1000])shelf(u,v,-28,'u',130);chest(1120,480,-28);candle(1090,470,-28);table(780,570,-28,'u')
 for(const u of[-500,-60,0])shelf(u,756,-36,'u',84);stub(-140,900,-36,50);stub(-140,1010,-36,30);stub(-460,900,-36,44);crate(-510,1060,-36,24);barrel(-480,1070,-36);for(let i=0;i<8;i++)crate(rr(400,490),rr(770,900),-30,rr(16,26));table(180,900,-30,'u');candle(180,898,-30)
}}
