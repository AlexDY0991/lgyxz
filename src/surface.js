import * as T from 'three'
export function forgedSurface(tex){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  for(let i=0;i<4;i++)s.uniforms['surface'+i]={value:tex[i]}
  const vary='varying float materialID; varying float aoValue; varying vec2 clothUV; varying vec3 restPt;\n'
  s.vertexShader='attribute float substance; attribute float access;\n'+vary+s.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nmaterialID=substance;clothUV=uv;aoValue=access;restPt=position;')
  s.fragmentShader=vary+'uniform sampler2D surface0, surface1, surface2, surface3;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float steel=1.-step(.5,materialID);
    float mesh=1.-step(1.5,materialID);
    float cloth=step(1.5,materialID)*(1.-step(2.5,materialID));
    float fur=step(2.5,materialID)*(1.-step(3.5,materialID));
    float wisp=step(4.5,materialID)*(1.-step(5.5,materialID));
    float tone=1.;
    vec2 roughUV=vec2(restPt.x+restPt.z*.706,restPt.y+.093*restPt.z);
    float patina=texture2D(surface3,roughUV*1.07).r;
    float scroll=texture2D(surface0,clothUV*.53).r;
    float relief=scroll;
    if(materialID<.5)tone=clamp(.9+3.1*(scroll-.58)+1.5*(patina-.28),.21,1.91);
    else if(materialID<1.5){relief=texture2D(surface1,clothUV*.29).r;tone=.37+1.4*relief;}
    else if(materialID<2.5){relief=texture2D(surface2,clothUV*.52).r;tone=.32+1.3*relief;}
    else if(materialID<3.5){relief=texture2D(surface3,roughUV*.65).r;tone=.27+2.*relief;}
    if(materialID>5.5)tone=.41+1.8*patina;
    if(materialID>6.5 && materialID<7.5){
     float vf=clothUV.y;
     float vein=abs(sin(clothUV.x*51.+2.8*sin(vf*4.7)+patina*2.2));
     float stains=texture2D(surface3,roughUV*.84).r;
     float ember=pow(1.-vf,4.)+pow(vf,6.);
     relief=stains+vein*.12;
     tone=mix(.74,2.42,stains)*(.65+.54*vein)*(.68+.72*clothUV.x)-.32*ember;
     diffuseColor.rgb*=vec3(1.08,.87+.32*vf,.91+.24*vf);
    }
    if(materialID>7.5){
     vec2 pin=roughUV*vec2(7.9,1.68)+.109*patina;
     float tuft=texture2D(surface3,pin).r;
     relief=tuft+.36*patina;
     tone=clamp(.08+1.79*tuft+1.48*patina,.31,1.61);
    }
    // Broad brushwork: the grain stays a hint, never speckle.
    diffuseColor.rgb*=mix(1.02,tone,.38);
    diffuseColor.rgb*=mix(vec3(.97,.95,.92),vec3(1.02,.99,.90),steel);
    diffuseColor.rgb=mix(diffuseColor.rgb*.72,diffuseColor.rgb,smoothstep(.0,.8,restPt.y));`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=materialID<.5?clamp(.59-.22*(tone-.33),.25,.73):materialID<1.5?.55:materialID<3.5?.88:.73;`)
   .replace('#include <metalnessmap_fragment>',`float metalnessFactor=materialID<.5?.83:materialID<1.5?.61:materialID<3.5?.03:0.;`)
   .replace('#include <normal_fragment_maps>',`
     vec2 scrape=clamp(vec2(dFdx(relief),dFdy(relief)),vec2(-.19),vec2(.19));
     float worn=.2*steel+.14*mesh+.06*fur+.05*cloth+step(6.5,materialID)*.24;
     normal=normalize(normal+vec3(scrape.x,scrape.y,0.)*worn);
    `)
   .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*1.18*wisp;`)
   .replace('#include <opaque_fragment>',`
    float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
    vec3 edgelight=mix(vec3(.46,.55,.62),vec3(1.1,.77,.44),.5-.5*normal.x);
    float edge=smoothstep(-.22,.46,normal.y)*(.098+.17*steel);
    float sheen=pow(max(0.,dot(normal,normalize(vec3(-.55,.78,.28)))),8.);
    outgoingLight+=vec3(.19,.27,.42)*sheen*(.12+.31*steel);
    outgoingLight+=edgelight*fres*edge;
    outgoingLight*=mix(.13+.96*aoValue,1.,wisp);
    outgoingLight=outgoingLight/(1.+max(vec3(0.),outgoingLight-.48)*.49);
    #include <opaque_fragment>`)
 }
 return mat
}

