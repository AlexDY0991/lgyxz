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
 yield e.say(['me','阿芯。'],['wick','嘘。老爷爷刚睡着。'],['wick','您看，第十三盏。我找了好久呢。'],[ace,'这么大的太阳，你点灯？'],['wick','老爷爷怕黑。'],b===DAWN?[DAWN,'这儿天天大太阳，怕什么黑？']:[WINTER,'这里没有黑的时候。'],['wick','对呀。他怕成这样。'],['note','（老人醒了。）'],['sands','谁？谁动我的沙子？'],['wick','老爷爷，是我，昨天给您添油的。'],['sands','我不认得你。'],['wick','嗯！您昨天也是这么说的。'],['me','他每天都这样？'],['wick','他一翻沙漏，就从头来了。没事，我再说一遍就行。'])
 g.mobs=[];return {g,hot,B,wick,lamp}
}

function* fight(e,{g,hot,B,wick}){
 const p=e.actor,v=e.boss('sandman',470,290,{name:'沙时守',hits:36,mercy:true,reach:48,pace:38,tough:9999,moves:[]});g.fx('nova',v,{c:'#ffd79a',r:240,flash:.6,shake:1.2});e.look(undefined,.8);yield 1.4;e.quiet=false
 e.title('按住沙漏，别让他翻过来','站到沙漏旁边，用手扶稳',4.6,true)
 const held=[false,false,false],done=()=>held.filter(Boolean).length,trail=[],lights=GLASS.map(([x,y])=>e.flare(x,y,9999,40,.4,[1,.8,.46],0));let going=-1,k=0
 // Three seconds ago: he pulls you there, and something is already falling.
 const rewind=(G,q)=>{
  const at=trail[0]||{x:p.x,y:p.y};G.fx('rise',at,{c:'#9fd4ff',r:40,flash:.4});G.strikeWind(q,1.2,'倒放',false,[],()=>{},.3);e.bark('sands','刚才那下不算！从头！',1.8)
  G.after(1.2,()=>{if(q.dead||q.spent||e.quiet)return;G.fx('nova',p,{c:'#9fd4ff',r:60,flash:.4});Object.assign(p,{x:at.x,y:at.y,route:null,speed:0});G.fx('nova',p,{c:'#ffd79a',r:80,flash:.5});G.strikeWind(q,1.05,'落沙',false,[disk(at,44,{cue:'fall'})],h=>G.harmful(q,h,.05),.5)},q)
 }
 // Now and then he runs to a glass to turn it.
 const turn=(G,q)=>{const open=[0,1,2].filter(i=>!held[i]);if(!open.length)return;going=open.sort((i,j)=>dst(p,{x:BY[i][0],y:BY[i][1]})-dst(p,{x:BY[j][0],y:BY[j][1]}))[0];const [x,y]=BY[going],sec=3.6+dst(p,{x,y})/72;lights[going].k=1.2;G.fx('rise',{x:GLASS[going][0],y:GLASS[going][1]},{c:'#ffd79a',r:60,flash:.5});G.impel(q,{x:q.x,y:q.y},0,.1,.1);q.turning=e.time+sec;q.sec=sec;q.attackAt=G.t+sec+.8;e.bark('sands','要漏完了！翻过来！翻过来就还有！',2.4);q.to={x:x+(x<450?26:x>450?-26:30),y:y+14}}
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
   if(k>=1){const [x,y]=GLASS[going];held[going]=true;lights[going].r=74;g.fx('nova',{x,y},{c:'#ffe2ad',r:130,flash:.6,shake:.8});e.toll({x,y},4+c,130);topple(g,v,4.8);e.bark(['wick','wick','sands'][c],['扶稳了！一只！','两只！老爷爷您别怕！','……它在漏。我听见它在漏。'][c],2.4);going=-1;k=0;v.to=null;e.meter('扶稳');e.meter('他要翻过来了')
    if(c===0)for(const s of [-70,70])e.foe('goldbug',450+s,420,{hits:2.4});if(c===1)for(const s of [-60,60])e.foe('sander',450+s,430,{hits:3});e.tone(1-.1*done(),.76-.1*done(),.62-.02*done())}
   else if(left<=0){const [x,y]=GLASS[going];going=-1;k=0;v.to=null;e.meter('扶稳');e.meter('他要翻过来了');v.hp=Math.min(v.mhp,v.hp+v.mhp*.06);g.fx('nova',{x,y},{c:'#9fd4ff',r:180,flash:.5,shake:.8});for(const l of lights)l.k=.4;v.attackAt=g.t+1}
  }
  return !!v.spent&&done()===3
 }
 e.tip=null;e.each=null;e.meters.clear();g.cancel(v);e.goal();e.quiet=true;e.fade(1,.5);yield .7;g.mobs=[]
}

