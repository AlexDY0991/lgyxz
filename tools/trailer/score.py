"""Score, effects and mix for the trailer, written out note by note.
usage: score.py WORKDIR OUT.wav   (needs fluidsynth, a General MIDI soundfont, WORKDIR/n*.mp3 from voice.py)"""
import os,subprocess,sys
import numpy as np,mido,warnings
warnings.filterwarnings('ignore')
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.io import wavfile
W,OUT=sys.argv[1:3];R=48000;L=104;N=R*L;REPO=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')
SF='/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
rng=np.random.default_rng(13)

# ---------------------------------------------------------------- the orchestra
stems={}
def part(stem,program,pan=64):
    s=stems.setdefault(stem,{});return s.setdefault((program,pan),[])
def note(p,t,d,n,v):p.append((max(0,t+rng.normal(0,.004)),1,n,int(np.clip(v+rng.normal(0,3),1,127))));p.append((t+d,0,n,0))
def swell(p,t,d,a,b,k=24):
    for i in range(k+1):p.append((t+d*i/k,2,11,int(np.clip(a+(b-a)*i/k,0,127))))
def render(stem):
    f=mido.MidiFile(ticks_per_beat=480);ch=0
    for (prog,pan),ev in stems[stem].items():
        if ch==9:ch+=1
        tr=mido.MidiTrack();f.tracks.append(tr);tr.append(mido.Message('program_change',channel=ch,program=prog));tr.append(mido.Message('control_change',channel=ch,control=10,value=pan));at=0
        for t,k,a,b in sorted(ev,key=lambda e:(e[0],e[1])):
            q=round(t*960);dt=max(0,q-at);at=max(at,q)
            tr.append(mido.Message('note_on',channel=ch,note=a,velocity=b,time=dt) if k==1 else mido.Message('note_off',channel=ch,note=a,time=dt) if k==0 else mido.Message('control_change',channel=ch,control=a,value=b,time=dt))
        ch+=1
        assert ch<16,stem
    m=f'{W}/{stem}.mid';w=f'{W}/{stem}.wav';f.save(m)
    subprocess.run(['fluidsynth','-ni','-q','-g','.6','-R','0','-C','0','-r',str(R),'-O','float','-F',w,SF,m],check=True,stderr=subprocess.DEVNULL)
    a=wavfile.read(w)[1].astype(np.float32);o=np.zeros((N,2),np.float32);n=min(N,len(a));o[:n]=a[:n];return o

vl1,vl2,vla,vc,cb=part('str',48,40),part('str',48,54),part('str',48,72),part('str',48,84),part('str',43,90)
slow,slowlow=part('pad',49,56),part('pad',49,76);trem=part('pad',44,60)
hn,hn2,tpt,tbn,tba=part('brass',60,46),part('brass',60,52),part('brass',56,70),part('brass',57,80),part('brass',58,72);stab=part('brass',61,64)
ch1,ch2,ooh=part('choir',52,50),part('choir',52,78),part('choir',53,64)
flute,harp,cel,gz,vn,bells=part('solo',77,58),part('solo',46,44),part('solo',8,82),part('solo',107,48),part('solo',40,54),part('solo',14,64)
timp,taiko,mel,cym=part('perc',47,64),part('perc',116,56),part('perc',117,72),part('perc',119,64)

THEME=[[(62,1),(69,2),(67,.5),(65,.5)],[(67,1.5),(65,.5),(62,2)],[(65,1),(72,2),(70,.5),(69,.5)],[(67,2),(69,1),(72,1)],
 [(74,3),(72,.5),(69,.5)],[(70,2),(69,1),(67,1)],[(67,1),(70,2),(69,.5),(67,.5)],[(69,3),(73,1)]]
CH={'Dm':[50,57,62,65,69],'Bb':[46,58,62,65,70],'F':[41,57,60,65,69],'C':[48,55,60,64,67],'Gm':[43,55,58,62,67],'A':[45,57,61,64,69],'D':[50,57,62,66,69],'G':[43,55,59,62,67],'A7':[45,57,61,64,67],'Csus':[48,55,60,65,67]}
def melody(ps,t,bars,up=0,v=100,major=False):
    for b in bars:
        for n,d in b:
            n+=up
            if major:n={5:6,10:11,0:1}.get(n%12,n%12)+n//12*12
            for p,o,g in ps:note(p,t,d*.5*.97,n+o,v*g)
            t+=d*.5
def chord(p,t,d,c,v,octs=(0,),low=False):
    for n in CH[c][0 if low else 1:]:
        for o in octs:note(p,t,d*.98,n+o*12,v)
