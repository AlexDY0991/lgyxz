#!/usr/bin/env python3
"""用一个现成的身体改出另一位角色：改身材比例、按部位重新上色。
  python3 -I tools/recast.py public/models/cuimin.glb luna public/models/xiaoyue.glb
  python3 -I tools/recast.py public/models/cuimin.glb lark public/models/xingge.glb
  也能只改颜色：winter / camellia / blaze（发色和衣服往新立绘靠）
沈汐 30 级才开放，她的身体先借给龙小月和柳行歌；有了专属模型就换掉。"""
import sys,json,struct,io
import numpy as np,cv2
from PIL import Image
src,who,out=sys.argv[1:4]
raw=open(src,'rb').read();n=struct.unpack('<I',raw[12:16])[0];doc=json.loads(raw[20:20+n]);blob=raw[28+n:]
views=[bytearray(blob[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]) for v in doc['bufferViews']]
KIND={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};WIDE={'SCALAR':1,'VEC2':2,'VEC3':3}
def read(i):
    a=doc['accessors'][i];t=KIND[a['componentType']];w=WIDE[a['type']];o=a.get('byteOffset',0)
    return np.frombuffer(bytes(views[a['bufferView']]),t,a['count']*w,o).reshape(-1,w).copy()
prim=doc['meshes'][0]['primitives'][0];at=prim['attributes']
pos,nor,uv,part=(read(at[k]) for k in('POSITION','NORMAL','TEXCOORD_0','_PART'));tri=read(prim['indices']).reshape(-1,3);part=part[:,0].round().astype(int)
old=pos.copy()
def stretch(y,stops):
    """stops: [(到这个高度, 这一段的倍数)...]"""
    r=np.zeros_like(y);lo=0;base=0
    for hi,k in stops:
        r=np.where(y>lo,base+(np.minimum(y,hi)-lo)*k,r);base+=(hi-lo)*k;lo=hi
    return r
x,y,z=pos.T
if who=='luna':
    head=np.clip((y-.955)/.05,0,1)*(np.abs(x)<.12);c=np.array([0,.985,0]);H=1.56
    legs=[(.62,.80),(.985,.85),(2,1.)]
    ny=stretch(y,legs);cy=stretch(np.array([.985]),legs)[0]
    bw=.93;k=1+(H-1)*head
    pos=np.stack([x*np.where(head>0,k,bw),cy+(ny-cy)*k,z*np.where(head>0,k,bw)],1);G=1.06
elif who=='lark':
    legs=[(.62,1.03),(.985,1.02),(2,.99)];ny=stretch(y,legs)
    chest=np.exp(-((y-.86)/.10)**2);waist=np.exp(-((y-.74)/.07)**2);head=np.clip((y-.97)/.04,0,1)
    kx=1+.20*np.clip((y-.72)/.16,0,1)*(1-head)+.13*waist
    front=(z>.0)&(part!=5)
    pos=np.stack([x*kx,ny,np.where(front,z*(1-.30*chest),z*1.05)],1);G=1
else:legs=[(2,1.)];G=1                                   # 只改颜色，身材不动
pos=(pos*G).astype(np.float32)
# 法线跟着新的形状重新算，再和原来的混合，衣褶还在
def normals(p):
    f=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]]);m=np.zeros_like(p);[np.add.at(m,tri[:,i],f) for i in range(3)]
    _,r=np.unique(np.round(old*1e4).astype(int),axis=0,return_inverse=True);r=r.ravel();s=np.zeros((r.max()+1,3));np.add.at(s,r,m);s=s[r];return s/np.maximum(np.linalg.norm(s,axis=1,keepdims=True),1e-9)