function* grain(e,ace,b,{g,hot,B,wick}){
 const p=e.actor,old=e.still('sandman',482,254,{name:'',scale:.95});old.a=0;Object.assign(p,{x:444,y:292,speed:0});p.a=2.8
 for(const [q,x,y] of [[hot,392,300],[B,520,302]]){Object.assign(q,{x,y});q.path=[];if(q.kind==='extra')q.follow=false;else Object.assign(q,{act:'hold',post:{x,y}})}
 Object.assign(wick,{x:416,y:252});e.tone(.86,.6,.52);e.look(450,256,1.6,0);e.fade(0,1);yield 1.2
 yield e.say(['me','漏完了会怎么样？'],['sands','他们就走了。'],[WINTER,'谁？'],['sands','正吃饭呢，我们八个。老八刚说了个笑话。'],['sands','……我还没笑完呢。'],['note','（没有人说话。阿芯在他旁边蹲下来。）'],['wick','老爷爷，我一天里，最喜欢灯灭的那一下。'],['sands','灭了有什么好？'],['wick','灭了就是天亮了，我就能回去睡觉了。'],['note','（老人看着他，看了一会儿。）'],['sands','你叫什么？'],['wick','阿芯。'],['sands','我明天，还能记得吗？'],['wick','不记得，我就再说一遍。'])
 // One grain, and nobody turns the glass.
 e.quiet=false;e.goal('看着它落下去','什么都不用做，陪他站一会儿',450,238);yield reach(e,450,238,34);e.goal();e.quiet=true;e.look(450,214,1.9,1.6);const last=e.flare(450,190,9999,12,1.2,[1,.86,.5],1);yield 1.6
 e.slow=.4;yield .9;last.y=206;last.until=e.time+.8;e.toll({x:450,y:200},12,30);yield .9;e.slow=1;yield 1.2
 e.tone(.42,.46,.82);e.tint=[1,.74,.4];e.look(450,330,.82,4);yield 2.6;e.title('天黑了','很多年来的头一回',3.2);yield 3
 yield e.say(['note','（老人攥着阿芯的袖子。）'],['sands','黑了。……那些，是什么？'],[ace,'星星啊。'],['sands','什么时候来的？'],b===DAWN?[DAWN,'一直都在。你把天弄得太亮了，才看不见。']:[WINTER,'一直在。太亮了，看不见。'])
 const rest=[DRAKE,CAMELLIA,BLAZE,LARK,MELODY,DAWN,WINTER,LUNA].filter(h=>h!==e.hero&&h!==ace&&h!==b).slice(0,5),five=rest.map((h,i)=>stand(e,h,{x:380+i*34,y:496}));five.forEach((q,i)=>walk(e,q,[[356+i*48,356+(i%2)*18]],96));yield 2.4
 e.toll({x:450,y:120},1,300);g.fx('nova',{x:450,y:150},{c:'#ffe2ad',r:320,flash:.8,shake:1.2});yield 1.4;e.toll({x:450,y:120},0,260);yield .9
 yield e.say(['note','（第五口钟响了。很远的雪山上，有一声应了它。）'],['sands','老四？他肯出声了？'],['me','嗓门还挺大。'],['sands','他喊什么了？'],['me','喊老八吃饭。'],['note','（老人愣了一下。然后他笑了起来，笑了很久。）'])
 e.look(476,250,1.7,1.2);g.fx('rise',old,{c:'#ffcf73',r:40,flash:.4});yield .9
 yield e.say(['note','（他擦了擦眼睛，从怀里拿出一张旧纸，交给你。）'],['note','“一人敲第十三下，是借。”'],['note','“八人同敲，是还。”'],[ace,'那老八没敲错啊。'],b===DAWN?[DAWN,'没敲错。就是没人陪他。']:[WINTER,'没有错。少七个人。'])
 e.look(420,250,1.8,1.4);yield 1
 yield e.say(['wick','老爷爷，这盏灯给您。油在底下，三天添一回。'],['me','十三盏，都点完了。'],['wick','嗯。'],['me','回家。'],['wick','……他们不认得我的。'],['me','先回。'])
 e.fade(1,1.4);yield 1.8
}