def ostinato(t,bars,v=88,high=True):
    """Sixteenths for the strings: root, fifth, octave, with the accents of a gallop."""
    for c in bars:
        r=CH[c][0];r=r+12 if r<48 else r;trd=CH[c][3]%12
        third=next(x for x in range(r,r+12) if x%12==trd)
        for i in range(16):
            acc=i in (0,3,6,8,11,14);n=[r,r,r+7,r,r,r+7,r+12,r,r,r+7,r,r,r+12,r,third if third-r in(3,4) else r+7,r+7][i];q=t+i*.125
            note(vc,q,.10,n,v*(1.12 if acc else .72));note(vla,q,.10,n+12,v*(1.05 if acc else .62))
            if high:note(vl2,q,.10,[r+12,r+19,r+24,r+19][i%4],v*(.9 if acc else .55))
        note(cb,t,.45,r-12,v);note(cb,t+.75,.2,r-12,v*.9);note(cb,t+1,.45,r-12,v*.95);note(cb,t+1.5,.45,r-12,v*.9);t+=2
def drums(t,bars,v=100,busy=1):
    for b in range(bars):
        for q,g,n in [(0,1.1,41),(.375,.7,45),(.75,.85,41),(1,1,41),(1.25,.6,48),(1.5,.9,45),(1.75,.75,48)]:note(taiko,t+q,.4,n,v*g)
        if busy>1:
            for i in range(16):note(mel,t+i*.125,.12,[52,55,52,57][i%4],v*(.75 if i%4==0 else .42))
        note(timp,t,.6,38,v);note(timp,t+1.5,.4,45,v*.8);t+=2
def roll(p,t,d,n,a,b,step=.0625):
    k=int(d/step)
    for i in range(k):note(p,t+i*step,step*1.6,n,a+(b-a)*i/k)

# 0 — the black sun
for n in (26,38):note(slowlow,.2,6.2,n,70)
swell(slowlow,0,6.4,20,95);note(ooh,2,4.4,50,52);note(ooh,3.6,2.8,57,48);note(ooh,5,1.5,53,46)
# 6.5 — the drowned port: one flute
note(trem,6.5,4.4,62,40);note(trem,6.5,4.4,57,38);note(slowlow,6.5,4.4,34,64);swell(trem,6.5,4.4,45,90)
for t,d,n,v in [(6.75,.95,74,74),(7.7,.22,72,60),(7.92,1.5,69,78),(9.55,.4,67,66),(9.95,.9,62,72)]:note(flute,t,d,n,v)
for i,n in enumerate([50,57,62,65]):note(gz,6.55+i*.09,3,n,58)
# 13 — after the bell
note(slowlow,13.2,2.8,38,60);note(trem,14.2,1.8,63,42);note(trem,14.2,1.8,62,42)
# 16 — it wakes
for n in (38,39,44,50):note(trem,16,2.4,n,72)
swell(trem,16,2.35,45,127);roll(timp,17.3,1.1,38,25,110)
for n in (26,33,38,39):note(tbn if n>30 else tba,18.4,1.65,n+0,120)
note(hn,18.4,1.6,51,118);note(hn2,18.4,1.6,50,118);chord(ch2,18.4,1.6,'Dm',92,(0,-1))
# 20.2 — someone answers
swell(slow,20.2,3.8,50,120);swell(trem,20.2,.1,70,100)
for t,c in [(20.2,'Bb'),(22.2,'C')]:chord(slow,t,2,c,72);note(slowlow,t,2,CH[c][0]-12,78)
melody([(hn,-12,1),(hn2,-12,.8)],20.5,[[(62,1),(69,2.6)],[(67,1),(72,2.2)]],v=78);roll(timp,22.8,1.2,45,18,100);chord(ooh,22.2,1.8,'C',60)
# 24 — iron, piece by piece
ostinato(24,['Dm','Dm'],82,False)
for i in range(4):
    note(timp,24+i,.6,38,112);note(taiko,24+i,.6,38,120);note(taiko,24+i+.5,.3,45,80+i*8);note(tbn,24+i,.35,38,96+i*5);note(tba,24+i,.4,26,96+i*5);note(stab,24+i,.28,[50,53,55,57][i],92+i*6)
roll(mel,27,1,50,40,115);roll(taiko,27,1,48,40,120,.125)
# 28 — 龙哥
def full(t,cs,bars,v=100,up=0,busy=1):
    ostinato(t,cs,v*.86);drums(t,len(cs),v,busy);melody([(hn,0,1),(hn2,-12,1),(tpt,0,.82),(vl1,12,.9),(tbn,-12,.8)],t,bars,up,v)
    for i,c in enumerate(cs):chord(ch1,t+i*2,2,c,v*.80);chord(ch2,t+i*2,2,c,v*.66,(1,));note(tba,t+i*2,1.9,CH[c][0]-(12 if CH[c][0]>45 else 0),v*.92);chord(slow,t+i*2,2,c,v*.6)
full(28,['Dm','Bb'],THEME[0:2],112);full(32,['F','C'],THEME[2:4],108,busy=2)
# 36 — 茉莉, daybreak
swell(slow,36,.1,96,96)
for t,c,m in [(36,'F',[72,77,81,84]),(38,'C',[67,72,76,79])]:
    chord(slow,t,2,c,64);note(slowlow,t,2,CH[c][0]-(0 if CH[c][0]<45 else 12),66);chord(ooh,t,2,c,54,(0,1))
    for i in range(16):note(harp,t+i*.125,.8,m[[0,1,2,3,2,1,2,3][i%8]]+(12 if i>=8 else 0),66+i)