// Two close-up bosses. All grain is attached to undeformed skin coordinates,
// so it follows the limbs. The width filter drops threads before they alias.
export function heirloom(shader,type){
 const finish=type==='watch'?`
   if(materialID>6.5 && materialID<7.5){
    // Dark, tight reeds. The weft winds between the radial splits.
    float radius=length(restPt.xz-vec2(0.,-.023));
    float cane=atan(restPt.z+.023,restPt.x)*10.186;
    float warp=fibre(cane+.11*sin(44.*radius));
    float weft=fibre(radius*41.+.21*warp);
    float wet=smoothstep(.17,.38,patina);
    float stain=smoothstep(.3,.56,radius)*(.52-.31*wet);
    tone=clamp(.38+.44*wet+.21*warp+.24*weft-stain,.16,1.41);
    relief+=.23*weft+.35*warp;
    diffuseColor.rgb*=vec3(1.,.91,.79);
   }else if(steel>.5){
    float oxide=smoothstep(.28,.49,patina);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.125,.099),oxide*.75);
    tone*=.79+.56*oxide;
   }else if(cloth>.5){
    tone*=.59+patina+.24*fibre(roughUV.x*23.);
   }`:type==='whale'?`
   if(fur>.5){
    // Cold water mottling, small pale islands and rolling grey ridges.
    vec2 p=vec2(restPt.x+.38*restPt.y,restPt.z-.31*restPt.y);
    float tide=texture2D(surface3,p*1.43).r;
    float freckles=texture2D(surface3,p*5.4).r;
    float salt=smoothstep(.37,.51,freckles)*smoothstep(.28,.4,tide);
    float flank=smoothstep(.18,.44,abs(restPt.x));
    float groove=fibre(p.x*11.+2.8*tide+.85*sin(p.y*11.));
    float scars=smoothstep(.76,1.,groove)*flank;
    tone=clamp(.38+1.54*tide+.24*groove+.82*salt,.21,1.65);
    diffuseColor.rgb*=vec3(.67,.93,1.08);
    diffuseColor.rgb+=vec3(.25,.36,.34)*salt+vec3(.035,.098,.092)*scars;
    relief+=.48*tide+.24*groove+.17*salt;
   }else if(materialID>6.5&&materialID<7.5){
    float row=fibre(11.*clothUV.y+.09*fibre(15.*clothUV.x));
    tone*=.63+.21*row+.55*patina;
    relief+=.29*row;
   }`:type==='stag'?`
   if(materialID>7.5){
    // Fur follows each tapered lock, from the broad root to the pale tip.
    float strand=clothUV.x*15.+.36*sin(10.*clothUV.y)+.49*patina;
    float comb=fibre(strand)+.46*fibre(2.31*strand+clothUV.y);
    float lock=sin(16.*clothUV.x+patina*3.);
    float tip=smoothstep(.36,1.,clothUV.y);
    tone=clamp(.82+.39*comb+.23*lock+.54*tip+1.85*(patina-.29),.24,1.94);
    diffuseColor.rgb+=vec3(.036,.059,.048)*max(0.,comb+.25)*(.22+tip);
    relief+=.37*comb;
   }else if(materialID>2.5&&materialID<3.5){
    // Deep bark furrows, warm sapwood on broken ridges, cool lichen at forks.
    float ring=clothUV.x*7.+.67*sin(clothUV.y*13.+roughUV.x*3.)+patina*.86;
    float grain=fibre(ring)+.38*fibre(ring*2.7);
    float moss=smoothstep(.32,.53,patina)*(1.-smoothstep(.58,.91,clothUV.y));
    tone=clamp(.83+.61*grain+1.7*(patina-.28)+.46*clothUV.y,.21,1.89);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.058,.136,.098),.79*moss);
    diffuseColor.rgb+=vec3(.12,.078,.034)*max(0.,grain)*.71;
    relief+=.36*grain;
   }`:`
   if(cloth>.5){
    // Indigo twill. The wider diamond repeat survives at phone scale.
    vec2 warp=vec2(restPt.x+.57*restPt.z,restPt.y+.42*restPt.z);
    vec2 bias=vec2(warp.x+warp.y,warp.x-warp.y);
    float weave=fibre(bias.x*43.)+.52*fibre(bias.y*58.);
    float border=max(fibre(bias.x*7.),fibre(bias.y*7.));
    float silk=smoothstep(.75,1.,border);
    float dye=smoothstep(.17,.49,patina);
    float hem=1.-smoothstep(.4,.93,restPt.y);
    tone=clamp(.65+.26*weave+.64*dye+.29*silk-.21*hem,.26,1.73);
    diffuseColor.rgb+=vec3(.056,.048,.024)*silk*dye+vec3(.048,.027,.014)*hem*dye;
    relief+=.23*weave+.12*silk;
   }else if(fur>.5||steel>.5){
    float wear=smoothstep(.27,.52,patina+.04*fibre(restPt.y*24.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.075,.023),.38*(1.-wear));
    tone*=.66+.78*wear;
    relief+=.18*wear;
   }`
 shader.fragmentShader=`float fibre(float t){
  return cos(t*6.283185)*(1.-smoothstep(.19,.51,fwidth(t)));
 }\n`+shader.fragmentShader
  .replace('// Broad brushwork:',finish+'\n    // Broad brushwork:')
  .replace('mix(1.02,tone,.38)','mix(1.02,tone,.83)')
  .replace('float worn=.2*steel+.14*mesh+.06*fur+.05*cloth+step(6.5,materialID)*.24;', 'float worn=.28*mesh+.39*fur+.33*cloth+step(6.5,materialID)*.44;')
}

