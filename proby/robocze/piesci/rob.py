import numpy as np, subprocess, sys
exec(open('/tmp/claude-0/s/999399459739/scratchpad/piesci/m.py').read().split('def row')[0])
Z='/tmp/claude-0/s/999399459739/scratchpad/piesci/'; OUT=sys.argv[1]; sr=44100
rms50=lambda x: 20*np.log10(max(np.sqrt((x[i:i+2205]**2).mean()) for i in range(0,max(1,len(x)-2205),220)))
for f in ('gra-swing-000.ogg','gra-impact-melee-000.ogg','gra-block-000.ogg','gra-hit-punch-000.ogg'): print(f,round(rms50(load(Z+f)),1))
def cut(src,dst,dur,level,extra=None):
    x=load(Z+'zrodla/'+src).astype(float); e=np.abs(x); on=np.flatnonzero(e>e.max()*.08)[0]; a=max(0,on-int(.004*sr)); x=x[a:a+int(dur*sr)].copy()
    k=int(.003*sr); x[:k]*=np.linspace(0,1,k); k=int(.06*sr); k=min(k,len(x)//2); x[-k:]*=np.linspace(1,0,k)
    x*=10**((level-rms50(np.pad(x,(0,2205))))/20); pk=np.abs(x).max()
    if pk>.95: x=np.tanh(x/pk*1.2)/np.tanh(1.2)*.95
    af=['-af',extra] if extra else []
    subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ar',str(sr),'-ac','1','-i','-',*af,'-c:a','libvorbis','-q:a','4','-map_metadata','-1',OUT+'/'+dst],input=x.tobytes(),check=True)
    y=load(OUT+'/'+dst); print(dst,f'{len(y)/sr:.2f}s rms50 {rms50(y):.1f} szczyt {np.abs(y).max():.2f}')
for i,h in enumerate((12,14,17,18)): cut(f'hp/hits/hit{h}.mp3.flac',f'punch-body-00{i}.ogg',.32,-12)
cut('hp/hits/hit32.mp3.flac','punch-guard-000.ogg',.26,-12,'lowpass=f=2200')
for i,h in enumerate((4,6,9)): cut(f'sw/swishes/swish-{h}.wav',f'swing-fist-00{i}.ogg',.2,-13)
