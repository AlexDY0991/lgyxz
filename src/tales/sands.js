/** 第十五章 · 最后一粒沙. The fifth keeper turns his glasses so the hour never
 * ends; whoever fights him is pulled back to where he stood a moment ago.
 * Hold the three glasses and the last grain falls. Then the way home, for
 * somebody nobody at home has heard of. */
import {ACE,BLAZE,CAMELLIA,DRAKE,DAWN,LARK,MELODY,WINTER,LUNA,LAMPS,stand,walk,reach,port,other,knock} from './kit.js'
import {sweep,rain,topple} from './moves.js'
import {disk} from '../encounters.js'
import {dst} from '../core.js'
const GLASS=[[71,322],[450,196],[845,322]],BY=[[118,346],[450,238],[782,346]],SUN=[1.04,.8,.62]

function* top(e,ace,b){
 const g=e.stage(67,{x:440,y:494,a:3.1}),p=e.actor;e.tone(...SUN,true);e.tint=[1,.72,.36]
 const hot=stand(e,ace,{x:404,y:496,a:3.1},{follow:true}),B=e.friend(b,{x:478,y:496,a:3.1},'follow')
 const wick=e.extra('npcwick',{x:398,y:236,tall:.8,name:'阿芯',c:'#ffcf73'}),lamp=e.lamp(414,232);lamp.lit=true
 const old=e.still('sandman',470,262,{name:'',scale:.95});old.a=0
 e.look(450,330,.85,0);e.fade(0,2.2);yield .8;e.title('第十五章 · 最后一粒沙','太阳挂在那儿，很多年没有落下去',3.4);yield 3.6
 e.look(430,244,1.7,1.8);yield 1.6
 yield e.say(['me','……阿芯。'],['wick','嘘。'],['wick','老爷爷刚睡着。'],['me','（钟楼底下，点着一盏很小的灯。）'],['me','（在这么大的太阳底下，几乎看不见。）'],['wick','第十三盏。'],['wick','我找了好久呢。'],['me','这儿天天都是白天，为什么要点灯？'],['wick','他怕黑呀。'],['wick','怕黑的人，在白天也怕的。'])
 yield e.say(['sands','……谁？'],['sands','谁在动我的沙子？'],['wick','老爷爷，是我。昨天给你添油的。'],['sands','我不认得你。'],['wick','嗯，你每次都这么说。没事的。'],['me','每次？'],['wick','他一翻沙漏，就从头开始了。'],['wick','我认识他，好多好多次了。'],['sands','漏完了……要漏完了！'])
 g.mobs=[];return {g,hot,B,wick,lamp}
}

