# ark5.py <katalog w>: ark5.png, DZIŚ | runda 4 | runda 5. Bez wzorów użytkownika (brief, runda 5).
import os,sys
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from miara4 import glowa
K=sys.argv[1]; F=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
W=1600; bl=[]; brak=[]; V=('dzis','r4','r5'); NZ={'dzis':'DZIŚ','r4':'RUNDA 4','r5':'RUNDA 5'}
PO={'seki':'Seki','kaito':'Kaito','przech':'dziewczyna','ganger':'ganger','policjant':'policjant','mori':'Mori'}
def rzad(cells,g=4):
    w=(W-g*(len(cells)-1))//len(cells); r=[]; fs=14 if w>180 else 11
    for t,m in cells:
        if m is None: m=Image.new('RGB',(400,400),(90,0,0))
        k=w/m.width; r.append((t,m.resize((w,round(m.height*k)),Image.NEAREST if k>1.6 else Image.LANCZOS)))
    H=max(m.height for _,m in r); A=Image.new('RGB',(W,H+24),(20,20,24)); d=ImageDraw.Draw(A)
    for i,(t,m) in enumerate(r): x=i*(w+g); d.text((x+5,4),t,font=F(fs),fill='white'); A.paste(m,(x,24))
    bl.append(A)
def tyt(t,h=40):
    A=Image.new('RGB',(W,h),(60,30,80)); ImageDraw.Draw(A).text((10,8),t,font=F(17),fill='white'); bl.append(A)
def zbl(j,sc,k,pol,wys=None,gdzie='glowa',q='high',dol=0):
    p=f'{K}/{j}-{q}-{sc}-{k}.png'
    # Kaito i ganger na maszynach GitHuba patrzą w ziemię; ich twarze z podniesioną głową są z tej maszyny (DZIŚ i runda 4 z arkusza rundy 4).
    L={'dzis':'r4/wd','r4':'r4/w4','r5':'r5/w5'}[j]; x=f'{L}/{sc}-g-{k.replace("-p","-")}.png'
    if q=='high' and k in ('kaito-p13','ganger-p13','kaito-p15','ganger-p15') and os.path.exists(x): p=x
    try: Kl,us,m=glowa(p)
    except Exception as e: brak.append(os.path.basename(p)); return None
    s=m['mpx']; wys=wys or pol; cx,cy=m['W']/2,m['H']/2+dol*s
    if gdzie=='usta' and len(us): f=us[us[:,2]<=us[:,2].min()+.012]; cx,cy=f[:,0].mean(),f[:,1].mean()
    elif gdzie=='usta': cy+=.062*s
    return Image.open(p).convert('RGB').crop((int(cx-pol*s),int(cy-wys*s),int(cx+pol*s),int(cy+wys*s)))
def kadr(j,q,sc,k,c):
    p=f'{K}/{j}-{q}-{sc}-{k}.png'
    try: return Image.open(p).convert('RGB').crop(c)
    except Exception: brak.append(os.path.basename(p)); return None
