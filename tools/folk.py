#!/usr/bin/env python3
"""把 NPC 的站像变成立体小人用的颜色图：python3 -I tools/folk.py npcwick npc1
左半边是原画，颜色往轮廓外推开；右半边把挡在身体前面的东西（灯杆、手）抹掉，
给被挡住的衣服用。立体的部分在 src/townsfolk.js。需要 opencv、numpy、pillow。"""
import sys,cv2,numpy as np
from pathlib import Path
from PIL import Image
P=Path(__file__).resolve().parent.parent/'public'
# 抹掉的区域：多边形，坐标是 384×576 的画
GONE={'npcwick':[[(135,20),(150,20),(156,560),(140,560)],[(98,60),(143,60),(143,170),(98,170)],[(120,228),(160,228),(164,262),(118,262)],[(238,328),(266,326),(266,360),(240,360)],[(218,216),(244,216),(247,300),(262,340),(284,350),(280,402),(246,402),(226,310)],[(150,284),(182,284),(182,334),(150,334)],[(200,290),(226,290),(228,368),(200,368)],[(180,288),(192,288),(190,330),(178,330)]],
 'npc1':[[(225,262),(262,262),(262,425),(236,425)],[(228,20),(280,20),(280,96),(252,96),(240,80),(230,70)],[(248,305),(282,300),(292,340),(262,362),(248,350)]]}
for k in sys.argv[1:]:
    im=np.asarray(Image.open(P/f'{k}.webp').convert('RGBA'));a=im[...,3];rgb=im[...,:3][...,::-1].copy()
    def spread(rgb,solid,r=5):
        """外面的每一点取最近的实色，再糊一点，边上就不会漏出底色。"""
        d,lab=cv2.distanceTransformWithLabels((~solid).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
        at=np.zeros((lab.max()+1,3),np.uint8);at[lab[solid]]=rgb[solid];f=at[lab];soft=cv2.GaussianBlur(f,(0,0),r)
        return np.where(solid[...,None],rgb,np.where((d>3)[...,None],soft,f))
    solid=cv2.erode((a>235).astype(np.uint8),np.ones((3,3),np.uint8))>0
    front=spread(rgb,solid)
    hole=np.zeros(a.shape,np.uint8)
    for q in GONE.get(k,[]):cv2.fillPoly(hole,[np.array(q,np.int32)],255)
    back=spread(cv2.inpaint(rgb,cv2.bitwise_and(hole,(a>0).astype(np.uint8)*255),7,cv2.INPAINT_TELEA),solid&(hole==0))
    out=np.concatenate([front,back],1)[...,::-1]
    Image.fromarray(out).save(P/f'folk{k[3:]}.webp',quality=88,method=6);print(k,out.shape,(P/f'folk{k[3:]}.webp').stat().st_size)
