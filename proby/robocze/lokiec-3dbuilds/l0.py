"""Siatka L0 z wymiarów brył 3D Builds: ręczna retopologia, zgodność z STL, role, wagi, wstawienie do VRM."""
import sys, io, struct, json, math
W='/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/'
sys.path.insert(0,W+'mods')
import numpy as np
from scipy.spatial import cKDTree
from zapis import Osoba, zapisz_glb
from atlas import Atlas
O='/tmp/claude-0/s/999399459739/scratchpad/lokiec-3dbuilds/'
T=[]  # (rogi 3x3, rola, czesc 0 ramie / 1 przedramie, gladka grupa)
def tri(a,b,c,rola,cz,g=None): T.append((np.array([a,b,c],float),rola,cz,g))
def fan(p,rola,cz):
    for i in range(1,len(p)-1): tri(p[0],p[i],p[i+1],rola,cz)
def pas(p,q,rola,cz,g=None,zamk=True):
    n=len(p)
    for i in range(n if zamk else n-1):
        j=(i+1)%n; tri(p[i],p[j],q[j],rola,cz,g); tri(p[i],q[j],q[i],rola,cz,g)
def okrag(x,r,n): # przeciwnie do wskazówek patrząc od +x
    a=np.arange(n)*2*math.pi/n; return [(x,r*math.cos(t),r*math.sin(t)) for t in a]
def obroc(k0): # odwrocenie nawiniecia od k0
    for i in range(k0,len(T)): T[i]=(T[i][0][::-1],)+T[i][1:]
N=20
# --- beben: 5 pasow po obwodzie; segmenty calkiem pod szyjka (|x|<17, |y|<14) pominiete
xs=[-20.5,-9.5,-6.5,6.5,9.5,20.5]
for i in range(5):
    a,b=okrag(xs[i],32,N),okrag(xs[i+1],32,N); rola='guma' if i in(1,3) else 'rdzen2'
    for k in range(N):
        j=(k+1)%N
        if i in(1,2,3) and a[k][2]>0 and max(abs(a[k][1]),abs(a[j][1]))<14: continue
        tri(a[k],a[j],b[j],rola,0,'beben'); tri(a[k],b[j],b[k],rola,0,'beben')
# --- szyjka
s=[(17,14),(-17,14),(-17,-14),(17,-14)]
pas([(x,y,28) for x,y in s],[(x,y,46) for x,y in s],'rdzen2',0)
# --- pokrywy osi
def dwie(f):
    k0=len(T); f(); 
    for t in T[k0:len(T)]: T.append(((t[0]*[-1,1,1])[::-1],)+t[1:])
def pokrywa():
    a,b=okrag(27.6,17,12),okrag(29,16,12); pas(a,b,'akcent',1,'pokr'); fan(b,'akcent',1)
dwie(pokrywa)
# --- policzki widel: luk co 18 st. od -18 do 198, potem stopa
def policzek():
    ang=np.radians(np.arange(-18,199,18)); luk=lambda x,r:[(x,r*math.cos(t),r*math.sin(t)) for t in ang]
    obr=lambda x,d:luk(x,32-d)+[(x,-16+d*.8,-58),(x,16-d*.8,-58)]
    zew,kr,wew=obr(27.5,1.5),obr(26,0),obr(21,0)
    fan(zew,'stal',1); m=len(kr)-1
    kol=lambda p:[p[m]]+p[:m]   # od stopy przodem w gore, bez dolnej krawedzi
    pas(kol(kr),kol(zew),'stal',1,'faza',False); pas(kol(wew),kol(kr),'stal',1,'bok',False)
    fan([wew[m],wew[m-1],wew[m-2],wew[0]],'stal',1)
dwie(policzek)
# --- stopa widel
pas([(-21,-16,-58),(21,-16,-58)],[(-21,-16,-44),(21,-16,-44)],'stal',1,None,False)
pas([(21,16,-58),(-21,16,-58)],[(21,16,-44),(-21,16,-44)],'stal',1,None,False)
fan([(-21,-16,-44),(21,-16,-44),(21,16,-44),(-21,16,-44)],'stal',1)
# --- kolnierze
tg=math.tan(math.radians(16))
def okt(h):
    v=[]
    for i in range(8):
        a,b=math.radians(45*i),math.radians(45*(i+1)); p,q=h[i],h[(i+1)%8]; d=math.sin(b-a)
        v.append(((p*math.sin(b)-q*math.sin(a))/d,(q*math.cos(a)-p*math.cos(b))/d))
    return v
