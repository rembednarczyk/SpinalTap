import sys; S='/tmp/claude-0/s/999399459739/scratchpad'
sys.path.insert(0,S+'/f4'); from fit2 import *
for ps in (('1','kucanie',60,'L'),('1','siad',60,'L'),('1','bieg',10,'L')):
    X,K,up=P2(*ps); s=X@K/(K@K); r=X-s[:,None]*K; out=np.cross(up,K); out/=np.linalg.norm(out); out*=np.sign(out[0]); h=r@up*1000; o=r@out*1000
    print(ps,'wysokosc nad osia mm; kolumny: na zewnatrz mm'); C=range(-90,100,20); print('      ',' '.join('%4d'%c for c in C))
    for s0 in np.arange(.15,1.,.1): print('%.2f  '%s0,' '.join('%4.0f'%h[k].max() if (k:=(abs(s-s0)<.08)&(abs(o-c)<10)).any() else '   -' for c in C))
