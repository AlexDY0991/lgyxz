/** Foreground parts of a painted plate (arches, railings, shelves) that a
 * hero can walk behind. Each is a standing card along the object's foot line,
 * painted with the very pixels of the plate under it, so it writes depth: a
 * unit north of the line is hidden by it, a unit south of it is drawn over it.
 *
 * Zone data: covers:[[x0,y0,x1,y1, ...outline]] in map coordinates, where
 * x0,y0-x1,y1 is where the object stands on the floor and the outline traces
 * the object as it is painted. The large maps' outlines are long and only the
 * renderer reads them, so they come with it, by painting: maps/covers.json,
 * written by tools/mapedit/covers.py. */
import * as T from 'three'
import { S, U, sizeOf } from './core.js'
import LARGE from './maps/covers.json' with { type: 'json' }

/** Canvas for a whole-map mask: one pixel per map unit, but no wider than
 * 1800, so a large map's masks stay small on a phone. */
export function maskCanvas(z){
 const [w,h]=sizeOf(z),k=Math.min(1,1800/w),c=document.createElement('canvas')
 c.width=Math.round(w*k);c.height=Math.round(h*k)
 const ctx=c.getContext('2d');ctx.scale(k,k);return [c,ctx,k]
}

export function coverShader(paint){
 return paint
  .replace('varying vec2 screen;','uniform vec2 res;uniform sampler2D coverMask;uniform vec2 coverGrid;uniform float coverId;vec2 screen;')
  .replace('void main(){',`void main(){
 screen=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y);
 // One texel is a good eight pixels on screen. Red says whose it is, alpha how
 // much of it the outline fills: blended, the edge is a line and not a stair.
 // A thin edge cannot tell its own number: only a half-full texel is asked.
 vec2 at=(box.xy+screen*box.zw)*coverGrid-.5,cell=floor(at),part=at-cell;float full=0.,mine=0.;
 for(int i=0;i<4;i++){
  vec2 o=vec2(mod(float(i),2.),floor(float(i)*.5)),w=mix(1.-part,part,o);
  vec4 hit=texture2D(coverMask,(cell+o+.5)/coverGrid);
  full+=w.x*w.y*hit.a;mine=max(mine,step(.45,hit.a)*step(abs(hit.r*255.-coverId),1.4));
 }
 if(full<.5||mine<.5)discard;`)
}

export class Covers{
 constructor(scene,uniforms,fragment){
  this.scene=scene;this.cards=[];this.u=uniforms;this.fragment=fragment
  this.walker={value:new T.Vector2(-100,-100)}
  this.res={value:new T.Vector2(1,1)};this.mask={value:null};this.grid={value:new T.Vector2(1,1)}
 }
 reset(z){
  for(const c of this.cards){c.geometry.dispose();c.material.dispose();c.removeFromParent()}
  this.cards=[];this.mask.value?.dispose();this.mask.value=null
  const list=z.covers||LARGE[z.art]||[]
  if(!list.length)return
  const [c,g]=maskCanvas(z);g.imageSmoothingEnabled=false
  // Numbers stand apart: a canvas rounds the colour of a half-filled texel, and
  // the neighbour's number there cut pieces out of people in front of a wall.
  const apart=Math.floor(255/list.length)
  list.forEach((cover,i)=>{
   const pts=cover.slice(4)
   g.fillStyle=`rgb(${(i+1)*apart},0,0)`;g.beginPath()
   for(let j=0;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1])
   g.closePath();g.fill()
  })
  const mask=this.mask.value=new T.CanvasTexture(c)
  mask.flipY=false;mask.minFilter=mask.magFilter=T.NearestFilter;mask.generateMipmaps=false;this.grid.value.set(c.width,c.height)
  list.forEach((cover,i)=>{
   const [x0,y0,x1,y1]=cover,pts=cover.slice(4)
   // Wide enough to take in the whole outline on screen, tall enough for its top.
   const xs=pts.filter((_,j)=>j%2===0),left=Math.min(x0,...xs)-4,right=Math.max(x1,...xs)+4
   const at=x=>y0+(y1-y0)*(x1===x0?0:(x-x0)/(x1-x0))
   const a=new T.Vector3(left/U,0,at(left)/(U*S)),b=new T.Vector3(right/U,0,at(right)/(U*S))
   const geo=new T.BufferGeometry().setFromPoints([
    new T.Vector3(a.x,-3,a.z),new T.Vector3(b.x,-3,b.z),new T.Vector3(b.x,30,b.z),new T.Vector3(a.x,30,a.z)])
   geo.setIndex([0,1,2,0,2,3])
   // Paint is identical to the floor except over an actor. Blend only
   // the two dense crowns around the local hero, before floor warnings.
   // Bridge rails, masonry and units in front keep their normal depth.
   const canopy=z.canopies?.includes(i)
   const material=new T.ShaderMaterial({
    uniforms:{...this.u,walker:this.walker,res:this.res,coverMask:this.mask,coverGrid:this.grid,coverId:{value:(i+1)*apart}},
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:canopy?'uniform vec2 walker;\n'+this.fragment.replace('gl_FragColor=vec4(color,1.);',`
      float d=length((m-walker)*vec2(1.,.68));
      gl_FragColor=vec4(color,mix(.30,1.,smoothstep(8.,24.,d)));`):this.fragment,
    side:T.DoubleSide,transparent:!!canopy,depthWrite:!canopy,forceSinglePass:true
   })
   // Reject cards outside the camera before issuing a draw. In a large
   // field the majority of foreground silhouettes are in distant tiles.
   const card=new T.Mesh(geo,material)
   if(canopy)card.renderOrder=-20
   this.scene.add(card);this.cards.push(card)
  })
 }
 follow(p){
  if(p)this.walker.value.set(p.x,p.y-13-(p.lift||0)*U*Math.sqrt(1-S*S))
  else this.walker.value.set(-100,-100)
 }
 size(w,h){this.res.value.set(w,h)}
}
