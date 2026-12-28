"""Składa trzy wersje w układzie muru: x świata, y, w (od lica ku ulicy; z=-72.5-w). Wynik g/<w>-gra.json: siatki tekst i barwa."""
import json,sys,numpy as np
sys.argv=['x']; import postac; from postac import rura,walec,klocek,unit,curve,hexa,KOL
class B:
    def __init__(s): s.p=[];s.n=[];s.c=[];s.uv=[];s.ln=[]
    def d(s,p,t,kol,lit=0,sm=False):
        p=np.asarray(p,float); T=p[np.asarray(t)]; n=unit(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]))
        c=hexa(KOL.get(kol,kol))*(lit or 1); s.p.append(T.reshape(-1,3)); s.n.append(np.repeat(n,3,0)); s.c.append(np.tile([*c,0. if lit else .83],(len(T)*3,1))); s.uv.append(np.full((len(T)*3,2),-1.)); s.ln.append(np.full(len(T),bool(lit)))
    def pudlo(s,a,b,kol,lit=0,bez=()):  # prostopadłościan; bez: pominięte ścianki
        a,b=np.minimum(a,b),np.maximum(a,b); P=np.array([[ (a,b)[i>>2&1][0],(a,b)[i>>1&1][1],(a,b)[i&1][2]] for i in range(8)]); F=dict(L=(0,1,3,2),P=(4,6,7,5),D=(0,4,5,1),G=(2,3,7,6),T=(0,2,6,4),F=(1,5,7,3)); t=[]
        for k,q in F.items():
            if k not in bez and k!='T': t+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
        s.d(P,t,kol,lit)
    def prosto(s,x0,y0,x1,y1,w,fuv): # kwadrat malunku
        P=np.array([[x0,y0,w],[x1,y0,w],[x1,y1,w],[x0,y1,w]]); T=P[[0,1,2,0,2,3]]; s.p.append(T); s.n.append(np.tile([0,0,1.],(6,1))); s.c.append(np.tile([1,1,1,.83],(6,1))); s.uv.append(np.array([fuv(*q[:2]) for q in T])); s.ln.append(np.zeros(2,bool))
def z_low(b,w,sk,x0,y0,w0,spl=1.):
    d=json.load(open(f'g/{w}-low.json')); p=np.array(d['p']); f=lambda q:np.asarray(q)*[sk,sk,sk*spl]+[x0,y0,w0]; P=f(p); n=np.array(d['n']); lit=np.array(d['lit'],bool); c=np.array(d['c'])
    if spl<1: n=unit(n*[1,1,1/ (spl**.5)])
    b.p.append(P); b.n.append(n); b.c.append(np.column_stack([np.where(lit[:,None],c,1.),np.where(lit,0.,.83)])); b.uv.append(np.where(lit[:,None],-1.,np.array(d['uv']))); b.ln.append(lit[::3]); return f,d['punkty']
def pekniecie(b,pk,szer=.05,co=.26,r=.014,dl=.17,w=.012):
    """Ciemna rysa w tynku i świecące szwy w poprzek."""
    pk=np.array(pk,float); g=unit(np.gradient(pk,axis=0)); nb=np.stack([-g[:,1],g[:,0]],1); k=len(pk); sz=szer*np.array([.15]+[1.,.6]*k)[:k]; sz[-1]=0
    P=np.vstack([np.column_stack([pk+nb*sz[:,None]/2,np.full(k,w)]),np.column_stack([pk-nb*sz[:,None]/2,np.full(k,w)])]); t=[]
    for i in range(k-1): t+=[[i,k+i,k+i+1],[i,k+i+1,i+1]]
    P2=P[np.array(t)]; nz=np.cross(P2[:,1]-P2[:,0],P2[:,2]-P2[:,0])[:,2]; t=[q if z>0 else q[::-1] for q,z in zip(t,nz)]; b.d(P,t,'#14121c')
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pk,axis=0),axis=1))]; pop=None
    for i,s_ in enumerate(np.arange(co*.45,L[-1]-co*.3,co)):
        q=np.array([np.interp(s_,L,pk[:,0]),np.interp(s_,L,pk[:,1])]); j=np.searchsorted(L,s_)-1; dn=nb[max(j,0)]; dg=g[max(j,0)]*.05
        a=[*(q-dn*dl/2-dg),w]; c=[*(q+dn*dl/2+dg),w]; m=[*q,w+.045]; p_,t_=rura([a,m,c],r,3); b.d(p_,t_,'nic',1.25)
    return
