"""Z masek obrazu: świecący kontur protezy i linii włosów, igła, nić i szwy w metrach świata, każdy punkt z szerokością linii (x, y, m) -> g/linie.json. Z tych samych linii powstają gra i obraz na telefon."""
import json, math, numpy as np
from scipy.ndimage import binary_closing as bc, binary_dilation as bd, binary_fill_holes as fh, label, gaussian_filter1d as g1
PLATY=[(322.52,323.17,8.44,9.3),(322.52,323.17,11.22,11.5),(323.17,324.6,5.5,11.5),(324.6,326.3,8.44,9.3),(324.6,326.3,11.22,11.5),(326.3,326.62,6.6,11.5)]   # x od, do, y od, do: mur między ramami okien
SOCZ=(324.435,10.07,.066,.118)
SZER=dict(bark=.06,ramie=.04,dlon=.026,wlosy=.032,nic=.024,igla=.052); ZWEZENIE=.28   # m; włosy zaczynają się od zera na tylu metrach
q=json.load(open('g/maluj.json')); M=np.load('g/maski.npz'); H,W=M['fig'].shape; k=q['w']/W; pk=q['punkty']; SK=6.
sw=lambda p:np.stack([q['x0']+p[:,1]*k,q['y0']+q['h']-p[:,0]*k],1); pt=lambda n:np.array([q['x0']+(pk[n][0]+.25)*SK,q['y0']+(pk[n][1]-.735)*SK])
wm=lambda m,x,y:m[min(max(int((q['y0']+q['h']-y)/k),0),H-1),min(max(int((x-q['x0'])/k),0),W-1)]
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
    a,b=P[0],P[-1]; w=b[:2]-a[:2]; n=np.hypot(*w); d=np.abs((P[:,0]-a[0])*w[1]-(P[:,1]-a[1])*w[0])/n if n>1e-9 else np.hypot(*(P-a).T[:2]); i=d.argmax()
    return np.array([a,b]) if d[i]<e else np.vstack([dp(P[:i+1],e)[:-1],dp(P[i:],e)])
gladki=lambda s,w:np.stack([g1(s[:,i],w,mode='wrap') for i in(0,1)],1)
kontur=lambda m,z,od:gladki(sw(obrys(bd(fh(bc(m,iterations=z)),iterations=od))),7)
def odcinki(P,ok,w,e):
    """Ciągi punktów z ok, od miejsca przerwy; osobno na każdą szerokość, sąsiednie mają wspólny punkt."""
    s=next(i for i in range(len(P)) if not ok[i]); P,ok,w=(np.roll(a,-s,0) for a in(P,ok,w)); out=[]; r=[]
    for i in range(len(P)):
        if ok[i] and r and w[i]!=w[r[0]]: out.append(r+[i]); r=[i]
        elif ok[i]: r.append(i)
        else: out.append(r); r=[]
    out.append(r); return [np.column_stack([dp(P[r],e),np.full(len(dp(P[r],e)),w[r[0]])]) for r in out if len(r)>1 and np.hypot(*np.diff(P[r],axis=0).T).sum()>.05]
# proteza: obrys ręki tam, gdzie nie tną go okna z ramami, bez miejsca przy igle i bez wnętrza między palcami (z palców zostają boki dłoni i końce)
pro=kontur(M['proteza'],10,7); x,y=pro.T; pa=M['proteza']; kol=lambda y:np.flatnonzero(pa[min(max(int((q['y0']+q['h']-y)/k),0),H-1)])*k+q['x0']
widac=np.array([any(a-.02<u<b+.02 and c+.02<v<d-.02 for a,b,c,d in PLATY) for u,v in pro]); igla=(x<323.5)&(y>7.8)&(y<8.4)
miedzy=np.array([v>7.43 and v<8.0 and u<324.4 and (lambda r:len(r)>0 and r.min()<u<r[r<324.5].max())(kol(v)) for u,v in pro])
szer=np.where((x>324.95),SZER['bark'],np.where((x<324.5)&(y<8.75),SZER['dlon'],SZER['ramie'])); ramie=odcinki(pro,widac&~igla&~miedzy,szer,.026)
dl=lambda m:sum(np.hypot(*(pro[(i+1)%len(pro)]-pro[i])) for i in np.flatnonzero(m)); palce=(x<324.5)&(y<8.0)&~igla; print('kontur palców: ucięte',round(dl(palce&miedzy)/dl(palce),2))
# włosy: od lewej skroni przez czubek do soczewki, tuż przy włosach, z lewej od zera
g=kontur(M['glowa'],4,6); g=np.roll(g,-g[:,1].argmax(),0); v=g[:,1]; j=len(g)-int(np.argmax(v[::-1]<v.max()-.92)); i=int(np.argmax(v<v.max()-1.02)); a,b=g[j:],g[:i]; gl=np.vstack([a,b]); gl=gl if gl[0,0]<gl[-1,0] else gl[::-1]
r=np.hypot(gl[:,0]-SOCZ[0],gl[:,1]-SOCZ[1])<SOCZ[3]+.02; gl=gl[:int(np.argmax(r))] if r.any() else gl
s=np.r_[0,np.cumsum(np.hypot(*np.diff(gl,axis=0).T))]; z=int(np.argmax(s>=ZWEZENIE)); e=.02
while True:
    wl=np.vstack([dp(gl[:z+1],e)[:-1],dp(gl[z:],e)])
    if len(wl)>=25: break
    e*=.93
