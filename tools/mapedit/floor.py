# Lays the walkable ground (green) over a map's painting (field or dungeon floor), with a grid in
# the pixels of its layout plate, so a road that runs over a roof shows at once.
# Look at every new map with it before anyone walks there.
# Run: python3 tools/mapedit/floor.py <zone> <out.jpg> [x0 y0 x1 y1] [scale]
#   x0 y0 x1 y1 in map units (the whole map if left out), scale 0.5 by default.
import json,os,subprocess,sys
from PIL import Image,ImageDraw
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
zone,out=sys.argv[1:3];rest=[float(v) for v in sys.argv[3:]]
m=json.loads(subprocess.run(['node','--no-warnings',os.path.join(ROOT,'tools/mapedit/floor.mjs'),zone],capture_output=True,check=True).stdout)
w,h,c=m['w'],m['h'],m['cell'];x0,y0,x1,y1=(rest[:4] if len(rest)>3 else (0,0,w,h));k=rest[4] if len(rest)>4 else rest[0] if len(rest)==1 else .5
art=Image.new('RGB',(w,h));one=os.path.join(ROOT,'public',f"land{m['art']}.webp")
if os.path.exists(one):art=Image.open(one).convert('RGB').resize((w,h))
else:
    for n in range(16):
        i,j=n%4,n//4;p=os.path.join(ROOT,'public',f"land{m['art']}_{i}_{j}.webp")
        if os.path.exists(p):art.paste(Image.open(p).convert('RGB').resize((w//4,h//4)),(i*w//4,j*h//4))
im=art.crop((int(x0),int(y0),int(x1),int(y1))).resize((int((x1-x0)*k),int((y1-y0)*k))).convert('RGBA')
over=Image.new('RGBA',im.size);d=ImageDraw.Draw(over)
for gy in range(int(y0/c),int(y1/c)):
    for gx in range(int(x0/c),int(x1/c)):
        if m['seen'][gy*m['W']+gx]=='1':
            X,Y=(gx*c-x0)*k,(gy*c-y0)*k;d.rectangle([X,Y,X+k*c-1,Y+k*c-1],fill=(40,255,120,70))
im=Image.alpha_composite(im,over).convert('RGB');d=ImageDraw.Draw(im);f=w/1536;step=20 if k>1 else 100
for n in range(0,1537,step):
    X,Y=(n*f-x0)*k,(n*f-y0)*k
    if 0<=X<im.width:d.line([(X,0),(X,im.height)],fill=(120,200,255));d.text((X+2,2),str(n),fill='white')
    if 0<=Y<im.height:d.line([(0,Y),(im.width,Y)],fill=(120,200,255));d.text((2,Y+2),str(n),fill='white')
im.save(out,quality=88);print(out,im.size,'open',m['open'],'reached',m['reached'],'off the ground:',m['off'] or 'none')
