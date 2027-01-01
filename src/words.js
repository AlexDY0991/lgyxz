/** What may not be said in chat or worn as a name. Server only: the page never
 * downloads this list.
 *
 * One entry per word, separated by spaces. `词~例外,例外` leaves the listed
 * ordinary phrases alone (口交 is also inside 港口交易). Latin entries match
 * whole words; `*` at an end lets the word go on there, `_` stands for an
 * optional gap. The operator can add more, without a release and without the
 * public repository, in `words.txt` beside the database (same format). */
const LIST=`
傻逼 傻比~傻比较 傻b 煞笔~煞笔直 煞逼 沙比~沙比利,沙比亚 傻屄 傻叉 傻缺 脑残~脑残留 智障~智障碍,人工智障 弱智
草泥马 草尼玛 操尼玛 曹尼玛 操你妈 草你妈 艹你妈 日你妈~今日你妈,生日你妈,节日你妈,昨日你妈,明日你妈 干你妈 干你娘 肏你妈 操你娘 日你娘 操你大爷 操你祖宗 操你全家 日你全家 干你全家 你妈逼 你妈b 妈了个逼 妈卖批 妈逼 滚你妈 去你妈的 他妈的 你妈死了 你妈炸了 死妈~死妈妈 死全家 全家死光 全家死绝 杀你全家 杀你妈
王八蛋 王八羔子 狗杂种 杂种~杂种植,复杂种 畜生~牲畜生,家畜生 狗娘养 狗日的 狗逼 臭逼 骚逼 骚货 贱人~低贱人 贱货 贱逼 婊子 臭婊 烂婊 荡妇 鸡巴~鸡巴巴 妓女 性奴~个性奴 母猪婊 绿茶婊
做爱~做爱心,做爱吃,做爱玩,做爱好,做爱干,做爱喝,做爱做 性交~男性交,女性交,异性交,同性交,个性交,理性交,一次性交,性交流,性交往,性交接,性交友,性交通,性交换,性交付,性交给,性交代 口交~众口交,港口交,出口交,入口交,路口交,窗口交,门口交,进口交,关口交,渡口交,人口交,接口交,洞口交,山口交,村口交,街口交,河口交,隘口交,岔口交,亲口交,随口交,口交易,口交接,口交叉,口交通,口交汇,口交给,口交替,口交战,口交换 肛交 乳交~乳交融 性爱~母性爱,同性爱,性爱好,性爱国,性爱护,性爱情 约炮 一夜情 裸聊 裸照 色情 黄片~黄片区,金黄片,枯黄片,黄片段 毛片~羽毛片 三级片 黄网~黄网格 黄色网站 成人网站 成人电影 成人视频 自慰~独自慰,各自慰,自慰问,亲自慰,来自慰 手淫 撸管 射精 精液~酒精液,香精液,味精液 阴茎 阴道~山阴道 阴蒂 阴唇 龟头~乌龟头,海龟头,龟头盔,龟头领,龟头目,玄龟头,石龟头,巨龟头,老龟头,金龟头 大奶子 巨乳 爆乳 淫荡 淫水 淫妇 淫乱 淫贱 奸淫 强奸 轮奸 迷奸 奸杀 鸡奸 恋童 幼女 援交 卖淫 嫖娼 招嫖 迷药 春药 催情
黑鬼~黑鬼王,黑鬼火,黑鬼影 支那~印度支那,密支那 高丽棒子 死基佬 死人妖 死同性恋 死黑人
博彩 百家乐 六合彩 时时彩 赌球 赌博网 网上赌场 澳门赌场 线上赌场 真人荷官 冰毒 海洛因 摇头丸 大麻~大麻哈,大麻烦,大麻花,大麻袋,大麻布,大麻绳,大麻子,大麻雀,大麻将 可卡因 枪支出售 代开发票 办假证 刷单返利
sb shabi sabi caonima* cnm cnmb wcnm nmsl nmb rnm tmd mlgb jiba saobi* nima_de
*fuck* *fuuck* fuk fck fcuk* *motherfuck* shit shits shitty shithead* bullshit* bitch* asshole* asshat* dumbass* jackass* arsehole* dickhead* dick dicks cocksucker* cunt* twat twats whore* slut* bastard* wanker* prick pussy pussies son_of_a_bitch suck_my_* blowjob* handjob* cumshot* jerkoff* masturbat* dildo* penis vagina boobs tits porn* hentai rape rapes raped raping rapist* pedo pedophile*
nigger* nigga* faggot* fag fags retard retards retarded tranny trannies kike kikes chink chinks gook gooks spic spics wetback* japs nazi nazis heil_hitler kys kill_yourself cocaine heroin viagra
`
/** Names that would pass for the people who run the game. */
const POSED=/官方|客服|管理员|运营团队|工作人员|系统消息|系统公告|龙哥传说|legendsoflongge|第十三声|thirteenthchime|gamemaster|customerservice/
const POSTS=/^(系统|运营|公告|已注销|gm\d*|admin\d*|administrator|official|moderator|support|system)$/