function* fight(e,{g,hot,B,wick}){
 const p=e.actor,v=e.boss('sandman',470,290,{name:'沙时守',hits:36,mercy:true,reach:48,pace:38,tough:9999,moves:[]});g.fx('nova',v,{c:'#ffd79a',r:240,flash:.6,shake:1.2});e.look(undefined,.8);yield 1.4;e.quiet=false
 e.title('按住沙漏，别让他翻过来','站到沙漏旁边，用手扶稳',4.6,true)
 const held=[false,false,false],done=()=>held.filter(Boolean).length,trail=[],lights=GLASS.map(([x,y])=>e.flare(x,y,9999,40,.4,[1,.8,.46],0));let going=-1,k=0,back=0
 // Three seconds ago: he pulls you there, and something is already falling.
 const rewind=(G,q)=>{
  const at=trail[0]||{x:p.x,y:p.y};G.fx('rise',at,{c:'#9fd4ff',r:40,flash:.4});G.strikeWind(q,1.2,'倒放',false,[],()=>{},.3);e.bark('sands',['再来一遍。','刚才那一下，不算。','从头，从头开始！'][back++%3],1.8)
  G.after(1.2,()=>{if(q.dead||q.spent||e.quiet)return;G.fx('nova',p,{c:'#9fd4ff',r:60,flash:.4});Object.assign(p,{x:at.x,y:at.y,route:null,speed:0});G.fx('nova',p,{c:'#ffd79a',r:80,flash:.5});G.strikeWind(q,1.05,'落沙',false,[disk(at,44,{cue:'fall'})],h=>G.harmful(q,h,.05),.5)},q)
 }
 // Now and then he runs to a glass to turn it.
 const turn=(G,q)=>{const open=[0,1,2].filter(i=>!held[i]);if(!open.length)return;going=open.sort((i,j)=>dst(p,{x:BY[i][0],y:BY[i][1]})-dst(p,{x:BY[j][0],y:BY[j][1]}))[0];const [x,y]=BY[going],sec=3.6+dst(p,{x,y})/72;lights[going].k=1.2;G.fx('rise',{x:GLASS[going][0],y:GLASS[going][1]},{c:'#ffd79a',r:60,flash:.5});G.impel(q,{x:q.x,y:q.y},0,.1,.1);q.turning=e.time+sec;q.sec=sec;q.attackAt=G.t+sec+.8;e.bark('sands','翻过来，就还有！',2);q.to={x:x+(x<450?26:x>450?-26:30),y:y+14}}
 v.moves=[turn,sweep({r:94,time:1.1,harm:.055,rest:.8,name:'流沙'}),rewind,rain({n:6,r:27,spread:110,time:1.4,harm:.045,rest:.8,name:'沙瀑'})];v.attackAt=g.t+1;v.shell=1e9
 e.tip=()=>going>=0&&!(v.stagger>g.t)?{go:BY[going],stay:true}:null
 let n=0;e.each=()=>{if(++n%6===0){trail.push({x:p.x,y:p.y});if(trail.length>15)trail.shift()}
  if(going>=0&&v.to&&!(v.stagger>g.t)){const d=dst(v,v.to);if(d>6)g.grid.move(v,(v.to.x-v.x)/d*2.2,(v.to.y-v.y)/d*1.6,false);v.a=Math.atan2(GLASS[going][0]-v.x,(GLASS[going][1]-v.y)/.676)}}
 yield ()=>{
  const soft=v.stagger>g.t,c=done();v.shell=c===3||soft&&v.hp>v.mhp*(1-c/3.4)?0:1e9
  e.goal(going>=0&&!soft?'快，扶住那只沙漏':'沙时守',soft?'他愣住了，放手打':c+' / 3 只沙漏已经扶稳',...(going>=0&&!soft?BY[going]:[]))
  if(going>=0){
   const left=v.turning-e.time;e.meter('他要翻过来了',left/v.sec,'#ff9a7a')
   if(e.near(...BY[going],30)){k+=1/30/1.2;e.meter('扶稳',k,'#ffd482')}else{k=0;e.meter('扶稳')}
   if(k>=1){const [x,y]=GLASS[going];held[going]=true;lights[going].r=74;g.fx('nova',{x,y},{c:'#ffe2ad',r:130,flash:.6,shake:.8});e.toll({x,y},4+c,130);topple(g,v,4.8);e.bark(['wick','me','sands'][c],['稳住了！一只！','不翻了。让它自己漏。','……它在漏。我听见它在漏……'][c],2.4);going=-1;k=0;v.to=null;e.meter('扶稳');e.meter('他要翻过来了')
    if(c===0)for(const s of [-70,70])e.foe('goldbug',450+s,420,{hits:2.4});if(c===1)for(const s of [-60,60])e.foe('sander',450+s,430,{hits:3});e.tone(1-.1*done(),.76-.1*done(),.62-.02*done())}
   else if(left<=0){const [x,y]=GLASS[going];going=-1;k=0;v.to=null;e.meter('扶稳');e.meter('他要翻过来了');v.hp=Math.min(v.mhp,v.hp+v.mhp*.06);g.fx('nova',{x,y},{c:'#9fd4ff',r:180,flash:.5,shake:.8});e.bark('sands','好了。又有了。',2);for(const l of lights)l.k=.4;v.attackAt=g.t+1}
  }
  return !!v.spent&&done()===3
 }
 e.tip=null;e.each=null;e.meters.clear();g.cancel(v);e.goal();e.quiet=true;e.fade(1,.5);yield .7;g.mobs=[]
}