def reflektor(b,mur,gl,cel_):
    """Naświetlacz na wysięgniku: podstawa na murze, rura, głowica z małą świecącą szybą."""
    mur,gl,ax=np.array(mur,float),np.array(gl,float),unit(np.array(cel_,float)-gl); b.pudlo(mur-[.06,.06,0],mur+[.06,.06,.04],'metal')
    b.d(*rura([mur,mur+(gl-mur)*[.15,.1,.75],gl-ax*.12],.022,3),'ciemny'); x=unit(np.cross(ax,(0,1,0))); y=np.cross(x,ax)
    p,t=postac.loft([gl-ax*.13,gl],[.07,.13],[.06,.09],x,y,4,2.); b.d(p,t,'ciemny'); q=[gl+ax*.006+x*.115*np.cos(a)+y*.08*np.sin(a) for a in np.radians((0,90,180,270))]; T=[[0,1,2],[0,2,3]]
    if np.cross(q[1]-q[0],q[2]-q[0])@ax<0: T=[k[::-1] for k in T]
    b.d(q,T,'lampa',1.3)
def zapis(n,b,opis):
    p=np.concatenate(b.p); T=p.reshape(-1,3,3); pole=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)/2; ln=np.concatenate(b.ln); W=np.column_stack([p[:,0],p[:,1],-72.5-p[:,2]]); N=np.concatenate(b.n)*[1,1,-1]
    # uklad gry: zamiana znaku z odwraca nawinięcie, więc kolejność w trójkącie zostaje jak w siatkach miasta (lewoskrętny)
    json.dump(dict(p=W.round(4).ravel().tolist(),n=N.round(3).ravel().tolist(),c=np.concatenate(b.c).round(4).ravel().tolist(),q=np.concatenate(b.uv).round(5).ravel().tolist()),open(f'g/{n}-gra.json','w'))
    # zasłonięcie okien patrząc na wprost
    from PIL import Image,ImageDraw
    K=200; im=Image.new('L',(int(5*K),int(6*K))); dr=ImageDraw.Draw(im)
    for t in T[:, :, :2]: dr.polygon([((x-322)*K,(12-y)*K) for x,y in t],fill=255)
    A=np.asarray(im)>0; ok={}
    for nm,(x0,x1) in dict(okno2=(321.7,323.0),okno3=(324.77,326.13)).items():
        for pi,(y0,y1) in dict(p2=(6.67,8.25),p3=(9.47,11.05)).items():
            q=A[int((12-y1)*K):int((12-y0)*K),max(0,int((x0-322)*K)):int((x1-322)*K)]; ok[nm+pi]=round(float(q.mean())*100,1)
    print(n,'trójkąty',len(T),'wierzchołki',len(np.unique(np.round(np.column_stack([p,np.concatenate(b.n),np.concatenate(b.uv)]),3),axis=0)),'światło m2',round(pole[ln].sum(),3),'przód',round(float(np.abs(np.cross(T[ln][:,1]-T[ln][:,0],T[ln][:,2]-T[ln][:,0])[:,2]).sum()/4),3),'x',p[:,0].min().round(2),p[:,0].max().round(2),'y',p[:,1].min().round(2),p[:,1].max().round(2),'występ',p[:,2].max().round(2),'zasłonięte %',ok)
    opis={k:np.asarray(v).tolist() for k,v in opis.items()}; json.dump(opis,open(f'g/{n}-opis.json','w'))
