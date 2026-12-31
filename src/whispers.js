/** 没说完的话: when the thirteenth stroke fell, some people were in the middle
 * of a sentence. The second half still hangs where they stood. Each is one
 * place off the road in the first four fields; walk into it and it is said to
 * the end. a: what can be heard from near by, b: the rest. The places were
 * picked by hand from tucked-away spots a hero can walk to. */
export const WORDS=[
 {id:'w1',zone:1,x:228,y:1034,a:'老婆，锯完这一根——',b:'——就回家吃饭。汤不用热了。'},
 {id:'w2',zone:1,x:410,y:1606,a:'数到三，一起睁眼。一，二——',b:'——三。你偷看了。'},
 {id:'w3',zone:1,x:1034,y:1684,a:'你要是真敢来，我就——',b:'——我就嫁给你。'},
 {id:'w4',zone:1,x:1138,y:696,a:'鱼上钩了，别出——',b:'——声。唉，跑了。'},
 {id:'w5',zone:1,x:1398,y:2256,a:'信我替你送到，你只管——',b:'——只管活着回来。'},
 {id:'w6',zone:1,x:1450,y:150,a:'风停了。你听，山那边是不是——',b:'——是不是有人在唱歌？'},
 {id:'w7',zone:1,x:2282,y:1034,a:'钟要是再响，千万别——',b:'——别答应。它学的是我的声音。'},
 {id:'w8',zone:1,x:2568,y:566,a:'这袋面粉先记我账上，等——',b:'——等天亮了一起算。'},
 {id:'w9',zone:1,x:2594,y:72,a:'我没哭，是风把沙子——',b:'——吹进去了。你走吧，别回头看我。'},
 {id:'w10',zone:1,x:2646,y:1762,a:'第七班，点名。少了一个，再——',b:'——再等等他。'},
 {id:'w11',zone:1,x:2100,y:1814,a:'我守上半夜，你睡。到点了我——',b:'——我不叫你，让你多睡会儿。'},
 {id:'w12',zone:1,x:2958,y:2100,a:'把我的名字也刻上，刻小一点，就——',b:'——就刻在你旁边。'},
 {id:'w13',zone:5,x:392,y:176,a:'看，那颗落得最慢，快许——',b:'——许什么愿？我想看的，已经在旁边了。'},
 {id:'w14',zone:5,x:92,y:560,a:'船要开了！你的帽——',b:'——帽子！算了，留给你，下回再拿。'},
 {id:'w15',zone:5,x:32,y:140,a:'潮水退到第三级台阶，我们就——',b:'——就下去找她。'},
 {id:'w16',zone:5,x:668,y:92,a:'鲸背上那座楼，我年轻的时候——',b:'——见过它亮灯。没人信我。'},
 {id:'w17',zone:18,x:752,y:128,a:'水漫上来了，先救书，不——',b:'——不，先救人。书我都背得下来。'},
 {id:'w18',zone:18,x:644,y:452,a:'跳完这支舞，我有件事要——',b:'——要告诉你。其实我不会跳舞。'},
 {id:'w19',zone:18,x:680,y:320,a:'灯别吹，我怕黑。等我睡着了你再——',b:'——再走。走的时候轻一点。'},
 {id:'w20',zone:18,x:212,y:296,a:'今天摆几副碗筷？还是——',b:'——还是八副。万一他回来呢。'},
 {id:'w21',zone:19,x:140,y:212,a:'撑到天亮，援军就——',b:'——就到了。这话我昨天也说过。'},
 {id:'w22',zone:19,x:596,y:92,a:'旗不能倒。你扶着，我去——',b:'——去拿钉子，马上回来。'},
 {id:'w23',zone:19,x:272,y:116,a:'将军，城外那些人好像——',b:'——好像是我们自己。'},
 {id:'w24',zone:19,x:200,y:452,a:'我不怕死，我就怕——',b:'——就怕没人告诉我娘。'}
]
export const wordKey=w=>'say:'+w.id
export const heard=(p,zone)=>WORDS.filter(w=>(zone===undefined||w.zone===zone)&&p.seen?.includes(wordKey(w))).length
/** What hearing so many of them brings, once each. rank: gear of that quality. */
export const WORD_GIFTS=[{n:6,gold:120,bless:1},{n:12,gold:160,bless:1,rank:2},{n:18,gold:220,bless:1,stone:3},{n:24,gold:400,bless:2,rank:3}]