function* grain(e,ace,b,{g,hot,B,wick}){
 const p=e.actor,old=e.still('sandman',482,254,{name:'',scale:.95});old.a=0;Object.assign(p,{x:444,y:292,speed:0});p.a=2.8
 for(const [q,x,y] of [[hot,392,300],[B,520,302]]){Object.assign(q,{x,y});q.path=[];if(q.kind==='extra')q.follow=false;else Object.assign(q,{act:'hold',post:{x,y}})}
 Object.assign(wick,{x:416,y:252});e.tone(.86,.6,.52);e.look(450,256,1.6,0);e.fade(0,1);yield 1.2
 yield e.say(['sands','快没了。'],['sands','你们看，就剩这么一点了。'],['me','你怕什么？'],['sands','漏完了，就什么都没有了。'],['sands','老四埋了钟。老八举着手。……我呢，我就想让这一个时辰，长一点。'],['sands','那天晚上，我们八个，还坐在一张桌上。'],['me','……'],['sands','就是这个时辰。'],['sands','漏完了，他们就都走了。'])
 yield e.say(['wick','老爷爷。'],['wick','我点灯的时候，最喜欢灯灭的那一下。'],['sands','……灭了，有什么好。'],['wick','灭了，就是天亮了呀。'],['wick','你一直不让它灭，天怎么知道，该亮了呢？'],['sands','……'],['sands','你叫什么？'],['wick','阿芯。'],['sands','阿芯。'],['sands','……这回，我想记住。'])
 // One grain, and nobody turns the glass.
 e.quiet=false;e.goal('看着它落下去','什么都不用做，陪他站一会儿',450,238);yield reach(e,450,238,34);e.goal();e.quiet=true;e.look(450,214,1.9,1.6);const last=e.flare(450,190,9999,12,1.2,[1,.86,.5],1);yield 1.6
 e.slow=.4;yield .9;last.y=206;last.until=e.time+.8;e.toll({x:450,y:200},12,30);yield .9;e.slow=1;yield 1.2
 yield e.say(['sands','……'],['sands','完了？'],['me','你听。'])
 e.tone(.42,.46,.82);e.tint=[1,.74,.4];e.look(450,330,.82,4);yield 2.6;e.title('天黑了','很多年来的头一回',3.2);yield 3
 yield e.say([b,'星星。'],[ace,'这么多。'],['sands','我都忘了。'],['sands','原来后头，还有这么好看的。'],['sands','一粒漏完了……'],['me','是轮到下一粒了。'])
 const rest=[DRAKE,CAMELLIA,BLAZE,LARK,MELODY,DAWN,WINTER,LUNA].filter(h=>h!==e.hero&&h!==ace&&h!==b).slice(0,5),five=rest.map((h,i)=>stand(e,h,{x:380+i*34,y:496}));five.forEach((q,i)=>walk(e,q,[[356+i*48,356+(i%2)*18]],96));yield 2.4
 e.toll({x:450,y:120},1,300);g.fx('nova',{x:450,y:150},{c:'#ffe2ad',r:320,flash:.8,shake:1.2});yield 1.4;e.toll({x:450,y:120},0,260);yield .9
 yield e.say([rest[0],'第五口钟，响了。'],[rest[1],'雪山那边，也有一声。在应它。'],['sands','老四？……他肯出声了？'],['me','他说了第二遍。山都听见了。'],['sands','……好。好。'],['sands','那这个，该给你们了。'])
 e.look(476,250,1.7,1.2);g.fx('rise',old,{c:'#ffcf73',r:40,flash:.4});yield .9
 yield e.say(['me','（一页旧纸。从一本书上撕下来的。）'],['me','（《八钟志》，第八页。）'],['none','“一人敲第十三下，是借。”'],['none','“八人同敲，是还。”'],[ace,'他不是犯了错。'],[b,'他只是，没有等到另外七个人。'],['me','……'])
 e.look(420,250,1.8,1.4);yield 1
 yield e.say(['wick','天黑啦。那这盏，不用收了。'],['me','为什么？'],['wick','晚上，就是要有灯的呀。'],['wick','老爷爷，这盏给你。油在下面，三天添一次。'],['sands','……哎。'],['me','阿芯。十三盏，都点完了。'],['wick','嗯。'],['me','回家了。'],['wick','……'],['wick','他们不认得我的。'],['me','我认得。'])
 e.fade(1,1.4);yield 1.8
}

