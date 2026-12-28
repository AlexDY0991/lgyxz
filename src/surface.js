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