// Look-alikes: traditional forms and letters of other alphabets.
const TWIN=Object.fromEntries([...'媽妈幹干賤贱雞鸡賭赌頭头殺杀淨净陰阴莖茎強强姦奸賣卖蕩荡婦妇龜龟愛爱亂乱絡络電电視视頻频網网澳澳門门場场腦脑殘残畜畜種种員员統统運运營营團团隊队務务傳传說说擼撸аaеeоoрpсcуyхxіi'].reduce((l,c,i,a)=>i%2?l:[...l,[c,a[i+1]]],[]))
const SOFT={a:'a@4*',e:'e3*',i:'i1!*',o:'o0*',u:'uv*',s:'s$5'},HARD={a:'a@',s:'s$'}
const latin=/[a-z]/,word=/[\p{L}\p{N}]/u
const quote=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')

/** Every character of a text, plain and in order, with where it came from. */
function spell(text){
 const all=[];let i=0
 for(const ch of text){
  for(const c of ch.normalize('NFKC').toLowerCase())all.push({c:TWIN[c]||(c.length>1?'\ufffd':c),i})
  i++
 }
 return all
}
function latinRule(entry){
 const open=entry[0]==='*',on=entry.at(-1)==='*',core=entry.replace(/^\*|\*$/g,'')
 const short=core.length<4,cls=(c,i)=>c==='_'?'[^a-z]{0,3}':'['+(i?SOFT[c]:HARD[c])+']'
 const once=[...core].map((c,i)=>(i?SOFT:HARD)[c]||c==='_'?cls(c,i):quote(c))
 // A letter stands once or drawn out (fuuuck); doubled, it is often another word.
 const each=short?once:once.map((c,i)=>core[i]==='_'?c:c+'(?:'+c+'{2,})?')
 const gap='[^a-z0-9\\p{Script=Han}]{1,3}',spaced=core.length>2&&!core.includes('_')?'|'+once.join(gap):''
 return (open?'[a-z]*':short?'(?<![a-z0-9])':'(?<![a-z])')+'(?:'+each.join('')+spaced+')'+(on?'[a-z]*':short?'(?![a-z0-9])':'(?![a-z])')
}
function compile(list){
 const han=[],roman=[]
 for(const entry of list.replace(/^#.*$/gm,'').split(/\s+/).filter(Boolean)){
  const [raw,but='']=entry.split('~'),w=spell(raw).map(x=>x.c).join('')
  if(!/[\p{L}\p{N}]/u.test(w))continue
  if(/^[a-z0-9*_]+$/.test(w))roman.push(latinRule(w))
  else han.push({w,but:but.split(',').filter(Boolean)})
 }
 return {han,roman:roman.length?new RegExp(roman.join('|'),'gu'):null}
}
/** The stretches of `all` that hit the list, as [first, last] source places. */
function hits(all,rules){
 const out=[],near=all.filter(x=>word.test(x.c)),s=near.map(x=>x.c).join('')
 for(const {w,but} of rules.han)for(let at=s.indexOf(w);at>=0;at=s.indexOf(w,at+1)){
  const end=at+w.length-1
  if(latin.test(w.at(-1))&&near[end+1]?.i===near[end].i+1&&latin.test(near[end+1].c))continue
  if(but.some(p=>{for(let k=p.indexOf(w);k>=0;k=p.indexOf(w,k+1))if(s.startsWith(p,at-k)&&at>=k)return true}))continue
  out.push([near[at].i,near[end].i])
 }
 if(rules.roman)for(const m of all.map(x=>x.c).join('').matchAll(rules.roman))out.push([all[m.index].i,all[m.index+m[0].length-1].i])
 return out
}
const own=compile(LIST)
export class Words{
 /** The operator's own additions; replaces the earlier ones. */
 more(text=''){this.extra=text.trim()?compile(text):null}
 hits(text){const all=spell(text);return [...hits(all,own),...this.extra?hits(all,this.extra):[]]}
 /** The text as others may read it. */
 mask(text){
  const found=this.hits(text)
  if(!found.length)return text
  const chars=[...text]
  for(const [a,b] of found)for(let i=a;i<=b;i++)chars[i]='*'
  return chars.join('')
 }
 /** Why a name cannot be used, or ''. */
 name(name){
  const plain=spell(name).map(x=>x.c).filter(c=>word.test(c)).join('')
  if(POSED.test(plain)||POSTS.test(plain))return '这个名字容易被当成官方人员，请换一个。'
  return this.hits(name).length||this.hits(name.replace(/[\d_]/g,'')).length?'这个名字含有不合适的字词，请换一个。':''
 }
}
