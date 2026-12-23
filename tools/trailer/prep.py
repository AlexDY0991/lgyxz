"""Prepares the game's paintings for the trailer, entirely on this machine.
usage: TRAILER_CACHE=dir prep.py up|big|matte|depth|smooth|fill NAME...   (models in dir/dl, see README)
  up      4x enlargement, kept at the size the film needs     big    the full 4x, for close-ups
  matte   cuts the figure out                                 depth  a depth map, for camera moves and light
  smooth  softens the depth's edges; run it once              fill   paints in what the figure was covering"""
import sys,time,numpy as np,cv2,onnxruntime as ort,os
from concurrent.futures import ThreadPoolExecutor
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');S=os.environ.get('TRAILER_CACHE') or ROOT+'/build/trailer';P=ROOT+'/public';A=S+'/art';os.makedirs(A,exist_ok=True)
def sess(f,n):
    o=ort.SessionOptions();o.enable_cpu_mem_arena=False;o.enable_mem_pattern=False;o.intra_op_num_threads=n;return ort.InferenceSession(S+'/dl/'+f,o)
def up(im,net,ov=10):
    h,w=im.shape[:2];st=128-2*ov;a=cv2.copyMakeBorder(im,ov,ov+128,ov,ov+128,cv2.BORDER_REFLECT_101).astype(np.float32)/255
    out=np.zeros((h*4+4*st,w*4+4*st,3),np.float32)
    def job(yx):
        y,x=yx;t=a[y:y+128,x:x+128].transpose(2,0,1)[None];r=net.run(None,{'image':t})[0][0].transpose(1,2,0)
        out[y*4:(y+st)*4,x*4:(x+st)*4]=r[ov*4:-ov*4,ov*4:-ov*4]
    with ThreadPoolExecutor(4) as e:list(e.map(job,[(y,x) for y in range(0,h,st) for x in range(0,w,st)]))
    return np.clip(out[:h*4,:w*4],0,1)
def rd(n):return cv2.cvtColor(cv2.imread(f'{P}/{n}.webp'),cv2.COLOR_BGR2RGB)
def wr(n,a,q=94):cv2.imwrite(f'{A}/{n}',cv2.cvtColor(np.clip(a*255+.5,0,255).astype(np.uint8),cv2.COLOR_RGB2BGR) if a.ndim==3 else np.clip(a*255+.5,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q] if n.endswith('jpg') else [])
mode=sys.argv[1];names=sys.argv[2:];t0=time.time()
if mode=='up':
    net=sess('model.onnx',1)
    for n in names:
        im=rd(n);u=up(im,net);W=1520 if n.startswith('hero') else 3300;H=round(im.shape[0]*W/im.shape[1])
        u=cv2.resize(u,(W,H),interpolation=cv2.INTER_AREA);b=cv2.resize(im.astype(np.float32)/255,(W,H),interpolation=cv2.INTER_CUBIC)
        wr(n+'.jpg',u*.72+b*.28);print(n,W,H,round(time.time()-t0,1),flush=True)
if mode=='matte':
    net=sess('birefnet_lite.onnx',4);m=np.array([.485,.456,.406],np.float32);s=np.array([.229,.224,.225],np.float32)
    for n in names:
        im=cv2.cvtColor(cv2.imread(f'{A}/{n}.jpg'),cv2.COLOR_BGR2RGB);h,w=im.shape[:2]
        x=((cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)/255.-m)/s).astype(np.float32).transpose(2,0,1)[None]
        o=net.run(None,{'input_image':x})[0][0,0];o=1/(1+np.exp(-o)) if o.min()<-.01 or o.max()>1.01 else o
        wr('m_'+n+'.png',cv2.resize(o,(w,h),interpolation=cv2.INTER_CUBIC));print(n,round(o.mean(),3),round(time.time()-t0,1),flush=True)
if mode=='depth':
    net=sess('depth.onnx',4);m=np.array([.485,.456,.406],np.float32);s=np.array([.229,.224,.225],np.float32)
    for n in names:
        p=f'{A}/{n}.jpg';im=cv2.cvtColor(cv2.imread(p),cv2.COLOR_BGR2RGB) if os.path.exists(p) else rd(n);h,w=im.shape[:2]
        k=770/min(h,w);sz=(round(w*k/14)*14,round(h*k/14)*14)
        x=((cv2.resize(im,sz,interpolation=cv2.INTER_AREA)/255.-m)/s).astype(np.float32).transpose(2,0,1)[None]
        d=net.run(None,{net.get_inputs()[0].name:x})[0].squeeze();lo,hi=np.percentile(d,.5),np.percentile(d,99.5)
        wr('d_'+n+'.png',np.clip((d-lo)/(hi-lo),0,1));print(n,d.shape,round(time.time()-t0,1),flush=True)
if mode=='fill':
    net=sess('lama.onnx',4)
    for n in names:
        im=cv2.cvtColor(cv2.imread(f'{A}/{n}.jpg'),cv2.COLOR_BGR2RGB);h,w=im.shape[:2];k=cv2.imread(f'{A}/m_{n}.png',0)
        k=cv2.dilate((k>18).astype(np.uint8),np.ones((41,41),np.uint8))
        i=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA).astype(np.float32).transpose(2,0,1)[None]/255;q=(cv2.resize(k,(512,512),interpolation=cv2.INTER_NEAREST)>0).astype(np.float32)[None,None]
        o=net.run(None,{'image':i,'mask':q})[0][0].transpose(1,2,0);o=o/255 if o.max()>2 else o
        o=cv2.resize(o,(w,h),interpolation=cv2.INTER_CUBIC);s=cv2.GaussianBlur(k.astype(np.float32),(0,0),9)[...,None];s=np.maximum(s,k[...,None])
        wr('b_'+n+'.jpg',o*s+im/255.*(1-s));print(n,round(time.time()-t0,1),flush=True)
if mode=='big':
    net=sess('model.onnx',1)
    for n in names:
        im=rd(n);u=up(im,net);b=cv2.resize(im.astype(np.float32)/255,(u.shape[1],u.shape[0]),interpolation=cv2.INTER_CUBIC);wr('big_'+n+'.jpg',u*.8+b*.2);print(n,u.shape)
if mode=='smooth':
    for n in names:
        f=f'{A}/d_{n}.png';d=cv2.dilate(cv2.imread(f,0),np.ones((7,7),np.uint8));cv2.imwrite(f,cv2.GaussianBlur(d,(0,0),3.2))
