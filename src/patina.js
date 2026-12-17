/**
 * Diffuse accessibility for small articulated meshes. Project rest-pose
 * geometry through a Fibonacci hemisphere and store the visible sky fraction
 * per vertex. Computed once per archetype. No light-map or network dependency.
 */
import * as T from 'three'

export function diffuseAccess(g){
 const verts=g.attributes.position.array,norms=g.attributes.normal.array,n=verts.length/3
 const size=112,mask=new Float32Array(size*size)
 const X=new Float32Array(n),Y=new Float32Array(n),Z=new Float32Array(n)
 const light=new Float32Array(n),weight=new Float32Array(n)
 const tri=g.index.array
 g.computeBoundingSphere()
 const radius=g.boundingSphere.radius,scale=(size*.48)/radius
 const center=g.boundingSphere.center
 for(let i=0;i<14;i++){
  const y=(i+.25)/14*1.51-.49,d=Math.sqrt(1-y*y),theta=i*2.39996323
  const u=Math.cos(theta),v=Math.sin(theta)
  const dx=d*u,dz=d*v
  mask.fill(-1000)
  for(let k=0,a=0;k<n;k++,a+=3){
   const p=(verts[a]-center.x)*scale,q=(verts[a+1]-center.y)*scale,r=(verts[a+2]-center.z)*scale
   X[k]=p*v-r*u+size*.5
   Y[k]=-p*u*y+q*d-r*v*y+size*.5
   Z[k]=p*dx+q*y+r*dz
  }
  for(let j=0;j<tri.length;j+=3){
   const a=tri[j],b=tri[j+1],c=tri[j+2]
   const x=X[a],yy=Y[a],z=Z[a],bx=X[b]-x,by=Y[b]-yy,cx=X[c]-x,cy=Y[c]-yy
   const dot=bx*cy-by*cx
   if(Math.abs(dot)<.05)continue
   const minX=Math.ceil(Math.min(x,X[b],X[c])),maxX=Math.max(x,X[b],X[c])
   const minY=Math.ceil(Math.min(yy,Y[b],Y[c])),maxY=Math.max(yy,Y[b],Y[c])
   for(let l=minY;l<=maxY;l++)for(let k=minX;k<=maxX;k++){
    const i1=((k-x)*cy-(l-yy)*cx)/dot
    const i2=(bx*(l-yy)-by*(k-x))/dot
    if(i1>=0&&i2>=0&&i1+i2<=1){
     let p=l*size+k,vv=z+i1*(Z[b]-z)+i2*(Z[c]-z)
     if(vv>mask[p])mask[p]=vv
    }
   }
  }
  for(let k=0,a=0;k<n;k++,a+=3){
   let f=dx*norms[a]+y*norms[a+1]+dz*norms[a+2]
   if(f<=0)continue
   f*=.77+.23*y
   let j=Math.round(X[k])+size*Math.round(Y[k])
   const diff=mask[j]-Z[k]
   weight[k]+=f
   light[k]+=f*(diff<=.88?1:diff<2.7?.18:.01)
  }
 }
 const access=new Float32Array(n),color=g.attributes.color.array
 for(let k=0;k<n;k++){
  const v=light[k]/Math.max(.13,weight[k]),ny=norms[k*3+1]
  const sky=.21+.79*Math.pow(v,1.16)
  access[k]=.17+sky*(.72+.18*ny)
  const a=3*k
  const variable=Math.sin(verts[a]*7.1+verts[a+1]*19)*.047
  color[a]*=1+variable;color[a+1]*=.99+variable*.5;color[a+2]*=.98-variable*.33
 }
 g.setAttribute('access',new T.BufferAttribute(access,1))
}