melody([(vn,0,1),(vl1,0,.9),(flute,0,.72)],36,[[(72,1),(81,2),(79,.5),(77,.5)],[(79,1.5),(77,.5),(72,1)]],v=92)
ostinato(39.5,['C'],70)if False else None
full(40,['Bb','C'],[[(74,1),(82,2),(81,.5),(79,.5)],[(79,1),(81,1),(84,2)]],96,-12,2);melody([(vn,0,.9)],40,[[(74,1),(82,2),(81,.5),(79,.5)],[(79,1),(81,1),(84,2)]],v=100)
note(timp,39.5,.5,41,110);roll(mel,39.5,.5,55,60,110)
# 44 — 大柒, winter
for t,c,m in [(44,'Dm',[81,84,86,89]),(46,'Bb',[77,82,86,89])]:
    chord(slow,t,2 if t<46 else 1.4,c,58);note(slowlow,t,2 if t<46 else 1.4,CH[c][0]-12,60);chord(ch1,t,2 if t<46 else 1.4,c,56,(1,))
    for i in range(16 if t<46 else 11):note(cel,t+i*.125,1.2,m[[3,1,2,0,3,2,1,0][i%8]]+(12 if i%5==4 else 0),62+(i%4==0)*16);note(harp,t+i*.125,.9,m[[0,2,1,3][i%4]]-12,46)
melody([(ooh,12,1),(vn,0,.62)],44,[[(74,3),(72,.5),(69,.5)],[(70,2),(69,.8)]],v=86)
note(timp,47.5,.5,38,118);note(taiko,47.5,.5,38,120);chord(stab,47.5,.4,'Bb',108)
full(48,['Gm','A'],THEME[6:8],104,0,2)
# 52 — one after another, a chord each
for i,c in enumerate(['Dm','F','Bb','C','Dm','F','Gm','A']):
    t=52+i;v=100+i*2;r=CH[c][0];r=r+12 if r<46 else r
    note(timp,t,.4,38 if c!='A' else 45,v);note(taiko,t,.4,38,v+10);note(taiko,t+.375,.3,45,v*.8);note(taiko,t+.5,.3,41,v*.9);note(taiko,t+.75,.3,48,v*.85);chord(stab,t,.34,c,v,(0,));note(tba,t,.7,r-12,v);note(tpt,t,.42,[69,72,74,76,77,81,79,81][i],v);note(hn,t,.8,[62,65,65,67,69,72,70,73][i],v);chord(ch1,t,.95,c,84)
    for j in range(8):
        a=j in(0,3,6);note(vc,t+j*.125,.1,r+(0 if j%2==0 else 12),v*(1 if a else .7));note(vla,t+j*.125,.1,r+12+[0,7,12,7][j%4],v*(.95 if a else .6));note(vl2,t+j*.125,.1,r+24+[0,7,12,7][j%4]-(12 if r>52 else 0),v*.6);note(mel,t+j*.125,.1,55,v*(.6 if a else .4))
# 60 — everything at once
for i in range(8):
    t=60+i*.5;n=[62,63,65,67,69,70,72,73][i];v=108+i*2
    note(timp,t,.3,38,v);note(taiko,t,.4,36,125);note(taiko,t+.25,.2,48,100);note(stab,t,.2,n,v);note(stab,t,.2,n-12,v);note(tpt,t,.25,n+12,v);note(tba,t,.4,26,v);note(ch1,t,.45,n,100);note(ch2,t,.45,n+12,92)
    for j in range(4):note(vl1,t+j*.125,.1,n+12+[0,-1,0,2][j],100);note(vl2,t+j*.125,.1,n+[0,7,0,7][j],92);note(vc,t+j*.125,.1,38+(j%2)*12,104)
roll(mel,62,2,57,50,120)
# 64 — four doors
for i,(c,l) in enumerate([('Dm',26),('Bb',22),('Gm',31),('A',33)]):
    t=64+i*2
    for n in (l,l+12):note(tba,t,1.0,n+(12 if n<24 else 0),124)
    note(tbn,t,.95,l+24 if l<30 else l+12,122);note(hn,t,.95,CH[c][2],112);note(hn2,t,.95,CH[c][1],112);chord(ch2,t,1.0,c,96,(0,));note(timp,t,.8,38 if c!='A' else 45,125);note(taiko,t,.6,36,127)
    ostinato(t,[c],84,False);chord(trem,t,1,c,66,(1,))
    for q in(1,1.25,1.375,1.5,1.75):note(taiko,t+q,.3,41 if q in(1,1.5) else 48,104)
    note(ch1,t+1,.2,CH[c][3]+12,100);note(ch1,t+1.375,.2,CH[c][3]+12,96);note(ch1,t+1.75,.22,CH[c][4]+12,104)
