import numpy as np, subprocess
Z='/tmp/claude-0/s/999399459739/scratchpad/piesci/'; exec(open(Z+'m.py').read().split('def row')[0]); A='/home/user/SpinalTap/.claude/worktrees/piesci/packages/app/public/audio/'
sr=44100; out=np.zeros(sr*11)
def put(t,f,g):
    x=load(A+f)*g; i=int(t*sr); out[i:i+len(x)]+=x
def blow(t,sw,hit,own=True):
    put(t,*sw)
    if hit: put(t,*hit); own and put(t,'hit-punch-%03d.ogg'%(int(t*10)%3),.5)
# dziś: pudło, dwa trafienia, garda
for k,(t,h) in enumerate(((.3,0),(1.1,1),(1.8,1),(2.5,1))): blow(t,('swing-00%d.ogg'%(k%2),.35),h and ('impact-melee-000.ogg',.5))
put(3.5,'swing-000.ogg',.35); put(3.5,'impact-melee-000.ogg',.5); put(3.5,'block-000.ogg',.45)
for k,(t,h) in enumerate(((5.5,0),(6.3,1),(7.0,1),(7.7,1))): blow(t,('swing-fist-00%d.ogg'%(k%3),.35),h and ('punch-body-00%d.ogg'%k,.42))
put(8.7,'swing-fist-001.ogg',.35); put(8.7,'punch-body-000.ogg',.42); put(8.7,'punch-guard-000.ogg',.5)
out=out[:int(9.6*sr)]; print('szczyt',abs(out).max()); out*=.9/abs(out).max()
subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ar',str(sr),'-ac','1','-i','-','-q:a','3',Z+'piesci-przed-i-po.mp3'],input=out.tobytes(),check=True)