# 1. rzeźba
b=B(); sk=3.85; f,m=z_low(b,'rzezba',sk,323.82,5.68,.02)
kn=f([-.13,.62,.012]); b.d(*walec([kn[0],kn[1],0],[kn[0],kn[1],.06],.05,.04,6),'metal')
pekniecie(b,[(kn[0],kn[1]),(323.42,7.80),(323.36,7.5),(323.62,7.2),(323.55,6.85),(323.78,6.45)],co=.29)
# kabel zasilania od kołnierza do gzymsu
b.d(*rura(curve([[324.30,10.1,.04],[324.42,10.6,.07],[324.38,11.1,.05],[324.40,11.5,.05]],3),.028,3),'ciemny')
reflektor(b,[323.45,8.56,0],[323.40,8.72,2.1],f(m['glowa'])); reflektor(b,[324.40,8.56,0],[324.95,8.66,2.3],f(m['W'])); zapis('rzezba',b,dict(ref=[323.40,8.80,2.3,12],ref2=[324.95,8.75,2.4,12],glowa=f(m['glowa']).tolist(),W=f(m['W']).tolist(),oczko=f(m['oczko']).tolist()))
# 2. płaskorzeźba w ramie
b=B(); sk=3.4; X0,X1,Y0,Y1=323.18,324.60,8.72,11.18; f,m=z_low(b,'plaska',sk,323.81,Y0+.05-1.03*sk,.07,.42)
b.pudlo([X0,Y0,0],[X1,Y1,.035],'#1e2a33',bez='LPDG')
r=.085; gl=.16
b.pudlo([X0,Y0,0],[X0+r,Y1,gl],'metal'); b.pudlo([X1-r,Y0,0],[X1,Y1,gl],'metal'); b.pudlo([X0+r,Y1-r,0],[X1-r,Y1,gl],'metal',bez='LP'); b.pudlo([X0+r,Y0,0],[X1-r,Y0+r,gl],'metal',bez='LP')
for x in(X0,X1):
    for y in(Y0+.02,Y1-.02): b.pudlo([x-.05,y-.12,.0],[x+.05,y+.12,gl+.03],'miedz')
# podziałka z boku i przewody na płycie
for i in range(5): b.pudlo([X0+r,9.1+i*.4,.035],[X0+r+(.13 if i%2 else .08),9.12+i*.4,.045],'proteza2',bez='LPDG')
for k,(x,y) in enumerate(((324.32,10.30),(324.40,10.05),(324.47,9.85))): b.d(*rura(curve([[x,Y1-r,.06],[x+.03,10.75,.08+.02*k],[x-.02-.05*k,y+.15,.07],[x-.18,y-.12,.10]],2),.022,3),('ciemny','miedz','ciemny')[k])
# lampa zabiegowa na ramieniu
L0=np.array([323.40,Y1-.03,gl]); L1=L0+[-.02,.10,.55]; Lc=np.array([323.36,10.78,1.15]); ax=unit(np.array([.55,-.52,-.75])); b.d(*walec(L0-[0,0,.05],L0+[0,0,.05],.06,.06,6),'miedz'); b.d(*rura([L0,L1,Lc-ax*.09],.028,4),'metal')
ax=unit(np.array([.55,-.52,-.75])); b.d(*walec(Lc-ax*.09,Lc,.13,.25,10),'proteza'); b.d(*walec(Lc,Lc+ax*.012,.205,.205,10),'lampa',1.3)
nk=f([-.06,1.0,.22]); pz=[(323.40,8.62),(323.34,8.30),(323.52,8.0),(323.42,7.62),(323.68,7.3),(323.6,6.9),(323.78,6.5)]
b.d(*rura(curve([nk,[nk[0]-.03,Y0-.04,.21],[323.42,8.6,.05],[323.40,8.52,.01]],2),.0052*sk,3),'nic',1.25)
pekniecie(b,pz); zapis('plaska',b,dict(sila=.7,ref=[*(Lc+[0,-.25,.55]),11],glowa=f(m['glowa']).tolist(),W=f(m['W']).tolist(),oczko=f(m['oczko']).tolist()))
# 3. mural
b=B(); sk=6.; xg,yg=323.9,.99; f=lambda q:np.asarray(q,float)[...,:3]*[sk,sk,1]+[xg,yg,0]; U0,U1,V0,V1=xg-.25*sk,xg+.46*sk,yg+.885*sk,yg+1.755*sk; fu=lambda x,y:((x-U0)/(U1-U0),(y-V0)/(V1-V0))
XR=[U0,323.17,324.60,326.30,min(U1,326.62)]; YR=[V0,6.55,8.44,9.35,11.24,V1]
for (x0,x1,ys) in ((XR[0],XR[1],((6.05,6.55),(8.44,9.35),(11.24,11.6))),(XR[1],XR[2],((6.2,11.6),)),(XR[2],XR[3],((8.44,9.35),(11.24,11.6))),(XR[3],XR[4],((6.2,11.6),))):
    for y0,y1 in ys: b.prosto(x0,max(y0,V0),x1,min(y1,V1),.012,fu)