# 72 — the reckoning
for i in range(16):note(gz,72+i*.125,.4,[62,69,74,69][i%4],70+i*2);note(vc,72+i*.125,.08,38,56+i*3)
for i in range(3):note(taiko,72.1+i*.25,.5,36,112+i*6);note(timp,72.1+i*.25,.4,38,104)
roll(mel,73,1,52,30,120);roll(timp,73,1,45,30,115)
# 74 — the raid
full(74,['Dm','Bb','F','C'],[THEME[0],THEME[1],THEME[2],THEME[3]],122,0,2);melody([(ch1,12,.9),(vl1,24,.6)],74,THEME[0:4],v=112)
for i in range(8):note(cym,74+i,.1,60,1)
# 82 — a held breath, then the climb
chord(ooh,82.2,2.3,'Bb',58);note(slowlow,82,2.5,34,72);note(slowlow,84.5,2,36,86);swell(slow,82,4.5,40,127);chord(slow,82.2,2.3,'Bb',70);chord(slow,84.5,2,'C',84)
melody([(vn,12,1),(flute,0,.8)],82.6,[[(70,1),(74,1.8)]],v=74)
for i in range(16):
    t=84.5+i*.125;note(vc,t,.1,48,70+i*3);note(vla,t,.1,60+[0,4,7,12][i%4],64+i*3);note(vl2,t,.1,72+[0,4,7,12][i%4],56+i*4)
melody([(hn,0,1),(tpt,0,.7)],84.5,[[(67,1),(72,1),(76,1),(79,1)]],v=100);chord(ch1,84.5,2,'C',88);roll(timp,84.5,2,36,30,127);roll(taiko,85,1.5,41,40,125,.125)
note(timp,86.5,.8,38,127);note(taiko,86.5,.8,36,127);note(tba,86.5,.5,26,120)
# 87.25 — light
def dawn(t,d,c,v):
    chord(slow,t,d,c,v*.9,(0,1));chord(ch1,t,d,c,v*.95);chord(ch2,t,d,c,v*.9,(1,));note(tba,t,d,CH[c][0]-(12 if CH[c][0]>45 else 0),v);note(slowlow,t,d,CH[c][0]-12,v);chord(hn2,t,d,c,v*.72);note(tbn,t,d,CH[c][1],v*.8);note(cb,t,d,CH[c][0]-12,v)
swell(slow,86.8,.45,60,127);dawn(87.25,2.75,'D',112)
for p,n in ((tpt,81),(vl1,86),(vl1,81),(hn,69)):note(p,87.25,2.6,n,108)
note(timp,87.25,1,38,127);note(taiko,87.25,1,36,127)
for i in range(22):note(harp,87.3+i*.115,1.2,[62,66,69,74,78,81,86,90][i%8]+(0 if i<8 else 0),84)
# 90 — side by side, in the major
for i,c in enumerate(['D','G']):
    t=90+i*2;dawn(t,2,c,96);drums(t,1,88)
    for j in range(16):note(vla,t+j*.125,.11,CH[c][1]+12*(j%2),76);note(vc,t+j*.125,.11,CH[c][0]+(12 if CH[c][0]<45 else 0),80);note(harp,t+j*.125,.6,CH[c][1+j%4]+12,64)
melody([(hn,0,1),(vl1,12,1),(tpt,0,.8),(vn,12,.8),(ch1,12,.7)],90,[[(62,1),(69,2),(67,.5),(65,.5)],[(67,1.5),(65,.5),(62,2)]],v=108,major=True)
dawn(94,1.45,'A',90);melody([(hn,0,1),(vl1,12,1),(tpt,0,.8)],94,[[(64,1),(69,1),(73,.9)]],v=106);roll(timp,94.2,1.25,45,25,122);roll(mel,94.5,1,52,30,120)
# 95.5 — four characters
for i,(c,n) in enumerate([('Bb',70),('C',72),('Csus',72),('D',74)]):
    t=95.5+i*.5;d=.42 if i<3 else 4.6;v=118 if i<3 else 124
    chord(stab,t,min(d,1.6),c,v,(0,));note(tba,t,d,CH[c][0]-12,v);note(tbn,t,d,CH[c][0],v);note(tpt,t,d,n,v*.95);note(hn,t,d,n-12,v);chord(ch1,t,d,c,108);chord(ch2,t,d,c,100,(1,));chord(slow,t,d,c,108,(0,1));note(cb,t,d,CH[c][0]-12,120);note(vl1,t,d,n+12,112);note(timp,t,.6,[34,36,36,38][i]+0,127);note(taiko,t,.8,36,127);note(taiko,t+.25,.2,45,100 if i<3 else 1)
for i in range(30):note(harp,97.1+i*.11,1.5,[62,66,69,74,78,81,86,81,78,74][i%10],80-i*1.2)
note(timp,98.5,.5,38,90);note(timp,99,.5,38,80);melody([(hn,0,1),(ooh,0,.8)],99,[[(62,1),(69,3)]],v=62,major=True)
chord(slow,101.4,2.2,'D',56);note(slowlow,101.4,2.3,38,60);swell(slow,101.4,2.4,110,20);swell(slowlow,101.4,2.4,110,20);swell(slow,97,4.4,127,70)

