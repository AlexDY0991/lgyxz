/** One hand for everything that stands on the ground. Light falls on bodies
 * in clean steps with cool shadows, a bright edge separates them from the
 * plate behind, and an ink line goes round the silhouette. Old and new models,
 * heroes, foes and townsfolk all pass through here, so they look drawn by the
 * same person and still read when a hero is only a few dozen pixels tall. */
import * as T from 'three'
export const screenInk={value:new T.Vector2(1280,720)},inkWidth={value:1.5},rimBoost={value:1}
/** Steps the light of a finished pixel. `edge` tints the bright side. */
export function cel(shader,edge=[1,.93,.8]){
 shader.uniforms.rimBoost=rimBoost;shader.uniforms.celEdge={value:new T.Color(...edge)}
 shader.fragmentShader='uniform float rimBoost;uniform vec3 celEdge;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  {
   vec3 W=vec3(.3,.59,.11);
   // Paint keeps its hue and gains some: iron and dark cloth are lifted, so
   // they stay readable on a dark floor.
   vec3 paint=max(diffuseColor.rgb,vec3(0.));
   float value=dot(paint,W),lifted=mix(pow(value+.004,.72),value,smoothstep(.25,.8,value))*1.04+.03;
   paint*=lifted/max(value,.012);
   paint=max(vec3(0.),mix(vec3(dot(paint,W)),paint,1.12));
   // What glows by itself (a struck body, fire, ice) is not light falling on it.
   vec3 own=totalEmissiveRadiance;
   float have=dot(max(vec3(0.),outgoingLight-own),W)/max(.05,value);
   float mid=smoothstep(.4,.6,have),top=smoothstep(1.05,1.22,have);
   #if NUM_DIR_LIGHTS>0
    // The sun decides which side is bright. The sky fills every shadow in
    // these scenes, so brightness alone would leave a body one flat colour.
    float sunny=dot(normalize(normal),directionalLights[0].direction);
    mid*=smoothstep(-.16,.14,sunny);top=max(top*.5,smoothstep(.66,.8,sunny))*mid;
   #endif
   vec3 hue=mix(vec3(.58,.6,.92),vec3(1.05,1.,.93),mid);
   vec3 flatten=paint*(mix(.66,.97,mid)+.27*top)*hue+own;
   outgoingLight=mix(outgoingLight,flatten,.86);
   float side=1.-clamp(abs(normal.z),0.,1.);
   float lip=smoothstep(.55,.78,side)*smoothstep(-.4,.4,normal.y+.4*normal.x);
   outgoingLight+=celEdge*lip*(.16+.62*sqrt(max(0.,dot(paint,W))))*rimBoost;
  }
  #include <opaque_fragment>`)
}
/** How much larger than its footprint a body is drawn. Ranges, walls and
 * marks keep their true size; only the figure grows, so it reads on a phone. */
export const stature=u=>u.boss?1.08:u.chief?1.14:1.24
/** The ink line: the same body once more, inside out and a hair larger. */
const inks=new Map()
function inkMaterial(color){
 let m=inks.get(color)
 if(m)return m
 m=new T.MeshBasicMaterial({color,side:T.BackSide,toneMapped:false})
 m.onBeforeCompile=s=>{
  s.uniforms.screenInk=screenInk;s.uniforms.inkWidth=inkWidth
  s.vertexShader='uniform vec2 screenInk;uniform float inkWidth;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec2 out2=-transformedNormal.xy;float far=length(out2);
   if(far>.001)gl_Position.xy+=out2/far*min(1.,far*2.2)*inkWidth*2./screenInk*gl_Position.w;
   gl_Position.z+=.00002*gl_Position.w;`)
 }
 m.customProgramCacheKey=()=>'ink'
 inks.set(color,m);return m
}
export function inkline(mesh,color=0x0d0a12){
 const line=new T.SkinnedMesh(mesh.geometry,inkMaterial(color))
 line.bind(mesh.skeleton,mesh.bindMatrix);line.frustumCulled=false;line.castShadow=line.receiveShadow=false
 line.name='ink';return line
}
