/** Trial: a hero drawn from a painted 8-direction sheet instead of the 3D
 * model. Only used with ?sprite in the address (see terrain.js), to judge how
 * painted sprites sit on the map before more frames are made. */
import * as T from 'three'
import { link } from './core.js'

const sheets={1:{file:'sprites/longge_idle',cols:4,rows:2,foot:1-507/576,tall:406/576}}
const cache=new Map()
const texture=file=>{
 if(!cache.has(file)){
  const t=new T.TextureLoader().load(link(file))
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  cache.set(file,t)
 }
 return cache.get(file)
}
export const hasSprite=type=>!!sheets[type]&&/[?&]sprite\b/.test(globalThis.location?.search||'')

// Sheet order S, SE, E, NE, N, NW, W, SW; game yaw 0 faces +y (down the screen).
export function makeSprite(type,height=Number(globalThis.SPRITE_HEIGHT)||2.15){
 const s=sheets[type],map=texture(s.file).clone()
 map.repeat.set(1/s.cols,1/s.rows)
 const material=new T.SpriteMaterial({map,transparent:true,alphaTest:.05,depthWrite:false})
 const sprite=new T.Sprite(material),space=new T.Group()
 const h=height/s.tall,w=h*512/576
 sprite.center.set(.5,s.foot);sprite.scale.set(w,h,1);sprite.renderOrder=2
 space.add(sprite)
 // The engine sets the emissive colour on hits; here it tints the sprite.
 const mesh={material:{emissive:new T.Color()}}
 let gait=0,move=0,shown=-1
 const pose=(yaw,speed,sec,dt,action='',phase=0,dying=0)=>{
  const i=((Math.round(yaw/(Math.PI/4))%8)+8)%8
  if(i!==shown){shown=i;map.offset.set((i%s.cols)/s.cols,1-(Math.floor(i/s.cols)+1)/s.rows)}
  move+=(Math.min(1,speed/50)-move)*(1-Math.exp(-dt*12))
  gait+=dt*11*move
  const strike=/attack|Q|E|R|shot|slam/.test(action)&&phase>0&&phase<1?Math.sin(Math.PI*phase):0
  const bob=Math.abs(Math.sin(gait))*.07*move+Math.sin(sec*2.3)*.012*(1-move)
  sprite.position.y=bob
  material.rotation=Math.sin(gait)*.05*move+(dying?-1.2*Math.min(1,dying):0)
  sprite.scale.set(w*(1+strike*.06),h*(1-strike*.04+Math.sin(sec*2.3)*.006*(1-move)),1)
  material.opacity=dying?.55:1
  const e=mesh.material.emissive
  material.color.setRGB(1+e.r*2,1+e.g*2,1+e.b*2)
 }
 return {space,pose,mesh,size:1,setScale(){},dispose(){material.dispose();map.dispose();space.removeFromParent()}}
}