# ---------------------------------------------------------------- everything that is not an instrument
fx=np.zeros((N+R*8,2),np.float32);wet=np.zeros_like(fx)
def bp(x,lo,hi,o=2):return sosfilt(butter(o,[lo,hi],'band',fs=R,output='sos'),x)
def lp(x,f,o=2):return sosfilt(butter(o,f,fs=R,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=R,output='sos'),x)
def put(x,t,g=1,pan=0,send=.3):
    a=int(t*R);l=np.stack([x*np.sqrt(.5*(1-pan)),x*np.sqrt(.5*(1+pan))],1)*1.414*g if x.ndim==1 else x*g
    if a<0:l=l[-a:];a=0
    l=l[:len(fx)-a];fx[a:a+len(l)]+=l;wet[a:a+len(l)]+=l*send
T=lambda d:np.arange(int(d*R))/R
nz=lambda d:rng.standard_normal(int(d*R))
wide=lambda f:np.stack([f(),f()],1)
def boom(t,g=1,f=46,d=1.8,drop=2.2):
    x=T(d);ph=2*np.pi*np.cumsum(f*(1+drop*np.exp(-x*26)))/R;s=np.tanh(np.sin(ph)*2.2)*np.exp(-x*(3.2/d*1.5));s+=lp(nz(d),900)*np.exp(-x*34)*1.6;put(s,t,.55*g,0,.18)
def crash(t,g=1,d=2.6):put(wide(lambda:hp(nz(d),2600)*np.exp(-T(d)*2.2)*(1-np.exp(-T(d)*900))),t,.10*g,0,.5)
def whoosh(t,d=.7,g=1,peak=.72,a=250,b=5200):
    x=T(d)/d;e=np.where(x<peak,(x/peak)**2.6,np.exp(-(x-peak)*13));n=nz(d);lo=lp(n,a*2);o=np.zeros_like(n);k=12
    for i in range(k):
        c=a*(b/a)**(i/(k-1));o+=bp(n,c*.75,min(c*1.35,22000),1)*np.exp(-((np.where(x<peak,x/peak,1.6-x*.6/peak)*(k-1)-i)/1.6)**2)
    p=np.linspace(-.8,.8,len(o));s=(o+lo*.25)*e;put(np.stack([s*np.sqrt(.5*(1-p)),s*np.sqrt(.5*(1+p))],1)*1.4,t-d*peak,.42*g,0,.3)
def riser(t0,t1,g=1,f0=90,f1=760):
    d=t1-t0;x=T(d)/d;s=np.zeros(len(x))
    for k,de in enumerate((1,1.006,.5,1.498)):s+=np.sin(2*np.pi*np.cumsum(f0*(f1/f0)**(x**1.4)*de)/R+k)
    s=np.tanh(s*1.2)*.35;n=nz(d);s+=hp(n,1200)*x**3*.5;s*=x**2.4*(.8+.2*np.sin(2*np.pi*np.cumsum(4+x*22)/R));put(s,t0,.34*g,0,.35)
def suck(t,d=1.2,g=1):put(wide(lambda:hp(nz(d),1500)*(T(d)/d)**4),t-d,.13*g,0,.3)
def toll(t,f=73.4,g=1,d=9):
    x=T(d);s=np.zeros(len(x))
    for r,a,k in [(.5,.9,.34),(1,1,.55),(1.19,.75,.8),(1.5,.45,1.1),(2,.8,1.0),(2.51,.4,1.7),(2.66,.32,1.9),(3.01,.35,2.1),(4.02,.3,2.9),(5.4,.2,4),(6.8,.14,5.5),(8.6,.1,7)]:
        for q in(-1,1):s+=a*.5*np.exp(-x*k)*np.sin(2*np.pi*f*r*(1+q*.0011)*x+rng.uniform(0,6))
    s+=bp(nz(d),900,4200)*np.exp(-x*46)*2.4;s+=np.sin(2*np.pi*36.7*x)*np.exp(-x*2.2)*.9;put(np.tanh(s*.8),t,.62*g,0,.8)
def metal(t,g=1,f=1800,d=1.6,pan=0):
    x=T(d);s=sum(np.exp(-x*(3+i*1.1))*np.sin(2*np.pi*f*r*x+i)/(1+i*.5) for i,r in enumerate((1,1.41,1.93,2.76,3.38,4.12,5.4)));s+=hp(nz(d),3000)*np.exp(-x*60)*3;put(s,t,.055*g,pan,.6)
def thunder(t,g=1,d=4.5):
    x=T(d);e=np.exp(-x*1.1)*(1-np.exp(-x*30));m=np.interp(x,np.linspace(0,d,40),.35+rng.random(40));put(wide(lambda:lp(nz(d),170,2)*e*m*9+bp(nz(d),200,1400)*np.exp(-x*7)*1.3),t,.34*g,0,.4)
