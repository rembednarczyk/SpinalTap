# ark4.py <katalog z5>: ark4.png, DZIŚ | runda 3 | runda 4. Bez wzorów użytkownika (brief, runda 4).
import os,sys
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from miara4 import glowa
K=sys.argv[1]; K6=sys.argv[2]; F=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
W=1600; bl=[]; brak=[]
NZ={'dzis':'DZIŚ','r3':'RUNDA 3','r4':'RUNDA 4'}; PO={'seki':'dawna Seki','kaito':'Kaito','przech':'dziewczyna','ganger':'ganger','policjant':'policjant','mori':'Mori'}
def rzad(cells,h=None,g=4):
    w=(W-g*(len(cells)-1))//len(cells); r=[]
    for t,m in cells:
        if m is None: m=Image.new('RGB',(400,400),(90,0,0))
        k=w/m.width; r.append((t,m.resize((w,round(m.height*k)),Image.NEAREST if k>1.6 else Image.LANCZOS)))
    H=max(m.height for _,m in r); A=Image.new('RGB',(W,H+24),(20,20,24)); d=ImageDraw.Draw(A)
    for i,(t,m) in enumerate(r): x=i*(w+g); d.text((x+6,3),t,font=F(14),fill='white'); A.paste(m,(x,24))
    bl.append(A)
def tyt(t):
    A=Image.new('RGB',(W,40),(60,30,80)); ImageDraw.Draw(A).text((10,8),t,font=F(19),fill='white'); bl.append(A)
def zbl(j,sc,k,pol,wys=None,gdzie='twarz',q='high',nowa=False):
    p=f'{K6 if nowa else K}/{j}-{q}-{sc}-{k}.png'
    # Kaito i ganger na maszynach GitHuba patrzyli w ziemię; ich kadry i braki są z tej maszyny (ta sama wersja gry).
    if q=='high' and not nowa:
        for L in ({'dzis':['r4/wd'],'r3':['r4/w3','r4/r3'],'r4':['r4/w4']}[j]):
            if os.path.exists(f'{L}/{sc}-{k}.png') and (not os.path.exists(p) or 'kaito' in k or 'ganger' in k): p=f'{L}/{sc}-{k}.png'; break
    if q=='low' and j=='r4' and os.path.exists(f'r4/wl/{sc}-{k}.png'): p=f'r4/wl/{sc}-{k}.png'
    try: Kl,us,m=glowa(p)
    except Exception as e: brak.append(p); return None
    s=m['mpx']; wys=wys or pol
    if gdzie=='usta' and len(us): f=us[us[:,2]<=us[:,2].min()+.012]; cx,cy=f[:,0].mean(),f[:,1].mean()
    elif gdzie=='oprawki': ys,xs=np.where(Kl==5); cx,cy=m['W']/2,np.percentile(ys,30)+.01*s
    else:
        ys,xs=np.where((Kl==1)|(Kl==3)); cx,cy=m['W']/2,m['H']/2
    b=(int(cx-pol*s),int(cy-wys*s),int(cx+pol*s),int(cy+wys*s)); return Image.open(p).convert('RGB').crop(b)
def kadr(p,c):
    if p.endswith('dzis-high-cien-m15b.png') and not os.path.exists(p): p='r4/wd/cien-m15b.png'
    try: return Image.open(p).convert('RGB').crop(c)
    except Exception: brak.append(p); return None
