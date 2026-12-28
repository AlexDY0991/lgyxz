/** The words of a boss's three moments (src/spotlight.js), by its kind. They say
 * what can be seen, never who the eighth keeper is. */
import {serif,ui,ivory,pale,gold,horiz} from './base.js'
import {BEATS} from '../spotlight.js'
import {glowAt,line,lozenge,px,out} from '../ink.js'
const words={
 stag:['钟片长进了它的角里。它疼了三天。','鹿角裂开一道缝，里面有光。','钟片从角上落下来。它终于能睡一会儿了。'],
 curator:['它撕掉了一页，然后忘了自己的脸。','书架上的字，一行一行不见了。','最后，它把那一页还给了你。'],
 warden:['敲钟的人走了。它还在守。','钟声乱了拍子。','它站着，不再动了。守完了。'],
 wyrm:['它把清晨吞了下去，不肯吐出来。','天边漏出一线亮。','清晨从它的胸口里流了出来。'],
 whale:['它背着一座钟楼，游了很久很久。','云海翻了个身。','云海平静下来。它继续往前游。'],
 watch:['打更的人。更数总是差一下。','灯笼一盏接一盏地灭。','他把灯放在了地上。'],
 keeper:['书上没有他的名字。','指针走得更快了。','楼里安静下来。'],
 judge:['他手里的锤子，还没有落下。','两边的秤盘都在抖。','锤子落了地。没有人受罚。'],
 host:['住店可以。账，今晚结清。','炉火矮了下去。','账本合上了。'],
 mute:['嘘。','连风声都没有了。','它让开了。'],
 peddler:['你的时间，我出个价。','他口袋里的钟，一起响了。','他把钟一口一口摆回地上。'],
 sandman:['你站过的地方，它都记得。','沙子往上流。','沙漏倒了过来，重新开始。']
}
export const lineOf=(kind,beat)=>words[kind]?.[['meet','turn','fell'].indexOf(beat)]||''
export function bossCard(v,s,now){
 const t=now-s.at,long=s.gone?Math.min(BEATS[s.beat],s.gone-s.at+520):BEATS[s.beat]
 if(t<0||t>=long)return
 const g=v.g,pad=!!v.app.pad,still=!v.app.settings.motion,fell=s.beat==='fell',meet=s.beat==='meet'
 const lead=fell?620:meet?240:60,a=px((t-lead)/340)*px((long-t)/420)
 if(a<=0)return
 const k=still?1:out(px((t-lead)/900)),x=v.W/2,y=v.H-(pad?222:236),w=(pad?560:500)*(.55+.45*k),text=lineOf(s.kind,s.beat)
 g.save();g.globalAlpha=a
 glowAt(g,'#030306',x,y+14,pad?470:430,.9,pad?150:128)
 if(meet){
  v.text(s.name,x,y-8,pad?58:46,ivory,'center',serif,700,(pad?10:8)+(1-k)*14,pad?640:600,true)
  line(g,[x-w/2,y+32,x+w/2,y+32],horiz(g,x-w/2,w,'#d9ab6200','#ffd99a','#d9ab6200'),1.4);lozenge(g,x,y+32,5,gold,'#3a2418')
  v.text(text,x,y+62,pad?25:18,'#efdcb8','center',ui,500,.6,pad?640:560,true)
 }else{
  if(fell)v.text(s.name,x,y-20,pad?25:18,gold,'center',serif,600,4,pad?600:460,true)
  line(g,[x-w/2,y+4,x+w/2,y+4],horiz(g,x-w/2,w,'#d9ab6200',fell?'#ffd99a':'#e58a6a','#d9ab6200'),1.2)
  v.text(text,x,y+38,pad?(fell?33:28):(fell?26:21),fell?ivory:pale,'center',serif,600,1.4,pad?660:600,true)
 }
 g.restore()
}
