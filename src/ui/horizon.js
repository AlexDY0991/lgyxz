/** Harbor bronze. Static engraving is rasterized once per dial size. */
import {makeCanvas,arc,dot,poly,line,lozenge,tau,glowAt} from '../ink.js'
import {vert,horiz,trim,gold,ivory} from './base.js'
import {brush,reading} from './type.js'
import {either,tr} from '../tongue.js'

const dials=new Map()
export function dial(g,x,y,r,compass=false){
 const key=r+(compass?'N':'')
 let art=dials.get(key)
 const d=Math.ceil(r+18)
 if(!art){
  art=makeCanvas(4*d)
  const b=art.getContext('2d')
  b.scale(2,2);b.translate(d,d)
  const gilt=vert(b,-r,r*2,'#fff0ba','#aa7341','#e7c288','#73502d','#e9c780')
  arc(b,r+3,'#090e14',10)
  arc(b,r+3,gilt,7.5)
  arc(b,r+3,'#142329',5.2)
  arc(b,r+1,'#634923',1)
  for(let i=0;i<64;i++){
   b.rotate(tau/64)
   if(i%16===15){
    poly(b,[-13,-r-5,0,-r-13,13,-r-5,4,-r-5,0,-r+1,-4,-r-5],'#372214')
    poly(b,[-12,-r-5,0,-r-11,12,-r-5,0,-r-7],'#f8dc9d')
    lozenge(b,0,-r-5,5,'#ffdd8f',compass&&i===63?'#e07a44':'#4b9b9b')
   }else if(i%8===7)lozenge(b,0,-r-3,3.7,'#e3be81','#9e6433')
   else line(b,[0,-r-5,0,-r-(i%2?1:3)],i%2?'#d9b87f':'#85704a',1)
  }
  dials.set(key,art)
 }
 g.drawImage(art,x-d,y-d,2*d,2*d)
}
export function ribbon(v,x,y,w,h,on=false){
 const g=v.g
 v.rect(x,y,w,h,horiz(g,x,w,on?'#244644fb':'#09141aed','#0d202be8','#0d1c26d9','#11242d00'))
 for(const k of [y,y+h-1])v.rect(x,k,w,1.3,horiz(g,x,w,'#795635','#efd195','#97754470','#c4ad7000'))
 v.rect(x,y,2,h,vert(g,y,h,'#754823','#ffe3a3','#755735'))
}
// A clapper and two gilded eaves repeat the roof of the tower on the sheet.
export function bell(g,x,y,s){
 g.save();g.translate(x,y);g.scale(s,s)
 poly(g,[0,-20,16,-3,16,3,0,20,-16,3,-16,-3],'#181614')
 lozenge(g,0,0,21,'#bd904f','#102330')
 lozenge(g,0,0,18,'#805531','#173744')
 dot(g,0,-10,2,gold);dot(g,0,9,2.3,'#eb9665')
 poly(g,[-8,6,-5,2,-4,-5,0,-9,4,-5,5,2,8,6],vert(g,-8,15,'#ffedb5','#b27b3b','#f6d195'))
 line(g,[-8,-4,0,-9,8,-4],ivory,1.6);line(g,[-5,3,5,3],'#6c351f',1.4)
 g.restore()
}
export function objective(v,goal){
 const g=v.g
 const hint=v.lines(goal.hint,303,either(14.5,18),reading,500)
 const rows=hint.slice(0,3)
 if(hint.length>3)rows[2]+='…'
 const down=Math.max(0,rows.length-1)*20
 v.goalDown=down
 const h=(goal.step?91:69)+down
 const on=v.action('objective','指引目标',24,60,354,h,()=>v.app.track())
 ribbon(v,24,60,388,h,on)
 bell(g,47,84,.88)
 v.text(goal.title,70,83,either(18,20),on?ivory:gold,'left',reading,600,.15,300,true)
 rows.forEach((row,i)=>v.text(row,70,108+i*20,either(14.5,18),'#eee4ce','left',reading,500,0,303))
 if(goal.step)v.text(goal.step,70,130+down,either(13.5,16.5),'#a7d7c5','left',reading,500,.25,296)
}
export function toolTray(v,x,y,w,h){
 const g=v.g
 trim(g,x,y,w,h,'#3c291e','#071019ed',8,3)
 trim(g,x,y,w,h,vert(g,y,h,'#e4c083','#63462a','#99744d'),vert(g,y,h,'#23383ff2','#0a1620ef','#081218f7'),8,1.5)
 trim(g,x+4,y+4,w-8,h-8,'#bca07744',null,5,1)
 v.rect(x+6,y+2,w-12,1.2,horiz(g,x,w,'#c8985100','#f2d293','#c8985100'))
}
export function gemFrame(g,x,y,k,lit){
 g.save();g.translate(x+k/2,y+k/2)
 const a=k/2
 if(lit)glowAt(g,'#ffac55',0,0,k,.28)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  g.save();g.scale(sx,sy)
  poly(g,[a-12,a+1,a-2,a+1,a+1,a-2,a+1,a-12,a-3,a-4],lit?'#f9cc80':'#b89561')
  line(g,[a-10,a,a-3,a,a,a-3,a,a-10],lit?'#fff1a9':'#eed6a8',1)
  g.restore()
 }
 g.restore()
}
// Measure exactly the letters the current locale draws. Keep temporary status
// text clear of a long custom name even when switching languages while playing.
export function identity(v,me,role,status,x,y,w){
 const g=v.g
 const name=tr(me.name),size=either(19,22)
 g.save();g.font=v.canvasFont(size,reading,600)
 const nw=Math.min(w*.39,Math.ceil(g.measureText(name).width)+3)
 g.restore()
 v.text(name,x,y,size,ivory,'left',reading,600,0,nw,true)
 const room=w-nw-20
 lozenge(g,x+nw+7,y,3,gold,'#71401b')
 v.text(role,x+nw+18,y,either(14,17),'#e7cc9e','left',reading,500,0,room,true)
 if(status)v.text(status,x,y-27,16,'#a0e6c7','left',reading,600,.2,w,true)
}
export function place(v,zone,x,y,width){
 v.text(zone,x,y,either(29,23),ivory,'left',brush,600,either(2,1.4),width,true)
}
