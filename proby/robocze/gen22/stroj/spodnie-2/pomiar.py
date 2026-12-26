"""Pomiary: A_po (na twarzy 2) i nowy strój. Funkcje dane/loops/skin z pomiar_po2.py."""
import os,sys
from krawiec import *
from vrmio import V
import importlib.util as iu
sp=iu.spec_from_file_location('p2',G+'stroj/pomiar_po2.py');src=open(G+'stroj/pomiar_po2.py').read().split('\n',1)[1];p2=type(sys)('p2');exec(compile("import sys\nS=''\n"+src,'p2','exec'),p2.__dict__)
F=base()['F']
for n,p in(('A_po',G+'stroj/A_po.vrm'),('stary',H+'../seki-ostatni-kurs.vrm'),('nowy',H+'../seki-ostatni-kurs_po.vrm')):
    v,o=p2.dane(p);J=v.J;print('=====',n,round(os.path.getsize(p)/1e6,2),'MB; trójkąty',sum(len(x[5]) for x in o),'; materiały',len(J['materials']),[m['name'][-16:] for m in J['materials']])
    D={k:x for x in o for k in('Tops','Bottoms','Accessory','Shoes') if k in x[0]};pt={k:x[2][np.unique(x[5])] for k,x in D.items()};P=pt['Tops']
    b=P[(np.abs(P[:,0])<.03)&(P[:,2]>.03)];print('kołnierz z tyłu max',b[:,1].max().round(4),'| dół góry',P[:,1].min().round(3),'| buty min y',pt['Shoes'][:,1].min().round(4))
    d=np.maximum(at(F,P),0);k=(np.abs(P[:,0])<.13)&(P[:,1]>.95)&(P[:,1]<1.27);s=(np.abs(P[:,0])>.18)&(P[:,1]>1.15)
    print('luz mm tułów med/p95',(np.percentile(d[k],[50,95])*1000).round(1),'rękaw',(np.percentile(d[s],[50,95])*1000).round(1))
    Q=np.concatenate([pt['Tops'],pt['Bottoms']])
    for nm,y0,y1 in(('barki',1.20,1.27),('klatka',1.10,1.16),('talia',1.0,1.07),('dół kurtki',.935,.965),('biodra',.80,.90)): q=Q[(Q[:,1]>y0)&(Q[:,1]<y1)&(np.abs(Q[:,0])<(.135 if y0==1.20 else .20))];print('  ',nm,'szer',round(np.ptp(q[:,0])*100,1),'gł',round(np.ptp(q[:,2])*100,1))
    print('rękaw prawy: koniec od nadgarstka cm',round((.542-P[P[:,0]>.3][:,0].max())*100,1),'| lewy',round((.541+P[P[:,0]<-.3][:,0].min())*100,1))
    print('pętle brzegu butów',len([1 for l in p2.loops(D['Shoes'][2],D['Shoes'][5]) if l[0]>2]))
    for nm in('STOI','KUC','KUC2'):
        for k in('Tops','Bottoms'):
            x=D[k];Q_=p2.skin(v,x,getattr(p2,nm));t=x[5];E=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);l0=np.linalg.norm(x[2][E[:,0]]-x[2][E[:,1]],axis=1);l1=np.linalg.norm(Q_[E[:,0]]-Q_[E[:,1]],axis=1);q=l0>.004;z=l1[q]/l0[q];print('  ',nm,k,'p99',np.percentile(z,99).round(2),'max',z.max().round(2),'>1,5:',round((z>1.5).mean()*100,2),'%')
def lab(c):
    c=np.asarray(c,float)/255;c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92);X=c@np.array([[.4124,.2126,.0193],[.3576,.7152,.1192],[.1805,.0722,.9505]])/[.9505,1,1.089];f=np.where(X>.008856,np.cbrt(X),7.787*X+16/116);return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
h=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)])
import wok
for nm,c in(('nowy',wok.GRAN),('boki',wok.CIEM),('A_po','#26244c')): print(nm,c,{k:np.linalg.norm(lab(h(c))-lab(h(q))).round(1) for k,q in(('Tessen','#2f4a6b'),('mundur','#22324a'),('włosy','#141d30'))})
for nm in('A_po','stary','ok'):
    for d_,t in((1,'dzień 3'),(2,'dzień 10'),(3,'dzień 25'),(4,'noc 3'),(5,'noc 10'),(6,'noc 25')):
        f=(H if nm!='A_po' else H+'../')+f'gra/wyniki/{nm}/odleglosci-{d_}.png'
        if not os.path.exists(f): continue
        L=lab(np.asarray(Image.open(f).convert('RGB')));m=lambda y0,y1,x0,x1:np.median(L[y0:y1,x0:x1].reshape(-1,3),0);tor=m(190,250,225,265);leg=m(300,400,225,275);print(nm,t,'tors-tło',np.linalg.norm(tor-m(190,250,20,120)).round(1),'nogi-tło',np.linalg.norm(leg-m(300,400,20,120)).round(1),'tors-nogi',np.linalg.norm(tor-leg).round(1))
