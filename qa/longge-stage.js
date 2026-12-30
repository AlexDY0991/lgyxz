import {heroes,playable} from '../src/core.js'
import {Bells} from '../src/sound.js'
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {makeActor,setFabric} from '../src/models.js'
import {loadBodies,bodyFor,rigs} from '../src/bodies.js'

async function start(){
 const canvas=document.querySelector('canvas')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.1
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.01,50)
 const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(env,.035).texture;scene.environmentIntensity=.65;env.dispose();pm.dispose()
 const light=(c,i,x,y,z)=>{
  const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l);return l
 }
 const key=light(0xffebce,2.9,4,6,4)
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.009
 Object.assign(key.shadow.camera,{left:-2,right:2,top:3,bottom:-1})
 key.shadow.camera.updateProjectionMatrix()
 light(0xffad68,3.8,2,3,-4);light(0xc3dcff,2.4,-4,2,-2)
 scene.add(new T.HemisphereLight(0xcbdfff,0xe4bca2,.75))
 const plane=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.5}))
 plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane)
 const bronze=new T.MeshStandardMaterial({color:0x826044,metalness:.79,roughness:.42})
 const slate=new T.MeshStandardMaterial({color:0x191c25,metalness:.18,roughness:.73})
 for(const [r,y,depth,material] of [[1,-.105,.12,slate],[1.01,-.051,.018,bronze],[.986,-.022,.044,slate]]){
  const disk=new T.Mesh(new T.CylinderGeometry(r,r,depth,96),material)
  disk.position.y=y;disk.receiveShadow=true;scene.add(disk)
 }
 for(const radius of [.84,.94]){
  const edge=new T.Mesh(new T.TorusGeometry(radius,.005,6,96),bronze)
  edge.rotation.x=-Math.PI/2;scene.add(edge)
 }
 plane.position.y=-.17
 const tx=new T.TextureLoader()
 setFabric(await Promise.all([0,1,2,3].map(i=>tx.loadAsync(CHIME_FILES['surface'+i]))))
 const plain=new Map(Object.keys(rigs).map(n=>[+n,makeActor(+n)])),original=plain.get(1)
 await loadBodies(true)
 if(!bodyFor(1))throw Error('未加载龙哥模型')
 const hero=makeActor(1)
 let actor=hero,action=0,yaw=-.22,pitch=.125,zoom=false,spin=false,paused=false,t=0,drag,settle=false
 scene.add(actor.space)
 const roster=document.querySelector('select'),compare=document.getElementById('compare')
 const cast=new Map([[1,hero]])
 let id=1,slow=false
 for(const n of playable)roster.add(new Option(heroes[n-1].name+' · '+heroes[n-1].role,n))
 const melee=()=>[1,3,11,12].includes(id)
 function choose(n){
  id=n;roster.value=n
  if(!cast.has(n))cast.set(n,makeActor(n))
  scene.remove(actor.space);actor=cast.get(n);scene.add(actor.space)
  compare.disabled=!bodyFor(n);compare.textContent='原模型';compare.classList.remove('on')
  document.querySelector('h1').textContent=heroes[n-1].name
  document.querySelector('p').textContent=n===1?'重甲　·　方天画戟':heroes[n-1].role+(bodyFor(n)?'　·　新模型':'')
  buttons[2].textContent=[1,11].includes(n)?'举盾':melee()?'格挡':'守护'
  buttons[3].textContent=n===3?'直拳':melee()?'横扫':[2,9].includes(n)?'拉弓':'普攻'
  buttons[4].textContent=melee()?'重击':heroes[n-1].skills[0].name
  buttons[9].textContent=melee()?'连招':'连射'
  t=0;settle=paused
 }
 const bells=new Bells()
 const listen=()=>{if(!bells.active)bells.enable(true);return bells.tracks}
 document.getElementById('music').onchange=e=>listen()?.setTrack(e.target.value)
 document.getElementById('pick').onclick=()=>listen()?.speak('pick'+id)
 document.getElementById('ult').onclick=()=>{listen()?.speak('ult'+id);buttons[8].click()}
 roster.onchange=()=>{choose(+roster.value);if(bells.active)bells.tracks.speak('pick'+id)}
 function resize(){
  renderer.setSize(innerWidth,innerHeight)
  const ratio=innerWidth/innerHeight,h=(zoom?.77:action>2?1.84:1.66)*Math.max(1,(action>2?.91:.68)/ratio)
  Object.assign(camera,{left:-h*ratio,right:h*ratio,top:h,bottom:-h})
  camera.updateProjectionMatrix()
 }
 window.onresize=resize;resize()
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!drag)return
  yaw+=(e.clientX-drag[0])*.01;pitch=T.MathUtils.clamp(pitch+(e.clientY-drag[1])*.005,-.15,1.2)
  drag=[e.clientX,e.clientY]
 }
 canvas.onlostpointercapture=()=>drag=null
 const toggle=(id,cb)=>{document.getElementById(id).onclick=e=>e.target.classList.toggle('on',cb(e.target))}
 toggle('slow',()=>slow=!slow)
 toggle('spin',()=>spin=!spin)
 toggle('pause',b=>{paused=!paused;b.textContent=paused?'继续':'暂停';return paused})
 toggle('view',b=>{zoom=!zoom;b.textContent=zoom?'全身':'近景';resize();return zoom})
 toggle('compare',b=>{
  scene.remove(actor.space);actor=actor===plain.get(id)?cast.get(id):plain.get(id);scene.add(actor.space)
  b.textContent=actor===plain.get(id)?'新模型':'原模型';return actor===plain.get(id)
 })
 const buttons=[...document.querySelectorAll('nav button')]
 buttons.forEach((b,i)=>b.onclick=()=>{buttons[action].classList.remove('on');action=i;t=0;settle=paused;resize();b.classList.add('on')})
 let last=performance.now()
 function draw(now){
  const dt=paused?0:Math.min(.06,(now-last)/1000)*(slow?.32:1)
  last=now;t+=dt
  if(spin)yaw+=dt*.65
  const cy=zoom?1.42:action>2?1.15:1.08
  camera.position.set(-6*Math.sin(yaw)*Math.cos(pitch),cy+6*Math.sin(pitch),6*Math.cos(yaw)*Math.cos(pitch))
  camera.lookAt(0,cy,0)
  const speed=action===1?75:action===5?23:action===6?(t%2.4<1.3?84:0):action===7?61:0
  const facing=action===7?Math.PI*Math.floor(t/1.35):0
  let move=['','','guard',melee()?'attack':'shot',melee()?'attack3':'Q','','','','R','','dodge','impact',''][action]
  let phase=Math.min(1,(t%1.9)/1.35)
  if(action===9){
   const elapsed=t%2.35
   const i=elapsed<.62?0:elapsed<1.24?1:2
   phase=(elapsed-i*.62)/(melee()?(i===2?.5:.38):.42)
   move=phase<1?(melee()?['attack','attack2','attack3'][i]:'shot'):''
   if(!move)phase=0
  }
  if(action===10||action===11){
   phase=(t%1.4)/(action===10?.32:.35)
   if(phase>=1){phase=0;move=''}
  }
  actor.pose(facing,speed,t,settle?.55:dt,move,move?phase:0,action===12&&t%3<2.35)
  settle=false
  renderer.render(scene,camera)
  requestAnimationFrame(draw)
 }
 if(location.hash==='#qa')window.stage={hero,original,makeActor,
  // Extra ankle height of a body that wears heels.
  get heel(){const r=rigs[id];return r&&actor!==plain.get(id)?r.ankle*r.stand/r.height-.087:0},choose,bells,get actor(){return actor},set:(a,v,p,sec)=>{buttons[action].classList.remove('on');action=a;buttons[a].classList.add('on');yaw=v;pitch=p;t=sec;paused=true;settle=true;resize()}}
 draw(last)
}
start().catch(e=>{document.querySelector('p').textContent=e.message;console.error(e)})