const LINES={
 smith:[['smith','……他半夜来磨过剪子。剪灯芯的那种。'],['smith','我说不收钱。他非要给我修炉门。']],
 trader:[['trader','等等。'],['trader','赊过我一盒火绒。说好了，天亮就还。'],['trader','……天亮了，我怎么没去找他要？']],
 granny:[['granny','十二盏灯。我每晚都数。'],['granny','是他点的。每一盏，都是他点的。'],['granny','我数灯，其实是在数他，走到哪儿了。']]
}
function* home(e){
 port(e,{x:560,y:548,a:3.9},0,[.56,.52,.76]);const g=e.g,p=e.actor,wick=e.extra('npcwick',{x:584,y:560,tall:.8,name:'',c:'#ffcf73',follow:true}),gatekeep=other(e,DRAKE,CAMELLIA),man=e.friend(gatekeep,{x:452,y:478})
 const folk={smith:e.extra('npc1',{x:352,y:430,name:'老铁',c:'#e0a070'}),trader:e.extra('npc3',{x:396,y:416,name:'红绫',c:'#ff8f8f'}),granny:e.extra('npc9',{x:384,y:496,name:'潮生婆婆',c:'#9fc3cf'})}
 for(const [a,x,y] of [['npc4',270,404],['npc5',300,440],['npc7',318,470]])e.extra(a,{x,y})
 e.tint=[1,.7,.36];e.look(520,520,1.05,0);e.fade(0,2);yield .8;e.title('云冠港','天刚黑。灯，一盏都没有亮',3.2);yield 3.2
 e.look(570,548,1.7,1.2);yield 1
 yield e.say(['wick','你先进去。'],['me','你呢？'],['wick','我在外头站一会儿。'],['wick','万一，他们问我找谁……'],['me','（你牵住他的手。小小的，全是灯油味。）']);e.look(undefined,.8);e.quiet=false
 e.goal('带他进城','',470,486);yield reach(e,470,486,36);e.goal();e.quiet=true;Object.assign(wick,{follow:false,path:[]});e.look(432,466,1.35,1);yield .9
 yield e.say(['trader','回来啦！哟，这是谁家的孩子？'],['smith','冻成这样。快，上我炉子边来。'],['granny','孩子，你找谁？'],['wick','……'],['wick','我……走错了。'],['me','他没有走错。'],['me','我念一样东西，你们听。'])
 e.quiet=false;yield e.press({x:462,y:494},'念那一页');e.quiet=true;e.look(wick.x-10,wick.y-6,1.6,1);yield .6
 yield e.say(['none','“阿芯。云冠港，点灯的。”'],['none','“家里没有别人。住在第十二盏灯下面。”'],['none','“天黑以前出门。从城门口，点到码头。”'],['none','“他点灯的时候，会数数。”']);e.light(2);yield .8
 for(const [n,k] of ['smith','trader','granny'].entries()){
  const q=folk[k];e.look(q.x,q.y,1.55,.9);yield .8;e.toll(q,6+n,50);g.fx('rise',q,{c:'#ffcf73',r:34,flash:.3});yield .5;yield e.say(...LINES[k]);e.light(3);yield 1
 }
 // The other key.
 e.look(man.x-4,man.y,1.7,1);yield .9
 yield e.say(...(gatekeep===DRAKE?[[DRAKE,'……我有两把钥匙。'],[DRAKE,'一把，在我这儿。'],[DRAKE,'这几个月，我天天想，另一把给了谁。'],[DRAKE,'（他蹲下来，看着那孩子的眼睛。）'],[DRAKE,'门，你替我守住了。'],['wick','咚，咚咚。'],[DRAKE,'……对。就是这个。']]:[['me','（你口袋里，一直只有一把钥匙。）'],['wick','给。'],['me','（他从怀里，摸出了另一把。磨得发亮。）'],['wick','你说，你走了，门就交给我。'],['wick','我每天都去看的。'],['wick','没有人记得我，门也得有人看呀。']]))
 yield* knock(e,{x:440,y:470},50);yield .8
 yield e.say(['trader','阿芯。'],['smith','阿芯！'],['granny','哎哟，我的阿芯！'],['wick','……'],['wick','你们……'],['wick','（他用袖子擦了一下脸。灯油蹭了一脸。）'],['wick','还差四盏没点呢。']);e.look(undefined,.8);e.quiet=false
 // The last lamps, together.
 for(const n of [8,9,10,11]){const [x,y]=LAMPS[n],at={x:x+16,y:y+8};if(n===8)e.go(wick,[[x-18,y+6]],90);else e.go(wick,[[x-18,y+6]],110);e.goal('把灯点完',n-8+' / 4 盏',at.x,at.y);yield e.press(at,'一起点',{hint:n===8});e.light();e.bark(['wick','trader','smith','wick'][n-8],['九。','十！','十一！','……十二。'][n-8],1.8);yield .9}
 e.goal();e.quiet=true;e.tone(.8,.66,.62);e.look(440,480,.95,2.6);yield 2
 yield e.say(['granny','十二盏。一盏不少。'],['wick','婆婆，我也数对啦。'],['granny','饭在锅里，还热着。'],['wick','……'],['wick','哎。'])
 e.go(wick,[[LAMPS[5][0]+20,LAMPS[5][1]+14],[400,470]],70);yield 2.6
}