def kolnierz(h,rim,far,zn,cz):
    k0=len(T); p,q,r=okt(h),okt([x-2 for x in h]),okt([x-1.5 for x in h])
    pl=lambda x,y,d:zn*(rim-zn*0-tg*y+d)
    A=[(x,y,pl(x,y,0)) for x,y in r]; B=[(x,y,pl(x,y,1.5)) for x,y in p]; C=[(x,y,zn*(far-2)) for x,y in p]; D=[(x,y,zn*far) for x,y in q]
    pas(A,B,'oslona2',cz); pas(B,C,'oslona',cz); pas(C,D,'oslona2',cz); fan(D,'oslona',cz); fan(A[::-1],'guma',cz)
    if zn<0: obroc(k0)
kolnierz([35.5,30,31,30,36,45,43.5,38.5],40,62,1,0)
kolnierz([40,42,45,40,36.5,35,38,40],50,74,-1,1)
V=np.array([t[0] for t in T]); nT=len(T)
n=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]); ar=np.linalg.norm(n,axis=1)/2; n/=2*ar[:,None]
print('trojkaty',nT,'zdegenerowane',int((ar<.01).sum()))
for r in sorted({t[1] for t in T}): print(' ',r,sum(t[1]==r for t in T))
# --- zgodnosc z STL
b=open(O+'lokiec.stl','rb').read(); m=struct.unpack_from('<I',b,80)[0]
s=np.frombuffer(b,np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]),m,84)['v'].astype(float)
def probki(t,na=.6):
    los=np.random.default_rng(1); a=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)/2
    k=np.repeat(np.arange(len(t)),np.maximum(1,(a/na).astype(int))); u=los.random((len(k),2)); f=u.sum(1)>1; u[f]=1-u[f]
    return t[k,0]+(t[k,1]-t[k,0])*u[:,:1]+(t[k,2]-t[k,0])*u[:,1:],k
ps,_=probki(s,.3); pl,kl=probki(V); d=cKDTree(ps).query(pl)[0]
print('L0 -> STL mm: srednio %.2f p95 %.2f max %.2f'%(d.mean(),np.quantile(d,.95),d.max()))
for r in sorted({t[1] for t in T}):
    q=np.array([T[k][1]==r for k in kl]); print('   ',r,'max %.2f'%d[q].max())
print('gabaryt L0',V.reshape(-1,3).min(0).round(1),V.reshape(-1,3).max(0).round(1),'STL',s.reshape(-1,3).min(0).round(1),s.reshape(-1,3).max(0).round(1))
np.savez(O+'l0.npz',V=V,cz=[t[2] for t in T])
# --- kolizje L0 co 1 stopien: punkty przedramienia w bryłach ramienia i odwrotnie (parzystosc promienia niepewna dla otwartych, wiec przeciecia krawedzi)
C=np.array([t[2] for t in T])
def przeciecia(A,B):
    """Liczba par krawedz A x trojkat B."""
    o=A.reshape(-1,3); e=np.roll(A,-1,1).reshape(-1,3)-o; ile=0; gdzie=[]
    for t in B:
        e1,e2=t[1]-t[0],t[2]-t[0]; h=np.cross(e,e2); a=h@e1; ok=abs(a)>1e-9; f=np.where(ok,1/np.where(ok,a,1),0)
        ss=o-t[0]; u=f*(ss*h).sum(1); q=np.cross(ss,e1); v=f*(q*e).sum(1); w=f*(q@e2)
        x=ok&(u>0)&(v>0)&(u+v<1)&(w>1e-6)&(w<1-1e-6); ile+=int(x.sum())
    return ile
def obr(P,k):
    k=math.radians(k); c,s_=math.cos(k),math.sin(k)
    # zgiecie: -z idzie ku -y
    y,z=P[...,1],P[...,2]; return np.stack([P[...,0],y*c+z*s_,-y*s_+z*c],-1)
G,D=V[C==0],V[C==1]; zle=[]
for k in range(0,131):
    R=obr(D,k); 
    if przeciecia(G,R)+przeciecia(R,G): zle.append(k)