function* home(e){
 port(e,{x:560,y:548,a:3.9},0,[.56,.52,.76]);const g=e.g,p=e.actor,wick=e.extra('npcwick',{x:584,y:560,tall:.8,name:'',c:'#ffcf73',follow:true}),gatekeep=other(e,DRAKE,CAMELLIA),man=e.friend(gatekeep,{x:452,y:478})
 const folk={smith:e.extra('npc1',{x:352,y:430,name:'老铁',c:'#e0a070'}),trader:e.extra('npc3',{x:396,y:416,name:'红绫',c:'#ff8f8f'}),granny:e.extra('npc9',{x:384,y:496,name:'潮生婆婆',c:'#9fc3cf'})}
 for(const [a,x,y] of [['npc4',270,404],['npc5',300,440],['npc7',318,470]])e.extra(a,{x,y})
 e.tint=[1,.7,.36];e.look(520,520,1.05,0);e.fade(0,2);yield .8;e.title('云冠港','天刚黑。灯，一盏都没有亮',3.2);yield 3.2
 e.look(570,548,1.7,1.2);yield 1
 yield e.say(['wick','您先进去吧。我在外头看看灯。'],['me','灯还没点呢。'],['wick','……哦。'],['note','（你牵住他的手。手心里全是灯油。）']);e.look(undefined,.8);e.quiet=false
 e.goal('带他进城','',470,486);yield reach(e,470,486,36);e.goal();e.quiet=true;Object.assign(wick,{follow:false,path:[]});e.look(432,466,1.35,1);yield .9
 yield e.say(['trader','谁家孩子，冻成这样？'],['smith','啥？大点声！'],['trader','我说，孩子！'],['smith','那还愣着！上我炉子边来！'],['granny','孩子，你吃过了吗？'],['wick','吃过了吃过了。……我走错地方了，不麻烦你们。'],['me','他没有走错。'])
 e.quiet=false;yield e.press({x:462,y:494},'念那一页');e.quiet=true;e.look(wick.x-10,wick.y-6,1.6,1);yield .6
 for(const s of ['“阿芯。云冠港，点灯的。”','“家里没有别人。”','“天黑以前出门。点两盏，跑几步。”','“点到第十二盏，说一声：齐了。”']){yield e.say(['note',s]);e.light(2);e.toll(p,6,40);yield .5}
 // The other key.
 const me=gatekeep!==DRAKE,by={x:440,y:470};e.look(436,470,1.7,1);yield .9
 yield e.say(['note','（没有人说话。）'],me?['note','（你走到城门边上，敲了一下，停了停，又敲了两下。）']:['note','（龙骁走到城门边上，敲了一下，停了停，又敲了两下。）'])
 yield* knock(e,by,50);yield .6;yield e.say(me?['note','（你像每天那样，站着听。）']:['note','（他像每天那样，站着听。）']);yield .8
 e.look(wick.x-8,wick.y-6,1.8,.8);yield* knock(e,wick,50);yield .6
 yield e.say(['note','（阿芯把手伸出去，在门板上，敲了回来。）'],[DRAKE,'……我就说，我在等什么。'],...(me?[[CAMELLIA,'您每天敲门，原来是在等他。']]:[]),[DRAKE,'钥匙呢？'],['note','（阿芯从怀里摸出来。磨得发亮。）'],['wick','在呢。您走的时候说，门交给我。'],[DRAKE,'你天天都来？'],['wick','来过几回。没进来。就看看门关好了没有。'],[DRAKE,'……吃饭了没有？'],['wick','没有。'],[DRAKE,'把灯点了，回来吃饭。'])
 const small=e.hero===LUNA?null:e.cast(LUNA,{x:350,y:486});if(small)e.go(small,[[430,496]],80);e.look(430,474,1.35,1);yield 1
 yield e.say(['note','（后面的人，这才都喊了起来。）'],['trader','阿芯！你还欠我一盒火绒！'],['wick','我明天就还！'],['trader','……还什么还。抹零了。'],[LUNA,'还有我！你欠我两个铜板！'],['wick','是你欠我的。'],small?['note','（小月翻开本子，看了半天。）']:['note','（你翻开本子，看了半天。）'],[LUNA,'……是我记错了。']);e.look(undefined,.8);e.quiet=false
 // The last lamps, together.
 for(const n of [8,9,10,11]){const [x,y]=LAMPS[n],at={x:x+16,y:y+8};if(n===8)e.go(wick,[[x-18,y+6]],90);else e.go(wick,[[x-18,y+6]],110);e.goal('把灯点完',n-8+' / 4 盏',at.x,at.y);yield e.press(at,'一起点',{hint:n===8});e.light();e.bark(['wick','trader','smith','wick'][n-8],['九。','十！','十一！','十二。齐了。'][n-8],1.8);yield .9}
 e.goal();e.quiet=true;e.tone(.8,.66,.62);e.look(440,480,.95,2.6);yield 2
 e.go(wick,[[LAMPS[5][0]+20,LAMPS[5][1]+14],[400,470]],70);yield 2.6
}

