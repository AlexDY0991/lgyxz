"""Sculpts the golden dragon's head as a distance field and writes it as a mesh.
  python dragon.py out.bin     (header: vertex count, index count; then position, normal, glow; then index)"""
import sys,numpy as np
from skimage.measure import marching_cubes
h=.0155;X=np.arange(-1.75,1.85,h,dtype=np.float32);Y=np.arange(-1.15,1.65,h,dtype=np.float32);Z=np.arange(0,.95,h,dtype=np.float32)
P=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),-1)
def smin(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*t-k*t*(1-t)
def smax(a,b,k):return -smin(-a,-b,k)
def ell(c,r):r=np.array(r,np.float32);q=(P-np.array(c,np.float32))/r;l=np.linalg.norm(q,axis=-1);return (l-1)*l/np.maximum(np.linalg.norm(q/r,axis=-1),1e-4)
def cap(a,b,ra,rb,sq=(1,1,1)):
    a=np.array(a,np.float32);b=np.array(b,np.float32);s=np.array(sq,np.float32);p=(P-a)*s;d=(b-a)*s;t=np.clip((p@d)/(d@d),0,1);return np.linalg.norm(p-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def curve(pts,rs,k=.03):
    d=None
    for i in range(len(pts)-1):
        c=cap(pts[i],pts[i+1],rs[i],rs[i+1]);d=c if d is None else smin(d,c,k)
    return d
def bez(p,n=8):
    p=np.array(p,float);t=np.linspace(0,1,n)[:,None];return list((1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3])
z=P[...,2]
# skull, snout, nose
d=ell((-.10,.10,0),(.66,.50,.47));d=smin(d,cap((.15,.10,0),(1.12,.06,0),.36,.245,(1,1.12,1)),.16)
d=smin(d,ell((1.24,.17,.12),(.20,.165,.15)),.09);d=smin(d,ell((.80,.27,0),(.42,.10,.10)),.12)
d=smin(d,cap((.30,.42,.26),(.74,.33,.24),.105,.05),.07)          # brow
d=smin(d,curve([(.28,.45,.28),(.02,.62,.36),(-.2,.70,.42)],[.09,.06,.012]),.05) # brow plume
d=smin(d,ell((.05,-.10,.36),(.30,.24,.16)),.10)                   # cheek
d=smin(d,curve([(.18,-.13,.33),(.62,-.10,.30),(1.02,-.13,.245),(1.32,-.05,.13)],[.075,.06,.06,.055]),.05) # lip
d=smax(d,-ell((1.36,.22,.135),(.075,.05,.05)),.03)                 # nostril
d=smax(d,-ell((.55,.245,.355),(.155,.10,.13)),.04)                 # socket
up=d
# jaw, opened
j=cap((-.12,-.30,0),(.98,-.68,0),.255,.135,(1,1.25,1));j=smin(j,ell((1.0,-.68,0),(.20,.105,.15)),.07)
j=smin(j,curve([(-.1,-.30,.26),(.45,-.44,.23),(.98,-.60,.12)],[.07,.05,.045]),.04)
cave=cap((.25,-.24,0),(1.25,-.40,0),.115,.20,(1,1,.72));j=smax(j,-cave,.03);up=smax(up,-cap((.30,-.20,0),(1.2,-.32,0),.09,.15,(1,1,.70)),.03)
d=smin(up,j,.07)
d=smin(d,curve([(.98,-.76,0),(1.0,-.95,.0),(.86,-1.10,0)],[.08,.05,.01]),.05)
d=smin(d,curve([(.70,-.70,.08),(.64,-.90,.10),(.50,-1.0,.12)],[.07,.04,.008]),.05)
tongue=curve([(.15,-.36,0),(.6,-.44,0),(1.0,-.42,0),(1.25,-.30,0)],[.09,.085,.07,.02]);d=np.minimum(d,tongue)
# teeth
def cone(b,t,r):return cap(b,t,r,.004)
for x,y,zz,l in[(1.24,-.10,.12,.24),(1.05,-.13,.215,.17),(.90,-.13,.235,.12),(.76,-.12,.25,.12),(.62,-.11,.26,.10),(.48,-.12,.27,.10)]:d=np.minimum(d,cone((x,y,zz),(x+.02,y-l,zz-.01),.042 if l>.15 else .03))
for x,y,zz,l in[(1.06,-.60,.10,.22),(.90,-.57,.15,.13),(.75,-.53,.175,.11),(.60,-.48,.19,.10)]:d=np.minimum(d,cone((x,y,zz),(x+.02,y+l,zz),.036 if l>.15 else .028))
# horns with a branch, cheek spines, ear
hp=bez([(-.12,.46,.24),(-.45,.95,.34),(-1.0,.80,.50),(-1.55,1.35,.52)],10);d=smin(d,curve(hp,np.linspace(.115,.012,10)),.05)
d=smin(d,curve(bez([hp[4],(-.75,1.10,.44),(-.80,1.25,.46),(-.98,1.48,.44)],5),np.linspace(.065,.008,5)),.04)
for a,b,r in[((-.20,-.02,.40),(-1.02,.22,.80),.10),((-.22,-.18,.38),(-1.05,-.12,.84),.10),((-.20,-.32,.32),(-.92,-.52,.72),.09),((-.12,-.42,.22),(-.66,-.84,.48),.075),((-.25,.20,.40),(-.92,.52,.68),.085)]:
    m=tuple((np.array(a)+np.array(b))/2+np.array([0,.03,.10]));d=smin(d,curve([a,m,b],[r,r*.62,.006]),.06)
# neck stump the body slides into
d=smin(d,cap((-.35,-.02,0),(-.62,-.03,0),.42,.36),.12)
# scales pressed into the skin away from the mouth
sc=np.abs(np.sin(P[...,0]*21+np.sin(P[...,1]*13)*.8))*np.abs(np.sin(np.arctan2(P[...,1],z+1e-3)*9));d-=.012*sc*np.clip((.55-P[...,0])*2.2,0,1)
v,f,_,_=marching_cubes(d,0,spacing=(h,h,h));g=np.gradient(d,h)
i=np.clip((v/h).round().astype(int),0,np.array(d.shape)-1);n=np.stack([q[i[:,0],i[:,1],i[:,2]] for q in g],-1);n[v[:,2]<h*.6,2]=0
n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-5);v+=np.array([X[0],Y[0],0])
glow=np.clip(1-np.abs(tongue)[i[:,0],i[:,1],i[:,2]]*3,0,1)*.6+np.clip(1-np.abs(cave)[i[:,0],i[:,1],i[:,2]]*9,0,1)*.8
m=v*[1,1,-1];nm=n*[1,1,-1];V=np.concatenate([v,m]).astype('<f4');N=np.concatenate([n,nm]).astype('<f4');G=np.concatenate([glow,glow]).astype('<f4')
a=v[f];ok=np.einsum('ij,ij->i',np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),n[f].mean(1))<0;f=f.copy();f[ok]=f[ok][:,::-1]
F=np.concatenate([f,f[:,::-1]+len(v)]).astype('<u4')
with open(sys.argv[1],'wb') as o:o.write(np.array([len(V),F.size],'<u4').tobytes());o.write(V.tobytes());o.write(N.tobytes());o.write(G.tobytes());o.write(F.tobytes())
print(len(V),len(F))
