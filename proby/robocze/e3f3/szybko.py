"""szybko.py KTO pozy:plik ...: rabek caly/srodek (srednio/najw), odleglosc od wzoru, szarpniecie; bez spodni"""
import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
who=sys.argv[1]; clips=ruch.CLIPS
def full(body):
    row=ruch.front(body)[-13:]; oth=np.setdiff1d(np.unique(body.t[(body.layer=='fartuch')&(body.piece=='przod')]),row)
    mid=(body.p[row[1:]]+body.p[row[:-1]])/2
    r=np.concatenate([row,oth[np.linalg.norm(body.p[oth][:,None]-mid,axis=2).min(1)<1e-5]]); return r[np.argsort(-body.p[r,0])]
for a in sys.argv[2:]:
    pk,path=a.split(':'); n=path.split('/')[-1][:-4]; b=gc.Ubrany(path); own=ruch.front(b); H=full(b)
    free=b.p[own,1]<.97
    for clip in clips:
        P=poses(pk,who,n,clip); X=np.array([b.posed(f)[0] for f in P])
        c=[ruch.corner(x[H]) for x in X]; m=[ruch.corner(x[H][np.abs(b.p[H,0])<.09]) for x in X]
        sh=ruch.shaken(np.array([ruch.in_hips(b,f,own) for f in P]))
        s=f'{pk:6}{clip:14} rabek {np.mean(c):3.0f}/{max(c):3.0f} (kl {int(np.argmax(c))}) srodek {np.mean(m):3.0f}/{max(m):3.0f}  szarp p99 {np.percentile(sh,99):4.0f} max {sh.max():4.0f} bezruch {sh[-10:].max():.2f}'
        try:
            z=np.load(f'{D}/wzor/{who}/{clip}.npz')['p'][:,:208]
            off=np.linalg.norm(X[:,own]-z,axis=2)[:,free]*100
            w=z.reshape(len(z),16,13,3)[:,-1]; cw=[ruch.corner(q) for q in w]
            s+=f'  od wzoru sr {off.max(1).mean():4.1f} max {off.max():4.1f}; wzor rabek {np.mean(cw):3.0f}/{max(cw):3.0f}'
        except FileNotFoundError: pass
        print(s)
