"""Z masek obrazu: świecący kontur protezy i linii włosów, igła, nić, szwy i środek soczewki w metrach świata -> g/linie.json."""
import json, numpy as np
from scipy.ndimage import binary_closing as bc, binary_dilation as bd, binary_fill_holes as fh, label, gaussian_filter1d as g1
q=json.load(open('g/maluj.json')); M=np.load('g/maski.npz'); H,W=M['fig'].shape; k=q['w']/W; pk=q['punkty']; SK=6.
sw=lambda p:np.stack([q['x0']+p[:,1]*k,q['y0']+q['h']-p[:,0]*k],1); pt=lambda n:np.array([q['x0']+(pk[n][0]+.25)*SK,q['y0']+(pk[n][1]-.735)*SK])
def obrys(m):
    """Najdłuższy zewnętrzny brzeg maski (śledzenie Moore'a)."""
    a,n=label(np.pad(m,2)); a=a==np.bincount(a.ravel())[1:].argmax()+1; r0,c0=np.argwhere(a)[0]; D=[(0,-1),(-1,-1),(-1,0),(-1,1),(0,1),(1,1),(1,0),(1,-1)]; p=(r0,c0); b=0; out=[]
    while True:
        out.append(p)
        for i in range(8):
            d=(b+i)%8; n_=(p[0]+D[d][0],p[1]+D[d][1])
            if a[n_]: p=n_; b=(d+5)%8; break
        if p==(r0,c0) and len(out)>8: break
    return np.array(out)-2
def dp(P,e):
    if len(P)<3: return P
    a,b=P[0],P[-1]; w=b-a; n=np.hypot(*w); d=np.abs((P[:,0]-a[0])*w[1]-(P[:,1]-a[1])*w[0])/n if n>1e-9 else np.hypot(*(P-a).T); i=d.argmax()
    return np.array([a,b]) if d[i]<e else np.vstack([dp(P[:i+1],e)[:-1],dp(P[i:],e)])
def kontur(m,od,e):
    o=obrys(bd(fh(bc(m,iterations=10)),iterations=od)); s=sw(o); return dp(np.stack([g1(s[:,i],7,mode='wrap') for i in(0,1)],1),e)
# proteza: cały obrys ręki; włosy: obrys głowy od lewej skroni przez czubek do soczewki
pro=kontur(M['proteza'],7,.022); g=sw(obrys(bd(fh(bc(M['glowa'],iterations=8)),iterations=8))); g=np.stack([g1(g[:,i],7,mode='wrap') for i in(0,1)],1)
socz=pt('soczewka') if 'soczewka' in pk else None; top=g[:,1].argmax(); g=np.roll(g,-top,0); y=g[:,1]; dol=y.max()-1.02
i=int(np.argmax(y<dol)); j=len(g)-int(np.argmax(y[::-1]<y.max()-.80)); gl=np.vstack([g[j:],g[:i]]) ; gl=gl if gl[0,0]<gl[-1,0] else gl[::-1]
wl=dp(gl,.022); ch=pt('chwyt'); PK=np.array(q['pk'])
json.dump(dict(proteza=pro.round(3).tolist(),wlosy=wl.round(3).tolist(),chwyt=ch.round(3).tolist(),pekniecie=PK.tolist()),open('g/linie.json','w'))
from PIL import Image,ImageDraw
im=Image.open('g/mural-tex-pelny.png'); f=Image.new('RGB',im.size,(74,70,110)); f.paste(im,(0,0),im); d=ImageDraw.Draw(f); px=lambda P:[((x-q['x0'])/k,(q['y0']+q['h']-y)/k) for x,y in P]
d.line(px(pro)+px(pro[:1]),fill=(87,240,192),width=15); d.line(px(wl),fill=(217,200,255),width=15); f.resize((500,718)).save('g/linie.png'); print(len(pro),len(wl),ch,np.hypot(*np.diff(pro,axis=0).T).sum(),np.hypot(*np.diff(wl,axis=0).T).sum())
