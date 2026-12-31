"""混元图生 3D：hy3d.py submit 名字 图.jpg [key=value..] 交图；hy3d.py query 名字 取结果（WAIT=80 会等）。钥匙由环境带上，只用免费额度。"""
import sys,json,base64,urllib.request,urllib.error,time,os
D=os.environ.get('HY3D_DIR','build/hy3d')+'/';H='https://tokenhub.tencentmaas.com/v1/api/3d/'
def post(p,b):
    r=urllib.request.Request(H+p,json.dumps(b).encode(),{'Content-Type':'application/json','Authorization':'Bearer proxy-injected'})
    try:return json.load(urllib.request.urlopen(r,timeout=90))
    except urllib.error.HTTPError as e:return {'http':e.code,'body':e.read().decode()[:600]}
os.makedirs(D,exist_ok=True);op,name=sys.argv[1:3]
if op=='submit':
    b={'model':'hy-3d-3.6-flash','image_base64':base64.b64encode(open(sys.argv[3],'rb').read()).decode(),'face_count':300000,'tex_res':'2k','tex_fmt':'jpeg'}
    for a in sys.argv[4:]:
        k,v=a.split('=');b[k]=json.loads(v) if v[:1] in '0123456789tf[{' and v not in('2k','4k') else v
    r=post('submit',b);print({k:v for k,v in b.items() if k!='image_base64'},r)
    if r.get('id'):json.dump({'id':r['id'],'model':b['model']},open(D+name+'.json','w'))
else:
    j=json.load(open(D+name+'.json'));t=time.time()
    while True:
        r=post('query',j)
        if r.get('status') in('completed','failed') or 'http' in r or time.time()-t>float(os.environ.get('WAIT','0')):break
        time.sleep(8)
    print(name,json.dumps({k:v for k,v in r.items() if k!='data'},ensure_ascii=False)[:700])
    for i,d in enumerate(r.get('data') or []):
        u=d.get('url') or d.get('glb_url');print(' ',d.get('type'),str(u)[:90])
        if u and r.get('status')=='completed':
            f=D+name+'.'+('glb' if '.glb' in u else 'zip' if '.zip' in u else d.get('type','bin'));open(f,'wb').write(urllib.request.urlopen(u,timeout=120).read());print('  saved',f,os.path.getsize(f))
        if i==0 and d.get('preview_image_url'):open(D+name+'-preview.png','wb').write(urllib.request.urlopen(d['preview_image_url'],timeout=60).read())