d=normals(pos)-normals(old);nor=nor+d.astype(np.float32);nor/=np.maximum(np.linalg.norm(nor,axis=1,keepdims=True),1e-9)
# ——— 贴图上每个点属于哪个部位、在身体的哪里 ———
tx=doc['textures'][doc['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]
im=doc['images'][tx['source'] if 'source' in tx else next(iter(tx['extensions'].values()))['source']]
tex=np.asarray(Image.open(io.BytesIO(bytes(views[im['bufferView']]))).convert('RGB')).astype(np.float32)/255;N=tex.shape[0]
where=np.full((N,N),-1,np.int32);P=(uv%1*N)
for i,t in enumerate(tri):
    q=P[t]
    if np.ptp(q,axis=0).max()<N/2:cv2.fillConvexPoly(where,np.round(q*16).astype(np.int32),i,shift=4)
fill=where>=0;_,lab=cv2.distanceTransformWithLabels((~fill).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
ys,xs=np.where(fill);pick=np.zeros(lab.max()+1,np.int64);pick[lab[ys,xs]]=where[ys,xs];face=pick[lab]
mid=old[tri].mean(1);X,Y,Z=(mid[:,i][face] for i in range(3));T=np.array([np.bincount(part[t]).argmax() for t in tri])[face]
hsv=cv2.cvtColor(tex,cv2.COLOR_RGB2HSV);h,s,v=hsv[...,0]/360,hsv[...,1],hsv[...,2];lum=tex@np.array([.3,.59,.11])
def hexc(c):return np.array([int(c[i:i+2],16) for i in(1,3,5)])/255
res=tex.copy()
def dye(m,color,keep=.75,ref=None,soft=1.2):
    """m 里的颜色换成 color，明暗跟着原来的画。"""
    if m.sum()<30:return
    r=ref or np.median(lum[m]);k=np.clip(lum/max(r,.02),.25,1.9)**keep
    new=np.clip(hexc(color)*k[...,None],0,1);w=cv2.GaussianBlur(m.astype(np.float32),(0,0),soft)[...,None];w=np.where(m[...,None],np.maximum(w,.85),w*.0)
    res[:]=res*(1-w)+new*w
teal=(h>.36)&(h<.60)&(s>.16);goldy=(h>.06)&(h<.16)&(s>.42)&(v>.35);cream=~teal&~goldy&(v>.45)
dark=(lum<.36)
hair=((T==2)|(T==5))&dark&(h<.12)|((T==2))
skin_=(T==5)&~hair
hand=(T==4)&(Y<.665)&~teal&(np.abs(X)>.2)
neck=(T==0)&(Y>.955)&(np.abs(X)<.07)&~teal
body=~hair&~skin_&~hand&~neck
if who=='luna':
    dye(hair,'#23212f',.55,soft=.8)
    dye(body&teal&((T==3)|(Z<-.03)|(T==7)),'#9fd9b6',.55)          # 蛾翼披风
    dye(body&teal&~((T==3)|(Z<-.03)|(T==7))&(T!=1),'#3f5da6',.6)    # 上衣
    dye(body&cream&((T==4)|(T==6)),'#4767b2',.6)                      # 袖子
    dye(body&cream&(T==0),'#4767b2',.6);dye(body&cream&(T==3),'#4a6cb8',.6)
    dye(body&cream&(T==1),'#d9dced',.6);dye(body&teal&(T==1),'#6f83bd',.6)
    dye(goldy&(T==5)&(Y>1.02),'#cfd8ee',.7);dye(body&goldy,'#d5dcf0',.7);dye(body&goldy&(np.abs(Y-.735)<.022),'#b0353c',.6)  # 红绳腰带
    dye(body&(T==7)&~teal,'#cfeedd',.6)
elif who=='lark':
    dye(hair,'#33241d',.55,soft=.8)
    dye(body&teal&(T!=1)&(Z<.02),'#5c1a24',.7);dye(body&teal&(T!=1)&(Z>=.02),'#661d28',.7)
    dye(body&teal&(T==1),'#6a4428',.65)
    dye(body&cream&((T==4)|(T==6)),'#64202a',.6);dye(body&cream&(T==0)&(np.abs(X)>.035),'#e8dcc4',.6)
    dye(body&cream&(T==0)&(np.abs(Y-.735)<.03),'#1b4644',.6);dye(body&cream&(T==3),'#1b4644',.6)
    m=skin_|hand|neck;t=np.array([.93,.80,.70]);w=cv2.GaussianBlur((m&~dark).astype(np.float32),(0,0),1.5)[...,None];res[:]=res*(1-w)+res*t*w
elif who=='winter':
    dye(((T==2)|(T==5))&(h<.12)&(s>.25)&(lum<.62),'#372b28',.75,soft=.8)
elif who=='camellia':
    dye(((T==2)|(T==5))&(h<.11)&(s>.45)&(lum<.62),'#4a2118',.8,soft=.8)
elif who=='blaze':
    tan=(h>.03)&(h<.19)&(s<.62)&~((T==4)|(T==5))
    dye(tan&((T==0)|(T==3)),'#1b2238',.8);dye(tan&(T==7),'#1a1c28',.85)
    dye(((h>.6)|(h<.02))&(s>.25)&(T!=5)&(T!=4)&(lum<.3)&~((h<.04)|(h>.95)),'#1c2542',.8)
    dye((T==0)&(Y>.885)&(Y<.975)&~((h>.03)&(h<.09)&(v>.55)),'#8c1c24',.7)
buf=io.BytesIO();Image.fromarray((np.clip(res,0,1)*255).astype(np.uint8)).save(buf,'WEBP',quality=84,method=6);views[im['bufferView']]=bytearray(buf.getvalue());im['mimeType']='image/webp'
def put(i,a):
    acc=doc['accessors'][i];o=acc.get('byteOffset',0);b=a.astype(KIND[acc['componentType']]).tobytes();views[acc['bufferView']][o:o+len(b)]=b
    if 'min' in acc:acc['min']=a.min(0).tolist();acc['max']=a.max(0).tolist()
put(at['POSITION'],pos);put(at['NORMAL'],nor)
data=bytearray()
for v,b in zip(doc['bufferViews'],views):
    while len(data)%4:data.append(0)
    v['byteOffset']=len(data);v['byteLength']=len(b);data+=b
while len(data)%4:data.append(0)
doc['buffers']=[{'byteLength':len(data)}];j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(data))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(data),0x004E4942)+bytes(data))
def g(v):return round(float(stretch(np.array([v]),legs)[0])*G,3)
def up(v):return round(float(cy+(stretch(np.array([v]),legs)[0]-cy)*H)*G,3) if who=='luna' else g(v)
print(who,'height',round(float(pos[:,1].max()),3),{k:g(v) for k,v in dict(hips=.63,chest=.74,neck=.985,shoulderY=.93,elbowY=.80,wristY=.674,fingersY=.57,hipY=.62,knee=.35,ankle=.10,toe=.05,waist=.76,yokeA=.77,yokeB=.80,collarB=1.0).items()},'x',round(G*(.93 if who=='luna' else 1),3))
if len(sys.argv)>4:Image.fromarray((np.clip(res,0,1)*255).astype(np.uint8)).save(sys.argv[4])
