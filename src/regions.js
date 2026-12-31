/** Visual presets belong to scenes, not their shared illustration or story chapter.
 * Reuse the existing sun, sky, earth bounce, key intensity, rim and rim power. */
const scenes=new Map()
function preset(ids,id,light,haze,shade,glint,options){
 const region={id,light,haze,shade,glint,...options}
 for(const i of ids)scenes.set(i,region)
}
preset([1],'field',[0xffdfa0,0xb0d2e5,0x544733,2.55,0xc1ebff,1.46],[.99,.87,.61,.21],
 [.79,.94,.99],[1.14,1.05,.91],{effect:1})
preset([112],'dusk',[0xffcca8,0xacc7e9,0x51414e,2.31,0xffcd97,1.52],[.9,.57,.49,.29],
 [.68,.76,.99],[1.14,.91,.91])
preset([113],'night',[0xcbddff,0x8fadde,0x514055,2.28,0x9cdfff,1.75],[.23,.44,.74,.33],
 [.49,.71,1.07],[.78,.96,1.16],{surface:'stone',air:'night'})
preset([8],'harbour',[0xffdfad,0xadd8f5,0x5b4941,2.42,0x9beaff,1.52],[.75,.89,.97,.22],
 [.76,.92,1.07],[1.13,1.06,.95],{effect:2})
preset([3,11,13,24],'tide',[0xc9f6ff,0xa1c6ce,0x5e4944,2.52,0xffc284,1.76],[.43,.78,.8,.31],
 [.68,.94,1.01],[1.02,1.09,1.07],{effect:3,surface:'stone'})
// The bell foundry retains its actual furnace, unlike the rest of the court.
preset([7,12,14,25,26,27],'throne',[0xffc59e,0x94b0db,0x913d24,2.34,0xff823d,1.83],[.76,.34,.19,.19],
 [.72,.83,1.15],[1.13,.97,.83],{effect:4})
preset([70],'rift',[0xdfedff,0x9faade,0x524971,2.4,0x9aefff,1.83],[.43,.48,.9,.28],
 [.95,.88,1.26],[1.09,1.06,1.12],{surface:'stone',air:'rift'})
preset([52],'snow',[0xe5f4ff,0xb6caef,0x746b71,2.31,0xffd19a,1.56],[.81,.92,1,.36],
 [.74,.93,1.17],[.99,1.04,1.1],{air:'snow'})
preset([53],'sand',[0xffdaa3,0xb8d9f8,0x925739,2.48,0xffe4ad,1.52],[.98,.76,.5,.33],
 [.83,.89,1.04],[1.11,1.05,.84],{effect:5,surface:'sand',air:'sand'})
// Under the isles: lantern light on the near side, crystal light on the far.
preset([71,72,73],'cave',[0xffd9a6,0x8f9cc8,0x3a3340,2.3,0xb79bff,1.9],[.5,.42,.72,.24],
 [.84,.88,1.12],[1.08,1.01,.95],{surface:'stone',air:'cave'})
// The hold: lamp gold over deep water. The bones: pale, with sea light in them.
preset([74,75],'hold',[0xffd6a0,0x7fa6bd,0x40352c,2.4,0x9be0ff,1.7],[.55,.72,.8,.26],
 [.82,.95,1.04],[1.1,1.03,.92],{surface:'stone',air:'cave'})
preset([76,77],'bone',[0xf6ecd6,0x8fb4cc,0x4a4350,2.4,0x9be8ff,1.75],[.62,.86,.95,.28],
 [.84,.95,1.08],[1.04,1.03,1],{surface:'stone',air:'cave'})
preset([78,79],'underice',[0xe2f2ff,0x9ec4ea,0x55607a,2.35,0xffd19a,1.6],[.6,.85,1,.34],
 [.8,.95,1.14],[1,1.04,1.09],{surface:'stone',air:'cave'})
// The first cellar is painted at full depth already: `grade` keeps its cold
// daylight and lamp light as they are instead of opening the shadows.
preset([80],'crypt',[0xf4ead8,0x93a4c6,0x463e46,2.3,0xaecbff,1.75],[.62,.66,.82,.12],
 [.94,.97,1.05],[1.02,1.01,.99],{surface:'stone',air:'cave',grade:[.9,.012,1.06,.3]})
preset([81,82],'crypt',[0xffdcae,0x93a4c6,0x463e46,2.35,0xaecbff,1.75],[.62,.66,.82,.26],
 [.84,.91,1.1],[1.1,1.03,.93],{surface:'stone',air:'cave'})
preset([83,84,85],'buried',[0xffdcaa,0xa7a8b8,0x6e4a33,2.42,0xffd79a,1.6],[.92,.72,.48,.28],
 [.9,.91,1],[1.1,1.03,.88],{surface:'sand',air:'cave'})
preset([86,87],'glass',[0xffd690,0x8b8fc0,0x5c3c30,2.42,0xffc66a,1.8],[1,.76,.4,.32],
 [.88,.88,1.08],[1.12,1.03,.86],{surface:'sand',air:'cave'})
preset([503,623,633],'longnight',[0xd5e2ff,0x7f95cf,0x3d3a55,2.3,0xffc98a,1.8],[.34,.42,.72,.3],
 [.86,.93,1.12],[1.04,1.02,.98],{surface:'stone',air:'night'})
const base={id:'base',shade:[1,1,1],glint:[1,1,1]}
export const themeFor=z=>scenes.get(z.id)||base
export const hot=z=>z.mood==='fire'&&!themeFor(z).surface

// Small tufts on the 30 plate, away from paths and solid trunks.
export const meadow=[
 [1129,2235,1144,2224,1167,2236,1172,2250,1146,2256],
 [1197,2138,1212,2113,1236,2136,1231,2162,1212,2173],
 [1494,2257,1513,2247,1537,2260,1525,2279,1498,2273],
 [1629,2166,1647,2143,1665,2155,1657,2174,1633,2179]
]

// Reuse the existing samples. No second fullscreen pass. Grade only the plate,
// before spells, torchlight, contact shadows, characters and warning marks.
export const regionalGLSL=`
 if(yule==0.){
  color*=mix(lowTint,highTint,smoothstep(.12,.72,l));
  if(scenery>0.){
   if(effect==1.){
    float leaf=smoothstep(.39,.78,cloud*.55+n*.45);
    color*=mix(vec3(1.05,1.025,.99),vec3(.75,.87,.91),leaf);
    color+=vec3(1.,.84,.46)*smoothstep(.46,.87,rays)*(.12+.14*l)*(1.-screen.y);
   }else if(effect==2. && mask.r>.01){
    float gleam=smoothstep(.54,.86,wave);
    float ribbon=max(0.,1.-abs(m.x-844.+(wave-.5)*56.)/27.);
    color+=mask.r*gleam*(vec3(.048,.094,.124)+vec3(.53,.29,.08)*ribbon);
   }else if(effect==3.){
    float wet=smoothstep(.17,.56,l)*smoothstep(.32,.79,n);
    color+=vec3(.06,.17,.18)*wet*(1.-mask.r);
    color+=vec3(.29,.12,.035)*max(0.,albedo.r-albedo.b);
   }else if(effect==4.){
    float coals=smoothstep(.21,.62,albedo.r-albedo.b);
    color+=vec3(.22,.135,.036)*coals*(.56+.44*sin(m.y*.31+t*1.7+n*4.));
   }else if(effect==5.){
    color=mix(color,vec3(.98,.74,.45),.19*smoothstep(.32,.86,n)*(1.-screen.y));
   }
  }
 }`
