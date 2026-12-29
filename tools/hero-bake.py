"""python3 -I tools/hero-bake.py dense.glb thin.mesh out.npz [size]: new paint layout for the thin body, colours taken from the dense one. Needs: numpy pillow scipy xatlas"""
import sys,json,struct,io,numpy as np,xatlas,time
from PIL import Image
from scipy.spatial import cKDTree
src,thin,out=sys.argv[1:4];S=int(sys.argv[4]) if len(sys.argv)>4 else 1024;t0=time.time()
raw=open(src,'rb').read();n=struct.unpack('<I',raw[12:16])[0];d=json.loads(raw[20:20+n]);b=raw[28+n:]
K={5123:np.uint16,5125:np.uint32,5126:np.float32};W={'SCALAR':1,'VEC2':2,'VEC3':3}
def rd(i):
    a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(b,K[a['componentType']],a['count']*W[a['type']],o).reshape(-1,W[a['type']])
p=d['meshes'][0]['primitives'][0];P=rd(p['attributes']['POSITION']).astype(np.float64);UV=rd(p['attributes']['TEXCOORD_0']).astype(np.float64);T=rd(p['indices']).reshape(-1,3).astype(np.int64)
m=d['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index'];im=d['images'][d['textures'][m]['source']];v=d['bufferViews'][im['bufferView']];o=v.get('byteOffset',0)
tex=np.asarray(Image.open(io.BytesIO(b[o:o+v['byteLength']])).convert('RGB'),np.float32);print('paint',tex.shape)
q=json.load(open(thin));V=np.array(q['v'],np.float32).reshape(-1,3);N=np.array(q['n'],np.float32).reshape(-1,3);I=np.array(q['i'],np.uint32).reshape(-1,3);H=V[:,1].max()
# The head gets more of the paint than its size would.
big=V.copy();k=1+1.1*np.clip((V[:,1]/H-.83)/.02,0,1);c=np.array([0,.9*H,0]);big=(c+(V-c)*k[:,None]).astype(np.float32)
at=xatlas.Atlas();at.add_mesh(big,I);co=xatlas.ChartOptions();co.max_cost=3;po=xatlas.PackOptions();po.resolution=S;po.padding=3;po.bilinear=True;at.generate(co,po)
vm,ix,uv=at[0];print('atlas',at.width,at.height,'charts',at.chart_count,'use %.2f'%at.utilization,'verts',len(vm))
V,N=V[vm],N[vm];uv=uv.astype(np.float64)
# Which triangle, and where on it, every texel belongs to.
own=np.full((S,S),-1,np.int64);bar=np.zeros((S,S,3))
XY=uv*S
for f,(a,b_,c_) in enumerate(ix):
    A,B,C=XY[a],XY[b_],XY[c_];lo=np.maximum(np.floor(np.minimum(np.minimum(A,B),C)-1).astype(int),0);hi=np.minimum(np.ceil(np.maximum(np.maximum(A,B),C)+1).astype(int),S)
    if (hi<=lo).any():continue
    gx,gy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);D=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1])
    if abs(D)<1e-9:continue
    w1=((gx-A[0])*(C[1]-A[1])-(C[0]-A[0])*(gy-A[1]))/D;w2=((B[0]-A[0])*(gy-A[1])-(gx-A[0])*(B[1]-A[1]))/D;w0=1-w1-w2
    e=1.2/max(np.sqrt(abs(D)),1);ok=(w0>-e)&(w1>-e)&(w2>-e);s=np.s_[lo[1]:hi[1],lo[0]:hi[0]];inn=(w0>=0)&(w1>=0)&(w2>=0);take=ok&((own[s]<0)|inn)
    own[s][take]=f;bar[s][take]=np.stack([w0,w1,w2],-1)[take]
yy,xx=np.nonzero(own>=0);F=ix[own[yy,xx]];w=bar[yy,xx];pt=(V[F]*w[...,None]).sum(1);nr=(N[F]*w[...,None]).sum(1);nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-9
TA,TB,TC=P[T[:,0]],P[T[:,1]],P[T[:,2]];fn=np.cross(TB-TA,TC-TA);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
tree=cKDTree((TA+TB+TC)/3);_,near=tree.query(pt,k=10,workers=4)
col=np.zeros((len(pt),3),np.float32);best=np.full(len(pt),1e9)
for j in range(near.shape[1]):
    t=near[:,j];a=TA[t];e1=TB[t]-a;e2=TC[t]-a;r=pt-a;d11=(e1*e1).sum(1);d12=(e1*e2).sum(1);d22=(e2*e2).sum(1);r1=(r*e1).sum(1);r2=(r*e2).sum(1);D=d11*d22-d12*d12+1e-18
    u=np.clip((d22*r1-d12*r2)/D,0,1);v_=np.clip((d11*r2-d12*r1)/D,0,1);s=np.maximum(u+v_,1);u/=s;v_/=s
    x=a+e1*u[:,None]+e2*v_[:,None];dist=np.linalg.norm(x-pt,axis=1)+.02*(1-(fn[t]*nr).sum(1))*H
    g=dist<best;best[g]=dist[g];tu=UV[T[t[g]]];uvp=tu[:,0]*(1-u[g]-v_[g])[:,None]+tu[:,1]*u[g][:,None]+tu[:,2]*v_[g][:,None]
    fx=np.clip(uvp[:,0]%1*tex.shape[1]-.5,0,tex.shape[1]-1.001);fy=np.clip(uvp[:,1]%1*tex.shape[0]-.5,0,tex.shape[0]-1.001);x0=fx.astype(int);y0=fy.astype(int);ax=(fx-x0)[:,None];ay=(fy-y0)[:,None]
    col[g]=(tex[y0,x0]*(1-ax)+tex[y0,x0+1]*ax)*(1-ay)+(tex[y0+1,x0]*(1-ax)+tex[y0+1,x0+1]*ax)*ay
img=np.zeros((S,S,3),np.float32);full=np.zeros((S,S),bool);img[yy,xx]=col;full[yy,xx]=True
# Bleed past the edges so that small mip levels stay clean.
from scipy.ndimage import distance_transform_edt
_,(iy,ixx)=distance_transform_edt(~full,return_indices=True);img=img[iy,ixx]
np.savez(out,v=V.astype(np.float32),n=N.astype(np.float32),i=ix.astype(np.uint32),uv=uv.astype(np.float32),img=img.clip(0,255).astype(np.uint8));print('done %.1fs'%(time.time()-t0))
