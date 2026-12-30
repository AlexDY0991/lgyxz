#!/usr/bin/env python3
"""把模型的头发改成立绘上的发色，别的颜色一点不动。
  python3 -I tools/hair.py public/models/dawn.glb dawn 出.glb
只认“头发和头”这两个部位（body.py 打的标签 2 和 5）里偏棕的深色，脸、发饰、衣服都不碰。"""
import sys,json,struct,io
import numpy as np,cv2
from PIL import Image
# 暗处、中间、高光三个颜色；高光带一点冷光，黑发才不是死黑
TONES={'dawn':('#0f0d12','#2b2429','#77707c'),'melody':('#0f0c12','#2c222a','#7a6a78'),
 'blaze':('#0b0a0f','#231f27','#6b6875'),'camellia':('#170c09','#3a2017','#80543c')}
src,who,out=sys.argv[1:4]
raw=open(src,'rb').read();n=struct.unpack('<I',raw[12:16])[0];doc=json.loads(raw[20:20+n]);blob=raw[28+n:]
views=[blob[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in doc['bufferViews']]
KIND={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};WIDE={'SCALAR':1,'VEC2':2,'VEC3':3}
def read(i):
    a=doc['accessors'][i];t=np.dtype(KIND[a['componentType']]);w=WIDE[a['type']];b=views[a['bufferView']];step=doc['bufferViews'][a['bufferView']].get('byteStride',t.itemsize*w);o=a.get('byteOffset',0)
    return np.stack([np.frombuffer(b,t,w,o+step*k) for k in range(a['count'])]).astype(float)
prim=doc['meshes'][0]['primitives'][0];at=prim['attributes']
part=read(at['_PART'])[:,0].round().astype(int);tri=read(prim['indices']).astype(int).reshape(-1,3);pos=read(at['POSITION'])
uv=read(at['TEXCOORD_0']);uv/=65535 if doc['accessors'][at['TEXCOORD_0']]['componentType']==5123 else 1
im=doc['images'][0];tex=np.asarray(Image.open(io.BytesIO(views[im['bufferView']])).convert('RGB')).astype(np.float32)/255;N=tex.shape[0]
def paint(faces):
    m=np.zeros((N,N),np.uint8)
    for t in tri[faces]:cv2.fillConvexPoly(m,np.round(uv[t]*N*16).astype(np.int32),1,shift=4)
    return m
head=np.isin(part[tri],[2,5]).all(1);mine=paint(head);theirs=paint(~head)
hsv=cv2.cvtColor(tex,cv2.COLOR_RGB2HSV);h,s,v=hsv[...,0],hsv[...,1],hsv[...,2];lum=tex@np.float32([.3,.59,.11])
brown=(h>13)&(h<58)&(s>.12)&(lum<.44)|(lum<.09)&~((h<13)&(s>.75))
# 碎片外面还有一圈补边，一起改，缩小看时接缝才不露棕色；别的部位用到的点除外
near=cv2.dilate(mine,np.ones((9,9),np.uint8))&(1-cv2.dilate(theirs,np.ones((3,3),np.uint8))|mine)
hair=((near>0)&brown).astype(np.uint8)
hex3=lambda c:np.float32([int(c[i:i+2],16) for i in(1,3,5)])/255
lo,mid,hi=map(hex3,TONES[who]);inside=(hair&mine)>0;a,b,c=np.percentile(lum[inside],[4,50,98])
t=np.interp(lum,[a,b,c],[0,.5,1])[...,None].astype(np.float32)
new=np.where(t<.5,lo+(mid-lo)*t*2,mid+(hi-mid)*np.clip(t*2-1,0,1)**1.25)
w=np.maximum(cv2.GaussianBlur(hair.astype(np.float32),(0,0),.8)*(cv2.dilate(hair,np.ones((3,3),np.uint8))>0)*(lum<.6),hair*.96)[...,None]
res=np.clip(tex*(1-w)+new*w,0,1)
buf=io.BytesIO();Image.fromarray((res*255).round().astype(np.uint8)).save(buf,'WEBP',quality=88,method=6);views[im['bufferView']]=buf.getvalue();im['mimeType']='image/webp'
data=bytearray()
for d,b in zip(doc['bufferViews'],views):
    while len(data)%4:data.append(0)
    d['byteOffset']=len(data);d['byteLength']=len(b);data+=b
while len(data)%4:data.append(0)
doc['buffers']=[{'byteLength':len(data)}];j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(data))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(data),0x004E4942)+bytes(data))
print(who,'头发占贴图',round(float(inside.mean())*100,1),'%',len(raw),'→',28+len(j)+len(data))
