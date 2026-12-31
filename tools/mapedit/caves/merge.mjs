// node tools/mapedit/caves/merge.mjs <folder> 71 72 … : works out the footing of
// each floor and puts it, with the places by name and the lamps that clay.mjs
// left in <folder>/kNN.big.png.lamps.json, into src/maps/caves.json.
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('./',import.meta.url)),file=here+'../../../src/maps/caves.json',[dir,...ids]=process.argv.slice(2),all=JSON.parse(fs.readFileSync(file))
const inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if(p[i+1]>y!==p[j+1]>y&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c}
for(const id of ids){
 execFileSync(process.execPath,[here+'shape.mjs','p'+id,dir+'/'+id+'.shape.json'],{cwd:here})
 const s=JSON.parse(fs.readFileSync(dir+'/'+id+'.shape.json'))
 // Only what stands on a floor is in anybody's way; what lies within another need not be told twice.
 let h=s.holes.filter(([x,y,a,b])=>a>4&&s.floors.some(f=>[[0,0],[a,0],[-a,0],[0,b],[0,-b]].some(([u,v])=>inside(f,x+u,y+v))))
 h=h.filter((q,i)=>!h.some((o,j)=>j!==i&&(o[2]>q[2]||o[2]===q[2]&&j<i)&&Math.hypot((q[0]-o[0])/Math.max(1,o[2]-q[2]*.8),(q[1]-o[1])/Math.max(1,o[3]-q[3]*.8))<1))
 // Neighbours in a list are neighbours in the room: it packs smaller so.
 const lamps=JSON.parse(fs.readFileSync(dir+'/k'+id+'.big.png.lamps.json')),far=[];for(const l of lamps)if(!far.some(o=>Math.hypot(o[0]-l[0],o[1]-l[1])<46))far.push(l.map(Math.round))
 // A place by name must have room to stand: the nearest spot that has.
 const free=(x,y)=>[[0,0],[17,0],[-17,0],[0,12],[0,-12]].every(([u,v])=>s.floors.some(f=>inside(f,x+u,y+v)))&&!h.some(([a,b,c,d])=>((x-a)/(c+18))**2+((y-b)/(d+14))**2<1)
 for(const [name,m] of Object.entries(s.marks||{})){if(/h$|Name$/.test(name)&&name!=='h')continue;const [x,y]=m.map(v=>v*1.8);find:for(let r=0;r<150;r+=6)for(let a=0;a<24;a++){const X=x+Math.cos(a/12*Math.PI)*r,Y=y+Math.sin(a/12*Math.PI)*r;if(free(X,Y)){if(r>40)console.log(id,name,'moved',r);s.marks[name]=[Math.round(X/1.8),Math.round(Y/1.8)];break find}}}
 all[id]={rooms:s.rooms,floors:s.floors,holes:h,ways:[],marks:s.marks,lamps:far}
}
fs.writeFileSync(file,JSON.stringify(all));console.log(fs.statSync(file).size)
