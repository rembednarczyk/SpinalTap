"""Arkusze końcowe, widoczność z odległości, przenikanie, skróty siatek. Uruchomienie: blender -b --factory-startup -P koncowy.py -- m|k"""
import sys,time,hashlib,json; sys.path.insert(0,__file__.rsplit('/',1)[0]); from przenik import *
def H(ms):
    h=hashlib.sha256()
    for o in ms:
        a=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',a); h.update(a.tobytes()); a=np.empty(len(o.data.loops),np.int32); o.data.loops.foreach_get('vertex_index',a); h.update(a.tobytes())
        h.update(repr([[(g.group,round(g.weight,6)) for g in v.groups] for v in o.data.vertices]).encode())
    return h.hexdigest()[:16]
t0=time.time(); who=sys.argv[-1]; x=(1,0,0)
def S(at,az,d,w,h,f,el=4,**k): look(s,at,az,d,w,h,el,math.radians(f)); return shot(s,**k)
def lab(a):
    c=a/255.; c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)@np.array([[.4124,.2126,.0193],[.3576,.7152,.1192],[.1805,.0722,.9505]])/np.array([.9505,1,1.089]); f=np.where(c>.008856,np.cbrt(c),7.787*c+16/116)
    return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def dist(az,at):
    """Wycinki obrazu 1920x1080 z gry: kamera 1,6 m nad ziemią, pole 80 stopni w poziomie."""
    out=[]
    for d,w,h,l in ((3,400,720,1.),(10,120,216,.6),(25,48,86,.5)):
        v=2*math.atan(math.tan(VFOV/2)*h/1080); out.append(S((at[0],at[1],.88),az,d,w,h,math.degrees(v),math.degrees(math.asin((1.6-.88)/d)),gra=True))
    return out
def cmp(a,b):
    r=[]
    for p,q in zip(a,b):
        e=np.linalg.norm(lab(p)-lab(q),axis=-1); m=e>10; yy,xx=np.where(m); r.append(dict(piksele=int(m.sum()),dE=round(float(e[m].mean()),1) if m.any() else 0,ramka=[int(np.ptp(xx)+1),int(np.ptp(yy)+1)] if m.any() else 0))
    return r
def up(ims,H=720):
    from PIL import Image; o=[]
    for a in ims: k=H//a.shape[0]; b=np.repeat(np.repeat(a,k,0),k,1); c=np.zeros((H,b.shape[1],3),np.uint8)+12; c[:b.shape[0]]=b; o.append(c)
    return o
if who=='m':
    s,arm,mods,rep,ob=mezczyzna(); tb=time.time()-t0; print(rep,'HASH',H(mods),'budowa',round(tb,1))
    b,o=check(arm,mods,ob,{'stoi':stoi(),**{'lokiec%d'%a:stoi(l=62,ell=a) for a in (90,110,115,120,125)},'reka78':stoi(l=78),'reka65':stoi(l=65)})
    for k,v in o.items(): print(k,sorted(v,key=lambda q:-q[3])[:5])
    pose(arm,stoi()); A=(0,0,.88); t1=time.time(); r1=[S(A,z,5,420,820,21.5,3) for z in (0,40,180)]; print('widok',(time.time()-t1)/3)
    dA=dist(25,(0,0)); r1.append(S((.17,0,1.2),95,2.2,560,820,17)); h=arm.matrix_world@arm.pose.bones[J+'L_Hand'].head
    r2=[S((.15,0,1.36),25,2.2,470,560,8),S((.05,0,1.57),70,2.2,470,560,6.5),S(h+Vector((0,0,-.07)),70,2.2,400,560,6.5)]
    pose(arm,stoi(l=62,ell=90)); r2+=[S((.17,-.10,1.22),50,2.2,520,560,14,8),]; 
    r3=[S((.17,-.06,1.22),120,2.2,470,560,14,8)]; pose(arm,stoi(l=78)); r3.append(S((.10,0,1.2),0,2.2,470,560,15)); pose(arm,stoi()); r3+=[S((0,0,1.57),0,2.2,400,560,8),S((.05,0,1.55),110,2.2,520,560,7)]
    sheet([r1,r2,r3],D+'../arkusz-ramie-glowa-v2.png',['Przód','Trzy czwarte','Tył','Bok, lewa ręka','Kołnierz barku i naramiennik','Panel, moduł ucha, złącze szyi','Dłoń','Łokieć 90 stopni','Siłownik wypycha dźwignię','Ręka przy ciele, 78 stopni','Rozmowa, z przodu','Gniazdo na wygolonym polu'])
    s,arm,mods,rep0,ob=mezczyzna(False); pose(arm,stoi()); dB=dist(25,(0,0)); print('WIDOCZNOSC ramie+glowa',cmp(dA,dB))
    np.savez(TMP+'dm.npz',**{'a%d'%i:v for i,v in enumerate(dA)},**{'b%d'%i:v for i,v in enumerate(dB)})
