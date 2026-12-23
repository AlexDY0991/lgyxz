/** A wall of the game's own icons, sliding past in depth. */
import {T,AR,rnd} from './engine.js'
export class Gear{
 async open(){
  if(this.scene)return;const n=51,pic=await Promise.all(Array.from({length:n},(_,i)=>new Promise((y,x)=>{const m=new Image();m.onload=()=>y(m);m.onerror=x;m.src='/public/g'+String(i+1).padStart(2,'0')+'.webp'})))
  const s=this.scene=new T.Scene(),edge=['#ffb347','#c58bff','#69b8ff','#ffd98a'];this.rows=[]
  for(let r=0;r<5;r++){const c=document.createElement('canvas');c.width=4096;c.height=228;const g=c.getContext('2d');for(let i=0;i<18;i++){const x=i*227.5+14,k=(r*18+i*7+r*5)%n,e=edge[Math.floor(rnd(i+r*20)*4)];g.shadowColor=e;g.shadowBlur=20;g.fillStyle=e;g.fillRect(x+6,20,188,188);g.shadowBlur=0;g.fillStyle='#0b0908';g.fillRect(x+9,23,182,182);g.drawImage(pic[k],x+13,27,174,174)}
   const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(36,2.0),new T.MeshBasicMaterial({map:t,transparent:true}));m.material.color.setScalar(1.05);m.position.y=(2-r)*2.02;s.add(m);this.rows.push(m)}
  this.cam=new T.PerspectiveCamera(34,AR,.1,100)
 }
 pose(u){this.rows.forEach((m,i)=>{m.material.map.offset.x=(i%2?-1:1)*(.02+u*.035)});this.cam.position.set(-3.4+u*1.2,-2.6+u*.5,9.6-u*.5);this.cam.lookAt(0,.1,0);this.cam.rotation.z=-.09+.02*u}
}