function* names(e){
 const g=e.g,p=e.actor;e.fade(1,1);yield 1.3;g.points=g.points.filter(b=>b.kind!=='extra');e.extras=[];for(const q of [...e.crew])e.away(q);e.crew=[];Object.assign(p,{x:492,y:558,speed:0});e.tone(.4,.46,.8,true);e.look(480,552,1.5,0);e.fade(0,1.4);yield 1.4
 yield e.say(['me','（夜深了。阿芯的灯架子底下，压着一本册子。）'],['me','（是他从沙漏集市，捡回来的。）'],['me','（一本点名册。）'],['me','（全是名字。每一个后面，都只划了一笔。念过一遍，就不再念了。）'],['me','（只有一个名字不一样。）'],['me','（那一行后面，密密麻麻，划了几千笔。）'],['me','（墨全糊在一起。看不清，写的是谁。）'],['me','有人在找一个人。'],['me','每天找一遍，找了几千天。'])
 yield 1;e.toll({x:480,y:470},0,260);g.fx('nova',{x:p.x,y:p.y-60},{c:'#9fc4ff',r:240,flash:.5,shake:.8});e.title('十四','',3);yield 2.8
 yield e.say(['me','……不是钟声。'],['me','是有人，在点名。']);e.look(440,480,.86,5);e.fade(.76,3);yield 2
 yield e.end('第三卷 · 完','那个名字，今晚又被念了一遍。没有人答：“到。”')
}
export const sands={art:['npcace','npcwick','bustwick','npc1','npc3','npc9','filmsands'],*play(e){
 const ace=e.hero===ACE?BLAZE:ACE,b=e.hero===WINTER?DAWN:WINTER
 const s=yield* top(e,ace,b);yield* fight(e,s);yield* grain(e,ace,b,s);yield* home(e);yield* names(e)
}}