s=np.r_[0,np.cumsum(np.hypot(*np.diff(wl,axis=0).T))]; wl=np.column_stack([wl,np.maximum(SZER['wlosy']*np.minimum(1,s/ZWEZENIE),.002)])
# igła: łuk przez chwyt, ostrze przy początku pęknięcia i 7 cm od najbliższego palca; oczko 15 cm nad chwytem
ch=pt('chwyt'); PK=np.array(q['pk']); T=np.array([323.345,7.165]); c_=ch-T; L=np.hypot(*c_); ws=.15; R=(L*L/4+ws*ws)/(2*ws); C=(ch+T)/2+np.array([c_[1],-c_[0]])/L*(R-ws); k0=math.atan2(*(ch-C)[::-1]); k1=math.atan2(*(T-C)[::-1])%(2*math.pi)
n=9; al=np.linspace(k0-.15/R,k1,n); ig=np.column_stack([C[0]+R*np.cos(al),C[1]+R*np.sin(al),[SZER['igla']*min(1,1.2-i/(n-1)) for i in range(n)]])
# nić: z oczka za dłonią do pęknięcia; widać ją tylko poza palcami
P=np.array([ig[0,:2],(323.60,8.30),(323.74,8.06),(323.80,7.74),(323.66,7.36),(323.52,7.12),PK[0]]); t=np.linspace(0,1,400)
from scipy.interpolate import PchipInterpolator as pc
u=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; P=pc(u/u[-1],P)(t); reka=bd(pa,iterations=9); wolna=np.array([not wm(reka,*p) for p in P]); wolna[0]=False
nic=[np.column_stack([a[:,:2],np.full(len(a),SZER['nic'])]) for a in odcinki(P,wolna,np.ones(len(P)),.008) if np.hypot(*(a[-1]-a[0])[:2])>.1]
# szwy: po dwa na odcinek pęknięcia, w poprzek
for a,b in zip(PK,PK[1:]):
    d=(b-a)/np.hypot(*(b-a)); m=np.array([-d[1],d[0]])*.09+[0,.02]
    for f in(.25,.75): p=a+(b-a)*f; nic.append(np.column_stack([[p-m,p+m],[SZER['nic']]*2]))
LI=dict(ramie=ramie,wlosy=[wl],igla=[ig],nic=nic); json.dump(dict(platy=PLATY,socz=SOCZ,pekniecie=PK.tolist(),**{a:[np.round(p,3).tolist() for p in b] for a,b in LI.items()}),open('g/linie.json','w'))
from PIL import Image,ImageDraw
im=Image.open('g/mural-tex-pelny.png'); f=Image.new('RGB',im.size,(74,70,110)); f.paste(im,(0,0),im); d=ImageDraw.Draw(f)
for a,c in dict(ramie=(87,240,192),wlosy=(217,200,255),igla=(234,255,248),nic=(255,61,110)).items():
    for p in LI[a]:
        for u,v in zip(p,p[1:]): d.line([((o[0]-q['x0'])/k,(q['y0']+q['h']-o[1])/k) for o in(u,v)],fill=c,width=max(1,round((u[2]+v[2])/2/k)))
f.resize((1000,1437)).save('g/linie.png'); m2=lambda P:sum(np.hypot(*(v-u)[:2])*(u[2]+v[2])/2 for p in P for u,v in zip(p,p[1:]))
print({a:(len(b),sum(len(p)-1 for p in b),round(m2(b),3)) for a,b in LI.items()},'ostrze od palca',round(float(min(np.hypot(*(sw(np.argwhere(pa))-ig[-1,:2]).T))),3),'najniższy palec',round(q['y0']+q['h']-np.argwhere(pa[:, :int(1.8/k)])[:,0].max()*k,3),'pierwszy ścieg',nic[-2*(len(PK)-1)][:,1].max())