print('kolizje L0 (stopnie):',zle[:3],'...' if len(zle)>3 else '', 'pierwsza:',zle[0] if zle else None)
# --- na postac
o=Osoba('/home/user/SpinalTap/packages/app/public/models/ganger.vrm')
L,H,U=[o.poz['J_Bip_L_'+k] for k in ('LowerArm','Hand','UpperArm')]
def dd(v): v=v*[1,0,1]; return v/np.linalg.norm(v)
def baza(z): x=np.array([0,1.,0]); return np.stack([x,np.cross(z,x),z])   # wiersze: x na zewnatrz, y w tyl, z ku barkowi
Bu,Bf=baza(dd(U-L)),baza(dd(L-H)); assert np.linalg.det(Bu)>.99 and Bu[1][2]>.9
przed=sum(len(q['T']) for q in o.prym)
skora=lambda m:'Body_00_SKIN' in m
reka=lambda c:(c[:,0]<L[0]+.12)&(c[:,0]>L[0]-.12)
nu,nf=np.array([0,tg,1.]),np.array([0,tg,-1.]); w=math.hypot(1,tg)
pu,pf=nu/w@Bu,nf/w@Bf
# skora nad stawem idzie tylko za ramieniem, pod stawem tylko za przedramieniem (staw jest sztywny)
zm=0
for q in o.prym:
    if not skora(q['mat']): continue
    k=o.kosci(q['skora']); iu,il=k.index('J_Bip_L_UpperArm'),k.index('J_Bip_L_LowerArm'); J=q['J'].copy()
    gora=(q['P']-L)@Bu[2]>0; blisko=np.abs(q['P'][:,0]-L[0])<.12
    a=(blisko&gora)[:,None]&(J==il); b_=(blisko&~gora)[:,None]&(J==iu); J[a]=iu; J[b_]=il
    if a.any() or b_.any(): q['J']=J; q['zmiana']=True; zm+=int(((a|b_)&(q['W']>0)).any(1).sum())
print('wierzcholki skory z poprawiona waga',zm)
o.tnij(skora,[(pu,pu@L+.045/w),(pf,pf@L+.055/w)],reka)
po=sum(len(q['T']) for q in o.prym)
print('siatka ciala przed/po cieciu',przed,po)
P=np.where(C[:,None,None]==0,V*1e-3@Bu,V*1e-3@Bf)+L
Nn=np.where(C[:,None]==0,n@Bu,n@Bf)
# normalne: grupy gladkie usredniane po polozeniu
NV=np.repeat(Nn[:,None],3,1); gr={}
for i,t in enumerate(T):
    if t[3]:
        for j in range(3): gr.setdefault((t[3],t[2],*V[i,j].round(3)),[]).append((i,j))
for l in gr.values():
    q=sum(n[i]*ar[i] for i in {i for i,_ in l})
    for i,j in l:
        s_=sum(n[k]*ar[k] for k in {k for k,_ in l} if n[k]@n[i]>math.cos(math.radians(35))); s_=s_/np.linalg.norm(s_); NV[i,j]=s_@(Bu if C[i]==0 else Bf)
at=Atlas({}); im=at.obraz(); bb=io.BytesIO(); im.save(bb,'PNG'); open(O+'atlas.png','wb').write(bb.getvalue())
UV=np.array([[at.probka(t[1],('szary-pomarancz','x'))]*3 for t in T])
Wg=np.zeros((nT*3,2)); Wg[np.arange(nT*3),np.repeat(C,3)]=1
dane=np.c_[P.reshape(-1,3),NV.reshape(-1,3),UV.reshape(-1,2),Wg].round(7)
u,inv=np.unique(dane,axis=0,return_inverse=True); inv=inv.ravel()
m=dict(P=u[:,:3],N=u[:,3:6],U=u[:,6:8],W=u[:,8:],T=inv.reshape(-1,3),kosci=['J_Bip_L_UpperArm','J_Bip_L_LowerArm'],cz=C,id='lokiec-3dbuilds')
o.dodaj(m,bb.getvalue()); o.zapisz(O+'lokiec.vrm')
print('VRM trojkaty',sum(len(q['T']) for q in o.prym),'wierzcholki czesci',len(u))
print('GLB',zapisz_glb(O+'lokiec.glb',m,o))
