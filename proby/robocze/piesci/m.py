import numpy as np, subprocess, sys, glob, os
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','44100','-f','f32le','-'],capture_output=True,stdin=subprocess.DEVNULL).stdout
    return np.frombuffer(r,dtype=np.float32)
def row(p):
    x=load(p); n=len(x); sr=44100
    e=np.array([np.sqrt((x[i:i+441]**2).mean()+1e-12) for i in range(0,max(1,n-441),441)]); pk=e.max(); on=np.flatnonzero(e>pk*.1); 
    s=np.abs(np.fft.rfft(x*np.hanning(n)))**2; f=np.fft.rfftfreq(n,1/sr); t=s.sum()
    b=[s[(f>=a)&(f<c)].sum()/t*100 for a,c in((0,200),(200,800),(800,2500),(2500,20000))]
    flat=np.exp(np.log(s[(f>500)&(f<8000)]+1e-12).mean())/(s[(f>500)&(f<8000)].mean()+1e-12)
    att=(np.argmax(e)-on[0])*10
    print(f"{os.path.basename(p)[:34]:34} {n/sr:5.2f}s czynne {on[0]*10:4d}-{on[-1]*10:4d} narast {att:4d}ms szczyt {20*np.log10(abs(x).max()+1e-9):5.1f} srodek {(s*f).sum()/t:6.0f}Hz pasma {b[0]:3.0f}/{b[1]:3.0f}/{b[2]:3.0f}/{b[3]:3.0f} plask {flat:.2f}")
for p in sys.argv[1:]: row(p)