# nad frontonem okna pierwszego piętra zostaje goły mur
z=np.load('g/mural.npz'); i=0; m=json.loads(str(z['punkty']))
def lej(p,wmin,spl): q=p-[0,0,p[:,2].min()]; return f(np.column_stack([q[:,:2],np.zeros(len(q))]))+np.column_stack([np.zeros((len(q),2)),wmin+q[:,2]*spl])
from scipy.spatial import cKDTree
while f'{i}_p' in z:
    q=json.loads(str(z[f'{i}_m'])); p,t=z[f'{i}_p'],z[f'{i}_t']
    if q['n']=='soczewka' or (q['n']=='szpara' and p[:,2].mean()>.2): b.d(lej(p,.02,2.2),t,q['kol'],q['lit'])
    if q['n']=='igla':
        p=p+np.array([-.0,.0,0]); 
    i+=1
g3=lambda u,y,w:np.array([xg+u*sk,yg+y*sk,w])
for u_,y_ in ((.113,1.394),(.104,1.379),(.100,1.363),(.106,1.347)): b.d(*rura([g3(u_-.014,y_-.003,.015),g3(u_,y_,.06),g3(u_+.014,y_+.004,.015)],.016,3),'nic',1.25)
# igła przy dłoni: wygięta, wystaje z muru między palcami
o=g3(-.055,1.075,.0); R=.36; al=np.radians(np.linspace(-150,20,11)); pk=np.array([o+[R*np.cos(a),R*np.sin(a),.10+.10*np.sin((a+2.6)*1.05)] for a in al]); b.d(*rura(pk,np.r_[np.linspace(.004,.034,4),np.full(7,.034)],5),'igla',.75)
e=pk[-1]; nit=curve([e,e+[.10,-.18,.05],e+[-.05,-.5,.06],[323.78,6.95,.03],[323.86,6.62,.012]],4); b.d(*rura(nit,.018,3),'nic',1.25)
nit2=curve([e,e+[.05,.20,.05],[324.55,8.30,.06],[324.60,8.42,.02]],3); b.d(*rura(nit2,.018,3),'nic',1.25)
pekniecie(b,[(324.55,8.52),(324.85,8.46),(325.2,8.55),(325.55,8.47),(325.95,8.56),(326.3,8.50)],szer=.04,co=.24)
reflektor(b,[323.9,11.45,0],[323.9,11.2,2.0],[323.95,9.6,0]); zapis('mural',b,dict(sila=.7,ref=[323.9,10.9,3.0,12],glowa=g3(m['glowa'][0],m['glowa'][1],0).tolist(),W=g3(m['W'][0],m['W'][1],0).tolist(),oczko=e.tolist()))
