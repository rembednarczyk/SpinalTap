import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
b=gc.Ubrany(D+'/mori/n2.vrm'); own=np.unique(b.t[b.layer=='fartuch'])
for clip in ruch.CLIPS:
    A,B=poses('daleko','1','n2',clip),poses('dal4','1','n2',clip)
    d=np.array([np.linalg.norm(b.posed(x)[0][own]-b.posed(y)[0][own],axis=1) for x,y in list(zip(A,B))[::5]])*1000
    print(f'{clip:15} sr {d.mean():5.1f} mm  p95 {np.percentile(d,95):5.1f}  najw {d.max():6.1f}  punktow>2mm {int((d.max(0)>2).sum())}/{len(own)}')
