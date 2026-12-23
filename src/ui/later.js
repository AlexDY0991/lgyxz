/** Pages that are parts of their own (build.mjs): says so while one arrives,
 * then hands it over. `load` is the import itself, so the build can see it. */
import {antique} from './base.js'
const parts={}
export function later(v,id,title,w,h,load){
 const q=parts[id]||={say:''}
 if(q.page)return q.page
 if(!q.say){q.say='正在打开…';load().then(m=>{q.page=m},()=>{q.say='没有打开，请检查网络'})}
 const {x,y}=v.shell(title,'',w,h)
 v.center(q.say,x+w/2,y+h/2-14,26,antique,1)
 if(q.say[0]==='没')v.button(id+'Retry','重试',x+w/2-110,y+h/2+38,220,72,()=>q.say='',true)
}