def roar(t,d=1.9,g=1):
    x=T(d);e=np.clip(x/.07,0,1)*np.clip((d-x)/.8,0,1)**1.3;o=np.zeros((len(x),2))
    for side in(0,1):
        for f,k in((52,1),(69,.8),(104,.6),(147,.35)):
            fm=f*(1.25-.45*x/d)*(1+.10*lp(nz(d),28)*9);ph=np.cumsum(fm)/R+rng.random();o[:,side]+=k*(2*(ph%1)-1)
        gr=.45+.55*np.abs(lp(nz(d),46)*13).clip(0,1);o[:,side]=o[:,side]*gr+bp(nz(d),300,2600)*gr*1.6
        o[:,side]=bp(o[:,side],210,620,1)*1.5+bp(o[:,side],850,1500,1)*.9+lp(o[:,side],150)*1.5
    put(np.tanh(o*1.4)*e[:,None],t,.62*g,0,.55)
def ice(t,g=1,n=60,d=.9):
    for i in range(n):
        q=rng.random()**1.8*d;f=rng.uniform(2200,9000);x=T(.12);put(np.sin(2*np.pi*f*x)*np.exp(-x*rng.uniform(40,120))+hp(nz(.12),4000)*np.exp(-x*300),t+q,.10*g*rng.uniform(.3,1)*(1-q/d*.6),rng.uniform(-.9,.9),.5)
def shimmer(t,d,g=1,base=1174.7):
    for i in range(int(d*16)):
        x=T(.9);f=base*rng.choice([1,1.189,1.335,1.498,1.782,2,2.378,2.67]);put(np.sin(2*np.pi*f*x)*np.exp(-x*7),t+rng.random()*d,.022*g*rng.uniform(.3,1),rng.uniform(-1,1),.9)
def heart(t,g=1):boom(t,.75*g,40,.5,1.0);boom(t+.24,.5*g,36,.5,.8)
def wind(t,d,g=1,lo=180,hi=900):
    x=T(d);m=np.interp(x,np.linspace(0,d,int(d*3)+2),.3+rng.random(int(d*3)+2)*.8);e=np.clip(x/1.2,0,1)*np.clip((d-x)/.9,0,1);put(wide(lambda:bp(nz(d),lo,hi,1)*m*e),t,.075*g,0,.4)
def rain(t,d,g=1):
    x=T(d);e=np.clip(x/.5,0,1)*np.clip((d-x)/.4,0,1);put(wide(lambda:(hp(nz(d),1800,1)*.5+bp(nz(d),400,1600,1)*.4)*e),t,.055*g,0,.15)

wind(0,7,1.5,90,520);wind(4,8,1);[heart(t) for t in(2.05,4.05,6.05)]
rain(6.4,4.6);thunder(9.05,1);thunder(9.36,.7);wind(6.5,4.6,1.2);whoosh(6.5,1.2,.4)
x=T(1.5);put(bp(nz(1.5),120,900,1)*(.5+.5*np.sign(np.sin(2*np.pi*(9-3*x)*x)))*np.sin(np.pi*x/1.5)**2,11.3,.05,.2,.6)   # a rope takes the strain
suck(13,1.3,1.1);toll(13,73.4,1.25);boom(13,1.25,38,2.6)
[heart(t,.9) for t in(16.1,16.85,17.5,18.0)];boom(17.05,.6);metal(17.05,.9,620,1.4);riser(16.4,18.4,.9,60,420);roar(18.4,1.7,1.25);boom(18.4,1.2,34,2.2);crash(18.4,1.2)
wind(20.1,4,.9);riser(22.4,24,.7,80,620)
for i in range(4):
    boom(24+i,.95,48,1.0);metal(24+i,1.4,[640,820,1050,1500][i],1.6,[-.4,.4,0,.2][i]);whoosh(24+i,.5,.55)
riser(26,28,1.1);suck(28,.8,1);boom(28,1.4,36,2.4);crash(28,1.4);roar(28.45,1.2,.42);whoosh(28.45,.9,.9)
def hits(ts,g=.8,m=.8):
    for t in ts:boom(t,g,50,.8);metal(t,m,rng.uniform(900,2300),1,rng.uniform(-.5,.5));whoosh(t,.42,.6)
