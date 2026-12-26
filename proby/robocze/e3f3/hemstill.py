import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
b=gc.Ubrany(D+'/mori/stala.vrm'); f=ruch.front(b); g0=b.p[f].reshape(16,13,3).copy()
row=f[-13:]
def stat(label):
    out=[]
    for clip in ruch.CLIPS:
        P=poses('przed',1,'stala',clip)[::5]; a=[];m=[]
        for q in P:
            x=b.posed(q)[0][row]; a.append(ruch.corner(x)); m.append(ruch.corner(x[3:10]))
        out.append(f'{clip}: {np.mean(a):.0f}/{max(a):.0f} srodek {np.mean(m):.0f}/{max(m):.0f}')
    print(label,'; '.join(out))
stat('A')
g=g0.copy()
x=g0[-1,:,0]
for r in range(-4,0):
    k=(1 if r>=-2 else .5 if r==-3 else .25)
    for c in (1,2):
        # gladka: kwartyka parzysta
        X=np.column_stack([np.ones(13),g0[r,:,0]**2,g0[r,:,0]**4]); s=np.linalg.lstsq(X,g0[r,:,c],rcond=None)[0]
        g[r,:,c]=g0[r,:,c]+k*(X@s-g0[r,:,c])
print(np.abs(g-g0).max((0,1)), g[-1], ruch.corner(g[-1]))
b.p[f]=g.reshape(-1,3); stat('gladki')
