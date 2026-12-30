// Prints one zone's walkable grid for floor.py: every cell a hero can reach
// from where the zone starts, and every point or pack that stands off it.
// Run: node tools/mapedit/floor.mjs <zone>
import '../../src/lands.js'
import { zones } from '../../src/world.js'
import { Grid } from '../../src/nav.js'
import { sizeOf } from '../../src/core.js'
const n=+process.argv[2],z=zones[n],[w,h]=sizeOf(z),g=new Grid(z),at=g.nearest(z.spawn?.[0]??z.points[0].x,z.spawn?.[1]??z.points[0].y)
const seen=new Uint8Array(g.cells.length),q=[g.key(at.x,at.y)];seen[q[0]]=1
while(q.length){const k=q.pop();for(const d of [1,-1,g.W,-g.W])if(g.cells[k+d]&&!seen[k+d]){seen[k+d]=1;q.push(k+d)}}
const off=[...z.points,...z.packs].filter(p=>!seen[g.key(p.x,p.y)]).map(p=>[p.id,p.name||'',p.x,p.y])
console.log(JSON.stringify({w,h,art:z.art??n,W:g.W,cell:g.MW/g.W,open:g.cells.reduce((n,c)=>n+!!c,0),reached:seen.reduce((n,c)=>n+c,0),off,seen:seen.join('')}))