V=('dzis','r3','r4'); P5=('seki','kaito','przech','ganger','policjant')
tyt('ADR-0142, RUNDA 4: cieniowanie postaci za ?shading=sheet. DZIŚ | RUNDA 3 | RUNDA 4, jakość high')
tyt('NOWA SEKI (weszła do gry 1.01, #2254): DZIŚ | RUNDA 4. Dzień 1,3 m, noc 1,5 m, dzień 3 m')
rzad([(f'{o}  {NZ[j]}',zbl(j,sc,k,.17,.17,nowa=True)) for sc,k,o in (('cien','g-seki-13','dzień 1,3 m'),('kat','g-seki-15','noc 1,5 m')) for j in ('dzis','r4')])
rzad([(f'{o}  {NZ[j]}',zbl(j,'cien',k,.17,.12,nowa=True)) for k,o in (('g-seki-20','dzień 2 m'),('g-seki-30','dzień 3 m')) for j in ('dzis','r4')])
tyt('1. USTA w dzień, 1,3 m i 3 m (powiększone bez wygładzania)')
for p in P5: rzad([(f'{PO[p]} 1,3 m  {NZ[j]}',zbl(j,'cien',f'g-{p}-13',.045,.035,'usta')) for j in V]+[(f'3 m  {NZ[j]}',zbl(j,'cien',f'g-{p}-30',.045,.035,'usta')) for j in ('r3','r4')])
tyt('2. MORI: skroń i linia włosów z 1,3 m, trzy strony')
for k,o in (('m-0','przód'),('m-l','lewa'),('m-p','prawa')): rzad([(f'{o}  {NZ[j]}',zbl(j,'cien',k,.15,.13)) for j in V])
tyt('MORI: oprawki z 1,3, 2 i 3 m')
for k,o in (('m-0','1,3 m'),('g-mori-20','2 m'),('g-mori-30','3 m')): rzad([(f'{o}  {NZ[j]}',zbl(j,'cien',k,.09,.045,'oprawki')) for j in V])
tyt('3. TWARZE NOCĄ PRZY NEONACH W DESZCZU, 1,5 m')
for p in P5+('mori',): rzad([(f'{PO[p]}  {NZ[j]}',zbl(j,'kat',f'g-{p}-15',.17,.15)) for j in V])
tyt('RUNDA 4, JAKOŚĆ LOW: twarze w dzień z 1,3 m i nocą z 1,5 m')
rzad([('nowa Seki' if p=='seki' else PO[p],zbl('r4','cien',f'g-{p}-13' if p!='mori' else 'm-0',.14,.14,q='low',nowa=p=='seki')) for p in P5+('mori',)])
rzad([('nowa Seki' if p=='seki' else PO[p],zbl('r4','kat',f'g-{p}-15',.14,.14,q='low',nowa=p=='seki')) for p in P5+('mori',)])
SC=[('klinika','KLINIKA',{'m15a':(0,60,1280,720),'m15b':(0,60,1280,720),'m3':(120,130,1080,560)}),('slonce','ULICA W SŁOŃCU',{'m15a':(0,250,1280,720),'m15b':(0,210,1280,720),'m3':(0,190,1280,680),'m10':(240,170,1040,560)}),
    ('cien','ULICA W CIENIU BUDYNKU',{'m15a':(0,0,1280,720),'m15b':(0,80,1280,720),'m3':(0,130,1280,680),'m10':(240,170,1040,560)}),('noc2','NOC, NEONY, DESZCZ',{'m15a':(0,60,1280,720),'m15b':(0,60,1280,720),'m3':(0,130,1280,680),'m10':(260,200,980,560)})]
M={'m15a':'1,5 m','m15b':'1,5 m','m3':'3 m','m10':'10 m (powiększone)'}
for q in ('high','low'):
    tyt(f'KONTROLNIE: siedem postaci, jakość {q} (runda 3 z dawną Seki)')
    for s,t,ks in SC:
        for k,c in ks.items():
            if q=='low' and k not in ('m15a','m3'): continue
            rzad([(f'{t}, {M[k]}  {NZ[j]}' if j=='dzis' else NZ[j],kadr({'dzis':f'{K6}/dzis-{q}-{s}-{k}.png','r3':f'r3ci/nowe-{q}-{s}-{k}.png','r4':f'{K6}/nowe-{q}-{s}-{k}.png'}[j],c)) for j in V])
tyt('KONTROLNIE: noc przodem do witryn kliniki (2 m) i tłum z parasolami, high')
for k in ('przod-m2a','przod-m2b','tlum-a','tlum-b'): rzad([(NZ[j],kadr({'dzis':f'{K6}/dzis-high-{k}.png','r3':f'r3ci/nowe-high-{k}.png','r4':f'{K6}/nowe-high-{k}.png'}[j],(0,60,1280,720))) for j in V])
H=sum(b.height for b in bl); A=Image.new('RGB',(W,H)); y=0
for b in bl: A.paste(b,(0,y)); y+=b.height
A.save('ark4.png'); print(A.size,'brak',brak,round(os.path.getsize('ark4.png')/1e6,1),'MB')
for i in range(0,H,2400): A.crop((0,i,W,min(H,i+2400))).save(f'ark4-p{i//2400}.jpg',quality=85)