hits([32,32.75,33.4,33.8,34.6,35.3]);crash(33.8,.8);riser(35,36,.6,200,900)
whoosh(36,.8,.7);shimmer(36,3.4,1.1);x=T(1.0);put(bp(nz(1.0),180,700,1)*x*np.sin(2*np.pi*31*x).clip(0),36,.10,-.2,.4)  # the string drawn back
riser(37.6,38.97,.55,220,1300)
def arrow(t,g=1):whoosh(t+.12,.5,1.3*g,.35,700,9000);x=T(.4);put(np.sin(2*np.pi*196*x*(1-.1*x))*np.exp(-x*16),t,.35*g,-.2,.4)
arrow(38.97,1.2);suck(39.5,.45,1.2);boom(39.5,1.2,44,1.6);crash(39.5,1.1);[arrow(t,.7) for t in(40.2,41,42.9,43.3)];hits([41.3,42.4],.8,.4);crash(41.3,.8)
whoosh(44,.9,.8);shimmer(44,3.2,1.3,1568);wind(44,3.6,1.5,500,3000);ice(44.05,.5,30,.8);ice(46.5,.9,70,.9);riser(46,47.45,.6,300,1700);ice(47.42,1.8,130,1.0);boom(47.5,1.25,42,1.8);crash(47.5,1.3)
hits([48.4,49.3,50.1,51],.75,.3);[ice(t,.8,40,.6) for t in(48.4,49.3,50.1,51)];riser(51,52,.7,150,900)
for i in range(8):boom(52+i,.95,50,.9);whoosh(52+i,.45,.9);crash(52+i,.45,1.2);metal(52+i,.6,700+i*150,.9,(-1)**i*.5)
riser(58.6,60,.8)
for i in range(8):boom(60+i*.5,1,52,.6);whoosh(60+i*.5,.34,.8);crash(60+i*.5,.55,.9)
riser(62,64,1.1,100,1400)
for i in range(4):boom(64+i*2,1.4,33,2);crash(64+i*2,.9);whoosh(64+i*2,.7,1);hits([65.05+i*2,65.5+i*2],.8,.6)
for i in range(3):boom(72.1+i*.25,.9,55,.6);metal(72.1+i*.25,1.1,1400+i*300,1.2,(i-1)*.5)
riser(72.7,74,1);boom(74,1.4,36,2);crash(74,1.3);hits([75,75.9,77,77.8,78.6,79.3,80,80.8,81.4],.8,.7);roar(77.0,1.3,.55);crash(77,.9);crash(80,1);suck(82,.6,.9)
wind(82,4.6,1.4);heart(82.2,.8);riser(83,86.5,1.35,70,1500);roar(83.6,1.8,.7);whoosh(85.0,1.4,.9);suck(86.5,.9,1.3)
boom(86.5,1.7,34,3);roar(86.5,1.4,.6);crash(86.5,1.6);ice(86.55,1.2,110,.8);suck(87.25,.6,1.4);boom(87.25,1.5,37,3);crash(87.25,1.8,3.5);shimmer(87.3,3,1.2)
whoosh(90,1,.7);wind(87.5,8,.9);suck(95.5,.9,1.2)
for i in range(4):boom(95.5+i*.5,1.35 if i<3 else 1.7,40 if i<3 else 36.7,1.2 if i<3 else 3);metal(95.5+i*.5,1.3,900,1.8);crash(95.5+i*.5,.7 if i<3 else 1.6,2 if i<3 else 3.5)
whoosh(98.4,1.4,.7);shimmer(97.6,4,1);toll(99.98,73.4*1.0,.42,6);wind(97,7,1)

# ---------------------------------------------------------------- the hall, the voices, the mix
def hall(d,dec,pre,hf):
    n=int(d*R);x=np.arange(n)/R;o=[]
    for s in(0,1):
        q=np.random.default_rng(5+s).standard_normal(n);a=lp(q,hf,1)*np.exp(-x*6.9/dec);b=lp(q,1100,1)*np.exp(-x*6.9/(dec*1.35))*.9;o.append(np.concatenate([np.zeros(int(pre*R)),hp(a+b,110,1)]))
    h=np.stack(o,1);return h/np.sqrt((h**2).sum(0).mean())
H=hall(3.4,2.6,.028,5200);rev=lambda a,g:np.stack([fftconvolve(a[:,i],H[:,i])[:N] for i in(0,1)],1)*g
MIX={'str':(1.75,.30),'pad':(.95,.42),'brass':(.62,.38),'choir':(1.05,.55),'solo':(1.9,.45),'perc':(1.35,.26)}
music=np.zeros((N,2));JM=os.path.exists(f'{W}/battle.mp3')
def cue(name,src,t0,t1,lufs,tail=.5,rise=.012):
    """A recorded cue: its moment `src` lands on t0; it plays to t1 and rings out under the next one."""
    import pyloudnorm
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{W}/{name}.mp3','-ac','2','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(np.float64)
    a=a[int((src-.012)*R):int((src+t1-t0+tail)*R)];x=np.arange(len(a))/R;a=a*(np.clip(x/rise,0,1)*np.clip((t1-t0+tail-x)/tail,0,1)**1.5)[:,None]
    a*=10**((lufs-pyloudnorm.Meter(R).integrated_loudness(a))/20);i=int((t0-.012)*R) if t0>.02 else 0;a=a[:N-i];music[i:i+len(a)]+=a
if JM:   # the recorded cues, all 120 bpm in D, first beat of each at x.045
    cue('intro',2.045,0,24,-19,.35,.8);cue('full',24.045,24,52,-15.5,.4);cue('battle',22.045,52,82,-13.5,1.1);cue('full',72.045,82,86.5,-19,.15,.3)
    cue('dawn',2.045,86.5,95.5,-13.5,.5);cue('full',95.045,95.5,104,-13.5,.1);music+=rev(music,.10)
else:
    from concurrent.futures import ThreadPoolExecutor
    PLAYED=dict(zip(MIX,ThreadPoolExecutor(3).map(render,MIX)))
    for s,(g,w) in MIX.items():
        a=PLAYED[s].astype(np.float64);a=np.stack([hp(a[:,i],32 if s in('perc','pad','brass') else 60) for i in(0,1)],1);print(s,'rms %.4f peak %.2f'%(np.sqrt((a**2).mean()),abs(a).max()));music+=a*g+rev(a,g*w)
