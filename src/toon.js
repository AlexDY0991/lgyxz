/** One light for everything that stands on the ground. It rolls round a body
 * from warm to cool without a step or an ink line, metal keeps its shine, and a
 * fine bright edge above lifts the figure off the plate behind. Heroes, foes
 * and townsfolk all pass through here, so they belong to the same picture as
 * the eight hero paintings. */
import * as T from 'three'
const rimBoost={value:1}
/** Lights a finished pixel. `edge` tints the bright side. */
export function cel(shader,edge=[1,.93,.8]){
 shader.uniforms.rimBoost=rimBoost;shader.uniforms.celEdge={value:new T.Color(...edge)}
 shader.fragmentShader='uniform float rimBoost;uniform vec3 celEdge;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  {
   vec3 W=vec3(.3,.59,.11);
   vec3 paint=max(diffuseColor.rgb,vec3(0.));
   float value=dot(paint,W),lifted=mix(pow(value+.003,.84),value,smoothstep(.2,.7,value))+.012;
   paint*=lifted/max(value,.01);paint=mix(vec3(dot(paint,W)),paint,.94);
   vec3 own=totalEmissiveRadiance;
   float have=dot(max(vec3(0.),outgoingLight-own),W)/max(.05,value);
   // Light rolls round a body without a step: warm where the sun lies,
   // blue where the sky fills in, a little glow where the two meet.
   float sunny=.5;
   #if NUM_DIR_LIGHTS>0
    sunny=dot(normalize(normal),directionalLights[0].direction);
   #endif
   float roll=smoothstep(-.75,1.,sunny)*mix(.45,1.,smoothstep(.2,.95,have));
   vec3 hue=mix(vec3(.44,.51,.6),vec3(1.16,1.08,.94),roll);
   vec3 soft=paint*hue*(.56+.8*roll)+paint*vec3(.16,.07,.03)*exp(-18.*(roll-.42)*(roll-.42))+own;
   float shine=smoothstep(.25,.75,metalnessFactor);
   // Metal keeps its own reflections; cloth, hide and hair take the painter's light.
   outgoingLight=mix(min(outgoingLight,vec3(2.2)),soft,mix(.66,.3,shine));
   float side=1.-clamp(abs(normal.z),0.,1.);
   // A fine moonlit edge above, a soft fall into shade below.
   float edge=side*side*side;
   outgoingLight*=1.-.34*edge*smoothstep(.25,-.5,normal.y);
   outgoingLight+=mix(vec3(.56,.66,.66),celEdge,smoothstep(-.3,.6,normal.x*-1.))*edge*smoothstep(-.15,.7,normal.y+.3*abs(normal.x))*(.08+.36*sqrt(max(0.,dot(paint,W))))*rimBoost;
  }
  #include <opaque_fragment>`)
}
/** How much larger than its footprint a body is drawn. Ranges, walls and
 * marks keep their true size; only the figure grows, so it reads on a phone. */
export const stature=u=>u.boss?1.08:u.chief?1.14:1.24
