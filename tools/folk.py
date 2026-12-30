#!/usr/bin/env python3
"""把 NPC 的站像变成立体小人用的颜色图：python3 -I tools/folk.py npcwick npc1（或 all）
人都写在 src/folk.json 里。左半边只留会单独晃的东西（灯笼、钥匙、流苏），右半边是
拿掉它们、补好底下的人，两边都带透明。身体由 src/relief.js 从这张图鼓出来。
需要 opencv、numpy、pillow。"""
import sys,json,cv2,numpy as np
from pathlib import Path
from PIL import Image
P=Path(__file__).resolve().parent.parent/'public'
FOLK=json.loads((P.parent/'src/folk.json').read_text())
def bleed(rgb,a,r=4):
    """透明的地方也填上最近的颜色，边上就不会有黑圈。"""
    solid=cv2.erode((a>225).astype(np.uint8),np.ones((3,3),np.uint8))>0
    if not solid.any():return rgb
    _,lab=cv2.distanceTransformWithLabels((~solid).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    at=np.zeros((lab.max()+1,3),np.uint8);at[lab[solid]]=rgb[solid];f=at[lab]
    k=np.clip((a.astype(np.float32)-90)/135,0,1)[...,None]
    return np.where(solid[...,None],rgb,(rgb*k+f*(1-k)).astype(np.uint8))
def relief(k):
    im=np.asarray(Image.open(P/f'{k}.webp').convert('RGBA'));a=im[...,3];rgb=im[...,:3][...,::-1].copy();cut=np.zeros(a.shape,np.uint8);fill=np.zeros(a.shape,np.uint8)
    draw=lambda to,p:[cv2.fillPoly(to,[np.array(r,np.int32)],255) for r in (p if isinstance(p[0][0],list) else [p])]
    items=FOLK[k].get('loose',{}).values()
    for q in items:draw(cut,q['p'])
    # fill：后面有没有身体要补；默认有，false 没有，也可以给一块多边形
    for q in items:
        if q.get('fill',True):draw(fill,q['p'] if q.get('fill',True) is True else q['fill'])
    keep=np.where(cut>0,0,a).astype(np.uint8);n,lab,st,_=cv2.connectedComponentsWithStats((keep>40).astype(np.uint8))
    for i in range(1,n):
        if st[i,4]<420 and cut.any() and cv2.dilate((lab==i).astype(np.uint8),np.ones((5,5)))[cut>0].any():keep[lab==i]=0
    on=(keep>120).astype(np.uint8);pad=90
    big=cv2.copyMakeBorder(on,pad,pad,pad,pad,cv2.BORDER_CONSTANT);full=cv2.morphologyEx(big,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(151,151)))[pad:-pad,pad:-pad]
    fill=(full>0)&(fill>0)&(cut>0)&(a>120)
    under=cv2.inpaint(rgb,((cut>0)&(a>0)).astype(np.uint8)*255,5,cv2.INPAINT_TELEA);alpha=np.where(fill,255,keep).astype(np.uint8)
    # 挂件只留和底下不一样的地方，不带走旁边的衣服
    far=np.abs(cv2.GaussianBlur(rgb,(3,3),0).astype(int)-under.astype(int)).max(2);item=((far>26)|~fill)&(cut>0)&(a>60)
    item=cv2.morphologyEx(item.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)));n,lab,st,_=cv2.connectedComponentsWithStats(item)
    for i in range(1,n):
        if st[i,4]<60:item[lab==i]=0
    for q in items:
        if not q.get('hull'):continue
        for r in (q['p'] if isinstance(q['p'][0][0],list) else [q['p']]):
            one=np.zeros(a.shape,np.uint8);draw(one,r);pts=cv2.findNonZero(((one>0)&(item>0)).astype(np.uint8))
            if pts is not None:cv2.fillPoly(item,[cv2.convexHull(pts)],1)
    item[(cut==0)|(a<60)]=0
    seen=(np.minimum(cv2.GaussianBlur(item.astype(np.float32),(0,0),.8)*1.25,1)*np.where(cut>0,a,0)).astype(np.uint8)
    left=np.dstack([bleed(rgb,seen),seen]);right=np.dstack([bleed(np.where((cut>0)[...,None],under,rgb),alpha),alpha])
    out=np.concatenate([left,right],1)[...,[2,1,0,3]];f=P/f'folk{k[3:]}.webp'
    Image.fromarray(out).save(f,quality=86,alpha_quality=90,method=6,exact=True);print(k,out.shape,f.stat().st_size)
names=sys.argv[1:]
if names==['all']:names=list(FOLK)
for k in names:
    relief(k)