// Tied to bind-space coordinates, never sliding when the creature turns.
// Painted with the existing patina texture and one shared shader variant.
export function tidemark(shader,kit){
 const cloth=kit.startsWith('scribe')||kit.startsWith('soldier')||kit==='judge'
 const rust=kit==='soldier.mine'||kit==='wisp'||kit==='warden.brass'
 const mineral=kit==='geode'||kit==='hound'||kit==='wyrm.ice'
 shader.uniforms.driftTint={value:new T.Color(rust?0xb56938:mineral?0x79c4ca:cloth?0x83432c:0x368180)}
 shader.fragmentShader='uniform vec3 driftTint;\n'+shader.fragmentShader
  .replace('float roughnessFactor=',`
   if(wisp<.5){
    vec2 grain=vec2(restPt.x+.52*restPt.z,restPt.y+.27*restPt.z);
    float grit=texture2D(surface3,grain*2.53).r;
    vec2 twill=vec2(grain.x+grain.y,grain.x-grain.y);
    float warp=.5+.5*cos(123.*twill.x+.4*sin(twill.y*63.));
    float crossgrain=.5+.5*sin(twill.y*113.);
    float bloom=smoothstep(.26,.49,patina+.28*(grit-.29));
    float highTide=1.-smoothstep(.12,.66,restPt.y+.25*grit);
    float dings=clamp((grit-.27)*3.9,-.61,.74);
    float thread=cloth*(warp+.45*crossgrain-.76);
    float pits=bloom*(.45+.34*steel)+.14*highTide;
    diffuseColor.rgb=mix(diffuseColor.rgb,driftTint*(.34+.88*grit),pits*.79);
    diffuseColor.rgb*=clamp(.97+.48*dings+.48*thread,.44,1.55);
    diffuseColor.rgb+=vec3(.119,.119,.089)*smoothstep(.43,.62,grit)*(.46+highTide);
    relief+=dings*.26+.24*thread;
   }
   float roughnessFactor=`)
}
