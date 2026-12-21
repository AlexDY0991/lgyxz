import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {makeActor,setFabric} from '../src/models.js'
import {loadBodies,bodyFor} from '../src/bodies.js'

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
 const original=makeActor(1)
 await loadBodies(true)
 if(!bodyFor(1))throw Error('未加载龙哥模型')
 const hero=makeActor(1)
 let actor=hero,action=0,yaw=-.22,pitch=.125,zoom=false,spin=false,paused=false,t=0,drag,settle=false
 scene.add(actor.space)
 function resize(){
  renderer.setSize(innerWidth,innerHeight)
  const ratio=innerWidth/innerHeight,h=(zoom?.77:action>2?1.9:1.61)*Math.max(1,(action>2?1.18:.66)/ratio)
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
 toggle('spin',()=>spin=!spin)
 toggle('pause',b=>{paused=!paused;b.textContent=paused?'继续':'暂停';return paused})
 toggle('view',b=>{zoom=!zoom;b.textContent=zoom?'全身':'近景';resize();return zoom})
 toggle('compare',b=>{
  scene.remove(actor.space);actor=actor===hero?original:hero;scene.add(actor.space)
  b.textContent=actor===hero?'原模型':'高精版';return actor===original
 })
 const buttons=[...document.querySelectorAll('nav button')]
 buttons.forEach((b,i)=>b.onclick=()=>{buttons[action].classList.remove('on');action=i;t=0;settle=paused;resize();b.classList.add('on')})
 let last=performance.now()
 function draw(now){
  const dt=paused?0:Math.min(.06,(now-last)/1000)
  last=now;t+=dt
  if(spin)yaw+=dt*.65
  const cy=zoom?1.42:action>2?1.27:1.12
  camera.position.set(-6*Math.sin(yaw)*Math.cos(pitch),cy+6*Math.sin(pitch),6*Math.cos(yaw)*Math.cos(pitch))
  camera.lookAt(0,cy,0)
  actor.pose(0,action===1?75:0,t,settle?.55:dt,['','','guard','attack','attack3'][action],action>2?Math.min(1,(t%1.9)/1.35):0)
  settle=false
  renderer.render(scene,camera)
  requestAnimationFrame(draw)
 }
 if(location.hash==='#qa')window.stage={hero,original,set:(a,v,p,sec)=>{action=a;yaw=v;pitch=p;t=sec;paused=true;settle=true;resize()}}
 draw(last)
}
start().catch(e=>{document.querySelector('p').textContent=e.message;console.error(e)})
