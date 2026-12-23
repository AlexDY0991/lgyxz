"""Cuts the one-take narration into n0..n8.mp3, tightens pauses, lifts whispers; usage: vocut.py TAKE.mp3 OUTDIR (times fit the current take)"""
import sys,subprocess,numpy as np;from scipy.io import wavfile
R=48000
y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
L=[[(1.2,1.72),(2.75,4.05)],[(5.46,6.8),(7.16,8.46)],[(9.62,10.42),(10.91,12.22)],[(13.38,14.22),(15.1,16.44)],[(17.85,18.58),(19.44,20.72)],[(21.52,22.17),(23.04,24.18)],[(25.75,26.95)],[(28.1,29.05),(29.56,30.32)],[(31.78,33.16),(34.25,35.55)]]
G=[.42,.38,.34,.40,.38,.20,0,.18,.45];K=[.4]*7+[.08,.4]
for i,(ph,g) in enumerate(zip(L,G)):
    seg=[y[int(a*R):int(b*R)].copy() for a,b in ph];lv=[20*np.log10(np.sqrt((s[abs(s)>.1*abs(s).max()]**2).mean())) for s in seg];top=max(lv);o=[]
    for j,(s,v) in enumerate(zip(seg,lv)):
        s*=10**((-14-(top-v)*K[i]-v)/20);n=int(.018*R);s[:n]*=np.linspace(0,1,n);s[-2*n:]*=np.linspace(1,0,2*n);o+=([np.zeros(int(g*R))] if j else [])+[s]
    x=np.concatenate(o);x*=min(1,.95/abs(x).max());wavfile.write(f'{sys.argv[2]}/n{i}.wav',R,(x*32767).astype(np.int16));subprocess.run(['ffmpeg','-y','-v','error','-i',f'{sys.argv[2]}/n{i}.wav','-q:a','0',f'{sys.argv[2]}/n{i}.mp3']);print(i,'%.2f'%(len(x)/R),[round(v) for v in lv])
