/** Trial: a hero drawn from a painted 8-direction sheet instead of the 3D
 * model. Only used with ?sprite in the address (see terrain.js), to judge how
 * painted sprites sit on the map before more frames are made. */
import * as T from 'three'
import { link } from './core.js'

// Every sheet of a hero is 4 x 2 cells of one size (wide = cell width / height),
// feet on the same line (foot, from the bottom) and the same standing height (tall).
const poses=['idle','walk_a','walk_b','attack_wind','attack_hit','bash','guard','hurt','down']
const sheets={1:{name:'longge',cols:4,rows:2,wide:512/576,foot:1-507/576,tall:406/576}}
const cache=new Map()
// Clones of a texture only upload once their own version moves, so each
// clone is marked when the shared image arrives.
const texture=file=>{
 if(!cache.has(file)){
  const entry={clones:[],ready:false}
  entry.base=new T.TextureLoader().load(link(file),()=>{entry.ready=true;entry.clones.forEach(c=>{c.needsUpdate=true})})
  entry.base.colorSpace=T.SRGBColorSpace;entry.base.anisotropy=4
  cache.set(file,entry)
 }
 const entry=cache.get(file),c=entry.base.clone()
 entry.clones.push(c);if(entry.ready)c.needsUpdate=true
 return c
}
/** Which painted pose to show for the engine's action, its phase and the unit's state. */
function choose(action,phase,state,dead,move,gait){
 if(dead)return 'down'
 const live=phase>0&&phase<1
 if(live&&/^attack|^shot|^slam/.test(action))return phase<.32?'attack_wind':phase<.88?'attack_hit':'idle'
 if(live&&action==='Q')return phase<.25?'guard':phase<.9?'bash':'idle'
 if(live&&action==='R')return phase<.4?'attack_wind':'attack_hit'
 if(live&&action==='dodge')return 'bash'
 if(live&&action==='guard'||state.block)return 'guard'
 if(state.flash>0)return 'hurt'
 if(move>.25){const beat=Math.floor(gait/Math.PI*2)%4;return beat===0?'walk_a':beat===2?'walk_b':'idle'}
 return 'idle'
}
export const hasSprite=type=>!!sheets[type]&&/[?&]sprite\b/.test(globalThis.location?.search||'')

// Sheet order S, SE, E, NE, N, NW, W, SW; game yaw 0 faces +y (down the screen).
export function makeSprite(type,height=Number(globalThis.SPRITE_HEIGHT)||2.15){
 const s=sheets[type],maps={}
 for(const n of poses){const m=maps[n]=texture('sprites/'+s.name+'_'+n);m.repeat.set(1/s.cols,1/s.rows)}
 const material=new T.SpriteMaterial({map:maps.idle,transparent:true,alphaTest:.05,depthWrite:false})
 const sprite=new T.Sprite(material),space=new T.Group()
 const h=height/s.tall,w=h*s.wide
 sprite.center.set(.5,s.foot);sprite.scale.set(w,h,1);sprite.renderOrder=2
 space.add(sprite)
 // The engine sets the emissive colour on hits; here it tints the sprite.
 const mesh={material:{emissive:new T.Color()}}
 let gait=0,move=0
 const pose=(yaw,speed,sec,dt,action='',phase=0,dying=0,alt=0,state={})=>{
  const i=((Math.round(yaw/(Math.PI/4))%8)+8)%8
  move+=(Math.min(1,speed/50)-move)*(1-Math.exp(-dt*12))
  gait+=dt*9*move
  const map=maps[choose(action,phase,state,dying,move,gait)]
  material.map=map
  map.offset.set((i%s.cols)/s.cols,1-(Math.floor(i/s.cols)+1)/s.rows)
  // A few painted frames per action, so code supplies the in-between motion:
  // a lean into the walk, a lunge into each strike, a squash on impact and a
  // recoil when struck.
  const live=phase>0&&phase<1,fx=Math.sin(yaw),fz=Math.cos(yaw)
  const strike=live&&/^attack|^slam|^R/.test(action),shove=live&&(action==='Q'||action==='dodge')
  const reach=strike?.2*Math.sin(Math.PI*Math.min(1,Math.max(0,(phase-.22)/.7))):shove?.34*Math.sin(Math.PI*phase):0
  const hit=strike?Math.max(0,1-Math.abs(phase-.4)/.12):0,hurt=!live&&state.flash>0?Math.min(1,state.flash*5):0
  sprite.position.set(fx*(reach-.1*hurt),Math.abs(Math.sin(gait*2))*.035*move+Math.sin(sec*2.3)*.01*(1-move),fz*(reach-.1*hurt))
  material.rotation=-fx*(.07*move+(shove?.1*Math.sin(Math.PI*phase):0)-.08*hurt)
  sprite.scale.set(w*(1+.05*hit),h*(1-.06*hit+Math.sin(sec*2.3)*.006*(1-move)),1)
  material.opacity=dying?.8:1
  const e=mesh.material.emissive
  material.color.setRGB(1+e.r*2,1+e.g*2,1+e.b*2)
 }
 return {space,pose,mesh,size:1,setScale(){},dispose(){material.dispose();Object.values(maps).forEach(m=>m.dispose());space.removeFromParent()}}
}