eff=fx[:N].astype(np.float64)+rev(wet[:N].astype(np.float64),.9)
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout;a=np.frombuffer(r,np.float32).astype(np.float64)
    on=np.flatnonzero(abs(a)>.012);a=a[max(0,on[0]-400):on[-1]+4000];act=a[abs(a)>.02];return a/np.sqrt((act**2).mean())*.13
voice=np.zeros((N,2));dry=np.zeros(N)
def say(p,t,g=1,room=.16,low=0):
    a=load(p);a=hp(a,75);a=np.tanh(a*1.5)/1.5
    if low:a=a+lp(a,240)*low
    a=a*g;i=int(t*R);a=a[:N-i];dry[i:i+len(a)]+=a;print(os.path.basename(p),'%.2f–%.2f'%(t,t+len(a)/R));z=np.zeros((N,2));z[i:i+len(a)]=a[:,None];voice[:]+=z+rev(z,g*room*1.1)
for i,t in enumerate([2.05,7.3,16.1,21.25,74.45,79.98,82.45,87.68,91.35]):say(f'{W}/n{i}.mp3',t,{5:1.3,7:1.4}.get(i,1.0) if JM else 1.0,.30,.55)
A=REPO+'/public/audio/'
for f,t in [('pick1',28.7),('pick9',37.35),('pick8',45.3)]:say(A+f+'.mp3',t,1.05,.14,.1)
for f,t in [('ult1',33.7),('ult9',41.2),('ult8',49.2)]:say(A+f+'.mp3',t,.95,.26,.15)
env=np.sqrt(lp(dry**2,6,1).clip(0));duck=1-(.62 if JM else .52)*np.clip(env/.07,0,1);duck=lp(np.concatenate([np.ones(R),duck]),5,1)[R:]
for k in(0,1):music[:,k]*=duck;eff[:,k]*=.35+.65*duck
g=np.ones(N)
def gate(a,b,k,r=.05):
    x=np.arange(N)/R;m=np.clip((x-a)/r,0,1)*np.clip((b-x)/r,0,1);g[:]*=1-(1-k)*m
gate(12.4,12.99,.12,.12);gate(20.02,20.2,.03,.03);gate(82.0,82.35,.35,.08)
# The arc: each act a little larger than the one before it.
if JM:x=np.arange(N)/R;music*=np.interp(x,[0,6,13,14,20,23.9,24,28,28.3,51.9,52,64,82,86.4,86.5,89],[.55,.7,.8,1,1.05,1.3,1.35,1.35,1.3,1.3,1.6,1.5,1.4,1.05,1.95,1.25])[:,None]
else:x=np.arange(N)/R;music*=np.interp(x,[0,20,23.8,24,27.9,28.1,36,40,44,48,52,60,64,72,74,82,86.4,87.2,95,97.5,104],[1.1,1.1,1.2,1.7,1.7,1.2,1.05,1.05,1.05,1.1,1.42,1.45,1.35,1.2,1.5,1.35,1.1,1.25,1.3,1.15,1.1])[:,None]
music*=g[:,None];eff*=(.25+.75*g)[:,None]
mix=music*1.0+eff*(.33 if JM else .62)+voice*(2.2 if JM else 1.9)
import pyloudnorm as pyln
meter=pyln.Meter(R)
for name,b in(('music',music),('fx',eff),('voice',voice)):print(name,'%.1f LUFS'%meter.integrated_loudness(b))
mix*=10**((-12.5-meter.integrated_loudness(mix))/20)
def limit(x,c=.89,look=.004,rel=.12):
    """Look-ahead limiter: gain falls before the peak and recovers slowly."""
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    p=np.minimum(1,c/np.maximum(1e-9,abs(x).max(1)));w=int(look*R)*2+1;q=minimum_filter1d(p,w);k=np.exp(-1/(rel*R));o=np.empty_like(q);y=1.
    for i,v in enumerate(q):y=v if v<y else 1-(1-y)*k if 1-(1-y)*k<v else v;o[i]=y
    return x*uniform_filter1d(o,w)[:,None]
if JM:wavfile.write(OUT[:-4]+'_music.wav',R,(np.clip(music*.8,-1,1)*32767).astype(np.int16))
mix=limit(np.tanh(mix*.9)/.9);x=np.arange(N)/R;mix*=(np.clip(x/.4,0,1)*np.clip((L-.05-x)/1.7,0,1))[:,None]
print('final %.1f LUFS, peak %.2f'%(meter.integrated_loudness(mix),abs(mix).max()));wavfile.write(OUT[:-4]+'_voice.wav',R,(np.clip(voice,-1,1)*32767).astype(np.int16));wavfile.write(OUT,R,(np.clip(mix,-1,1)*32767).astype(np.int16))
for s in range(0,L,4):print(s,'%.1f'%(20*np.log10(np.sqrt((mix[s*R:(s+4)*R]**2).mean())+1e-9)),end=' | ')