function* names(e){
 const g=e.g,p=e.actor;e.fade(1,1);yield 1.3;g.points=g.points.filter(b=>b.kind!=='extra');e.extras=[];for(const q of [...e.crew])e.away(q);e.crew=[];Object.assign(p,{x:492,y:558,speed:0});e.tone(.4,.46,.8,true);e.look(480,552,1.5,0);e.fade(0,1.4);yield 1.4
 yield e.say(['note','（夜深了。阿芯的灯架子底下，压着一本册子，是他从夜市上捡回来的。）'],['note','（一本点名册。每个名字后面，都划了一道。）'],['note','（只有一个名字后面，划了几千道。墨全糊在一起，看不清是谁。）'])
 yield 1;e.toll({x:480,y:470},0,260);g.fx('nova',{x:p.x,y:p.y-60},{c:'#9fc4ff',r:240,flash:.5,shake:.8});yield 2.4
 yield e.say(['note','（咚。这一回，不是钟。）'],['note','（是有人，在点名。）']);e.look(440,480,.86,5);e.fade(.76,3);yield 2
 yield e.end('第三卷 · 完','没有人答：“到。”')
}
export const sands={art:['npcace','npcwick','bustwick','npc1','npc3','npc9','filmsands'],*play(e){
 const ace=e.hero===ACE?BLAZE:ACE,b=e.hero===WINTER?DAWN:WINTER
 const s=yield* top(e,ace,b);yield* fight(e,s);yield* grain(e,ace,b,s);yield* home(e);yield* names(e)
}}