def trzy(lista,sc,*a,v=V,**kw): rzad([(f'{o}  {NZ[j]}',zbl(j,s or sc,k,*a,**kw)) for s,k,o in lista for j in v])
tyt('ADR-0142, RUNDA 5: cieniowanie postaci za ?shading=sheet. DZIŚ | RUNDA 4 | RUNDA 5, high, chyba że podpisano low')
tyt('Runda 4 ma Seki sprzed węższych bioder (#2262) i bruk sprzed #2256; DZIŚ i RUNDA 5 to ta sama wersja gry.')
tyt('Kaito i ganger z przodu: DZIŚ i RUNDA 4 wzięte z arkusza rundy 4')
tyt('1. UME: włosy z przodu, boku, tyłu i góry, 1,5 m')
trzy([(0,'ume-p15','przód'),(0,'ume-b15','bok')],'rzadA',.2); trzy([(0,'ume-t15','tył'),(0,'ume-g15','góra')],'rzadA',.2)
tyt('UME z 3 i 10 m (runda 5) oraz jakość low 1,5 m')
rzad([('tył 10 m DZIŚ',zbl('dzis','rzadA','ume-t100',.2))]+[(o,zbl('r5','rzadA',k,.2)) for k,o in (('ume-t30','tył 3 m'),('ume-g30','góra 3 m'),('ume-t100','tył 10 m'),('ume-b100','bok 10 m'))]+[('low tył  DZIŚ',zbl('dzis','rzadA','ume-t15',.2,q='low'))]+[(f'low {o}  R5',zbl('r5','rzadA',k,.2,q='low')) for k,o in (('ume-p15','przód'),('ume-b15','bok'),('ume-t15','tył'),('ume-g15','góra'))])
tyt('INNI z tyłu, 3 m, runda 5'); rzad([(o,zbl('r5','rzadA',k,.3,.18)) for k,o in (('mori-t30','Mori'),('genzo-t30','Genzo'),('hana-t30','Hana'))])
tyt('2. SEKI: słońce, cień budynku, klinika, noc przy neonach, 1,5 m')
trzy([('slonce','seki-p15','słońce'),('cien','seki-p15','cień')],0,.27,.36,dol=.05); trzy([('klinika','seki-p15','klinika'),('kat','seki-p15','noc')],0,.27,.36,dol=.05)
trzy([(0,'seki-t15','cień, tył')],'cien',.4,.3)
tyt('SEKI, jakość low'); rzad([(f'{o}  {NZ[j]}',zbl(j,s,'seki-p15',.27,.36,q='low',dol=.05)) for s,o,v in (('cien','cień',('dzis','r5')),('kat','noc',('dzis','r5')),('klinika','klinika',('r5',))) for j in v])
tyt('3. KAITO: zza lewego i prawego ucha oraz z boku, głowa pochylona, 1,3 m')
trzy([(0,'kaito-u13','zza ucha'),(0,'kaito-v13','zza drugiego')],'cien',.18); trzy([(0,'kaito-c13','bok 1,3 m'),(0,'kaito-v30','3 m')],'cien',.18)
rzad([('high 2 m  RUNDA 5',zbl('r5','rzadA','kaito-v20',.3,.18)),('low 1,3 m  RUNDA 5',zbl('r5','cien','kaito-v13',.3,.18,q='low')),('bok 1,3 m  RUNDA 5',zbl('r5','cien','kaito-c13',.3,.18))])
tyt('UME: szelki i plakietka w klinice i w cieniu ulicy, 1,5 m (powiększone bez wygładzania)'); rzad([(f'klinika  {NZ[j]}',kadr(j,'high','klinika','m15b',(10,540,270,720))) for j in V]+[(f'cień  {NZ[j]}',kadr(j,'high','rzadA','ume-p15',(510,540,770,720))) for j in V])
tyt('KONTROLNIE: usta w cieniu dnia, 1,3 m (powiększone bez wygładzania)')
P5=('seki','kaito','przech','ganger','policjant')
for g in (P5[:2],P5[2:4],P5[4:]): trzy([(0,f'{p}-p13',PO[p]) for p in g],'cien',.045,.035,gdzie='usta') if len(g)>1 else rzad([(f'{PO[g[0]]}  {NZ[j]}',zbl(j,'cien',f'{g[0]}-p13',.09,.035,gdzie='usta')) for j in V])
tyt('KONTROLNIE: Mori, skroń i linia włosów, 1,3 m'); trzy([(0,'m-l','lewa'),(0,'m-p','prawa')],'cien',.15,.13); trzy([(0,'m-0','przód')],'cien',.16,.09)
tyt('KONTROLNIE: twarze nocą przy neonach w deszczu, 1,5 m')
P6=P5+('mori',)
for i in (0,3): trzy([(0,f'{p}-p15',PO[p]) for p in P6[i:i+3]],'kat',.15,.17)
tyt('POSTACIE: klinika 1,5 m, słońce i cień 3 m')
for s,k,c in (('klinika','m15a',(0,60,1280,720)),('klinika','m15b',(0,60,1280,720)),('slonce','m3',(0,190,1280,680)),('cien','m3',(0,130,1280,680))): rzad([(NZ[j],kadr(j,'high',s,k,c)) for j in V])
for q,v in (('high',V),('low',('dzis','r5'))):
    for s,o in (('rzadA','OBSADA: Mori, Kaito, Seki, Ume, Hana, Genzo, Kurosawa'),('rzadB','OBSADA I TŁUM: Sachiko, Mei, Seki, cztery postacie tłumu')):
        tyt(f'{o}, jakość {q}'); 
        for j in v: rzad([(NZ[j],kadr(j,q,s,'rzad',(0,190,1280,700)))]) if q=='high' else None
        if q=='low': rzad([(NZ[j],kadr(j,q,s,'rzad',(0,190,1280,700))) for j in v])
H=sum(b.height for b in bl); A=Image.new('RGB',(W,H)); y=0
for b in bl: A.paste(b,(0,y)); y+=b.height
A.save('ark5.png',optimize=True); print(A.size,'brak',brak,round(os.path.getsize('ark5.png')/1e6,1),'MB')
for i in range(0,H,2400): A.crop((0,i,W,min(H,i+2400))).save(f'ark5-p{i//2400}.jpg',quality=85)
