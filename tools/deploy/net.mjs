/** 看最近的网络状况。在服务器上用 longge-net 运行，游戏不用停。
 * 游戏每五分钟记一行（server.mjs lines），只有人数和毫秒数，没有名字。 */
import {readFileSync} from 'node:fs'
import {realpathSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export function read(text){
 const out=[]
 for(const s of text.split('\n')){
  const i=s.indexOf('{"net":');if(i<0)continue
  try{out.push(JSON.parse(s.slice(i)).net)}catch{}
 }
 return out
}
/** One plain sentence: where to look first. */
export function verdict(list){
 const l=list.filter(r=>r.n>0);if(!l.length)return '还没有记录。有人在线五分钟后再看。'
 const sum=k=>l.reduce((a,r)=>a+r[k],0),n=sum('n'),out=[]
 if(l.some(r=>r.hitch>250))out.push('服务器自己停顿过，最长 '+Math.max(...l.map(r=>r.hitch))+' 毫秒。所有人会一起卡，先看服务器的处理器和硬盘。')
 if(sum('rough')/n>.4||sum('far')/n>.5)out.push('一半左右的人网络都不好，多半是服务器带宽不够，或者离玩家太远。')
 else if(sum('rough')||sum('far'))out.push('只有少数人网络不好，多半是他们自己的 Wi-Fi 或手机信号。')
 if(sum('slow')/n>.2)out.push('有些人是设备画面跑不动，不是网络。请他们在设置里把画质调低。')
 return out.join('\n')||'网络正常。'
}
export function table(list){
 const at=t=>new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
 return list.map(r=>`${at(r.t)}  在线 ${r.n} 人  延迟一般 ${r.ms} / 最高 ${r.worst} 毫秒  延迟高 ${r.far} 人  时快时慢 ${r.rough} 人  画面跑不动 ${r.slow} 人  服务器最长停顿 ${r.hitch} 毫秒`).join('\n')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
 const list=read(readFileSync(0,'utf8')).slice(-Math.max(1,+process.argv[2]||24))
 if(list.length)console.log(table(list)+'\n')
 console.log(verdict(list))
}