else:
    R={}; B=stoi(extra={J+'C_Spine':[(x,18)],J+'C_Chest':[(x,18)],J+'C_UpperChest':[(x,14)],J+'C_Neck':[(x,10)]})
    for v in (True,'tekstura',False):
        s,arm,mods,rep,ob=kobieta(v); rep.pop('wagi',0); print(v,rep,'HASH',H(mods)); pose(arm,stoi()); R[v]=dist(155,(0,0)); R[v,'bok']=dist(100,(0,0))
        if v is True:
            A=(0,0,.80); r1=[S(A,z,5,420,820,19.5,3) for z in (0,140,180)]+[S((0,.05,1.12),100,2.2,560,820,16)]
            r2=[S((0,.05,1.22),180,2.2,470,560,7),S((0,.05,1.24),145,2.2,470,560,6),S((-.03,.08,1.0),165,2.2,400,560,6)]; pose(arm,B); r2.append(S((0,-.12,1.10),115,2.2,520,560,14,10))
            Z=(0,0,1); K=stoi(extra={J+'C_Spine':[(Z,12)],J+'C_Chest':[(Z,12)],J+'C_UpperChest':[(Z,12)],J+'C_Neck':[(Z,30)]}); pose(arm,stoi()); r3=[S((0,.05,1.38),180,2.2,470,560,4.5),S((0,.05,1.00),180,2.2,470,560,5)]; pose(arm,K); r3+=[S((0,.02,1.17),160,2.2,400,560,14),S((0,.02,1.17),205,2.2,520,560,14)]
            sheet([r1,r2,r3],D+'../arkusz-kregoslup-v2.png',['Przód','Trzy czwarte z tyłu','Tył','Bok','Segmenty i gniazda','Wtyki kabli','Złącze na pasie','Pochylenie 60 stopni','Wtyk karku i odcinek szyjny','Płyta krzyżowa pod pasem','Skręt 66 stopni','Skręt, druga strona'])
    for k in ('tekstura',True):
        print('WIDOCZNOSC',k,'tyl',cmp(R[k],R[False]),'bok',cmp(R[k,'bok'],R[False,'bok']))
    print('geometria kontra tekstura tyl',cmp(R[True],R['tekstura']),'bok',cmp(R[True,'bok'],R['tekstura','bok']))
    z=np.load(TMP+'dm.npz'); m=[z['a%d'%i] for i in range(3)]; mb=[z['b%d'%i] for i in range(3)]
    T=lambda n:[n+', 3 m','10 m (x3)','25 m (x8)']
    sheet([up(m)+up(mb),up(R[True])+up(R[False]),up(R[True,'bok'])+up(R['tekstura'])],D+'../arkusz-odleglosci-v2.png',T('Proteza')+T('Bez modyfikacji')+T('Kręgosłup, tył')+T('Bez modyfikacji')+T('Kręgosłup, bok')+T('Wariant: segmenty w teksturze'))
print('razem',time.time()-t0)
