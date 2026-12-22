"""Arkusze ../ark-*.png. bash py.sh ark.py przed-po twarz ruch"""
import sys
_a=sys.argv[:];sys.argv=['x','nic'];from pokaz import *
exec(open(H+'arkusze.py').read().split("\nPN=")[0])
from PIL import ImageOps
D={'P':'../../spodnie-2/po/gra/wyniki/ok_lata','PD':'../../spodnie-2/po/gra/wyniki/ok_doc_latad','N':'gra/wyniki/ok','ND':'gra/wyniki/ok_doc','P2':'../kod/gra/wyniki/przed','PD2':'../kod/gra/wyniki/przed_doc','H':'gra/wyniki/ok-h','HB':'gra/wyniki/ok-b','HD':'gra/wyniki/ok_doc-h','S':'gra/wyniki/stare','SD':'gra/wyniki/stare_doc'}
I=lambda n,a: Image.open(H+D[n]+f'/{a}.png').convert('RGB')
def W(n,a,i,cw,ch,s=None,box=None):
    im=I(n,a);k=im.width//cw;q=im.crop((i%k*cw,i//k*ch,(i%k+1)*cw,(i//k+1)*ch));q=q.crop(box) if box else q
    return ImageOps.pad(q,s,Image.LANCZOS,color=BG) if s else q
AR='Rysunek z modelu 3D w cieniowaniu arkuszowym (kierunek stylu), zawsze dzienne światło.'
GR='Render silnika gry (kod origin/main 948343fe z łatkami obrys_po i ramiona_po, armsOut 12) na pustym placu, bez karty graficznej.'
def sklej(O,n):
    q=[Image.open(H+f'_t/_{x}.png').convert('RGB') for x in(range(n) if isinstance(n,int) else n)];q=[i.crop((0,62 if k else 0,i.width,i.height)) for k,i in enumerate(q)];w=max(i.width for i in q);o=Image.new('RGB',(w,sum(i.height for i in q)),BG);y=0
    for i in q: o.paste(i,(0,y));y+=i.height
    o.save(O,optimize=True);print(O,o.size)
for w in _a[1:]:
    O=H+f'../ark-{w}_po.png'
    if w=='przed-po':
        S4=(0,35,-90,180);R=[[cala(p,a,size=900,w=470,key=RK(a)) for a in S4] for p in(laduj('wzor/przed'),laduj('ok'))]
        V4=('przód','trzy czwarte','bok','tył');par=lambda a,b:[x for q in zip(a,b) for x in q];hd=[(f'{v}: {x}','') for v in('Przód','Trzy czwarte','Bok','Tył') for x in('przed','po')]
        table([par(*R)],hd,['Rysunek'],H+'_t/_0.png','Seki: kurtka węższa w talii, włosy węższe przy uszach',AR+' Szerokość kurtki w talii 26,2 → 24,2 cm, głębokość 20,2 → 19,4 cm, włosy po 5 mm z każdej strony.',side=170)
        s=(470,880);r=lambda n,k:[W(n,k,i,400,600,s,(56,38,356,600)) for i in range(4)]
        table([par(r(a,k),r(b,k)) for a,b in(('P','N'),('PD','ND')) for k in('obrotw','obrotwn')],hd,['Silnik,\ndzisiejsze,\ndzień','Silnik,\ndzisiejsze,\nnoc','Silnik,\ndocelowe,\ndzień','Silnik,\ndocelowe,\nnoc'],H+'_t/_1.png','',GR+' W trybie docelowym podgląd nie rysuje obręczy wszczepu.',side=170)
        zb=lambda n:[W(n,'obrotw',i,400,600,(470,470),(110,150,310,350)) for i in range(4)]
        table([par(zb('P'),zb('N')),par(zb('PD'),zb('ND'))],hd,['Zbliżenie\nkurtki,\ndzisiejsze','Zbliżenie\nkurtki,\ndocelowe'],H+'_t/_3.png','','Wycinki powyższych kadrów dziennych, powiększone.',side=170)
        t=lambda n,i:ImageOps.fit(I(n,f'odleglosci-{i}'),(630,460))
        table([[t(n,i) for i in q for n in('P','N')] for q in((1,2,3),(4,5,6))],[(f'{d}: {x}','') for d in('3 m','10 m','25 m') for x in('przed','po')],['Odległość,\ndzień','Odległość,\nnoc'],H+'_t/_2.png','','Obraz gry 1280 × 720, środek powiększony bez wygładzania.',side=170);sklej(O,(0,1,3,2))
    if w=='twarz':
        A=(0,35,-90,90,180);K=dict(size=620,ss=2,target=(0,1.42,.01),dist=1.7,h=.46,sbox=.7,bias0=.004);R=[[render(p,a,key=RK(a),**K) for a in A] for p in(laduj('wzor/przed'),laduj('ok'))]
        table(R,[('Przód',''),('Trzy czwarte',''),('Lewy bok',''),('Prawy bok',''),('Tył','')],['Przed,\nrysunek','Po,\nrysunek'],H+'_t/_0.png','Seki: głowa i ramiona',AR+' Rysy, grzywka, spinka i kark bez zmian.',side=170)
        s=(620,620);r=lambda n,k:[W(n,k,i,480,480,s) for i in(0,1,2,3,4)]
        table([r('P2','twd'),r('N','twd'),r('P2','twn'),r('N','twn'),r('PD2','twd'),r('ND','twd'),r('PD2','twn'),r('ND','twn')],[('Przód',''),('Trzy czwarte','prawa strona'),('Trzy czwarte','lewa strona'),('Lewy bok',''),('Tył','')],['Przed,\ndzień','Po,\ndzień','Przed,\nnoc','Po,\nnoc','Przed,\ndocelowe,\ndzień','Po,\ndocelowe,\ndzień','Przed,\ndocelowe,\nnoc','Po,\ndocelowe,\nnoc'],H+'_t/_1.png','',GR,side=170);sklej(O,2)
    if w=='ruch':
        s=(300,450);f1=lambda n:[W(n,'ruch',0,400,600,s),W(n,'obrotw',1,400,600,s),W(n,'ruch',1,400,600,s),W(n,'ruch',2,400,600,s)];g1=lambda n:[W(n,'kucx',i,420,560,s) for i in(0,1,3)]+[W(n,'siadx',i,420,560,s) for i in(0,1,3)]+[W(n,'cel',i,400,600,s) for i in(0,1,2)]
        L=['Przed,\ndzisiejsze','Po,\ndzisiejsze','Przed,\ndocelowe','Po,\ndocelowe'];p_=lambda n:{'P':'P2','PD':'PD2'}.get(n,n)
        def cel(n): return [W(p_(n) if n=='PD' else n,'cel',i,400,600,s) for i in(0,1,2)]
        table([f1(n)+[W(n,'kucx',i,420,560,s) for i in(0,1,3)]+[W(n,'siadx',i,420,560,s) for i in(0,1,3)]+(cel(n) if n in'PN' else [Image.new('RGB',s,BG)]*3) for n in('P','N','PD','ND')],[('Stanie',''),('Rozmowa',''),('Chód','bok'),('Chód','tył'),('Kucanie','przód'),('Kucanie','bok'),('Kucanie','tył'),('Siad','skos'),('Siad','bok'),('Siad','tył'),('Celowanie','pistolet'),('Celowanie','pistolet, tył'),('Celowanie','karabin')],L,H+'_t/_0.png','Seki w ruchu i z wyposażeniem',GR+' Klatki wybrane z animacji, nie cały ruch. Podgląd docelowego cieniowania nie zna broni, dlatego nie ma tam celowania.',side=170)
        q=(330,440);b=lambda n:[W(p_(n),'biegx',i,420,560,q) for i in range(12)]
        table([b(n) for n in('P','N','PD','ND')],[('Bieg, prawy bok',f'faza {i+1}') for i in range(6)]+[('Bieg, lewy bok',f'faza {i+1}') for i in range(6)],L,H+'_t/_1.png','',GR,side=170)
        e=lambda n:[W(n,'ekw',i,400,600,(330,495)) for i in(0,1,2,3,5,6,7,8)]
        table([e('P')+[W('P','hebi',i,400,600,(330,495)) for i in(0,2,4,6)],e('N')+[W('N','hebi',i,400,600,(330,495)) for i in(0,2,4,6)]],[('Kurtka Hebi','przód'),('Kurtka Hebi','skos'),('Kurtka Hebi','tył'),('Kamizelka','przód'),('Kamizelka','tył'),('Hełm, komplet','przód'),('Hełm, komplet','skos'),('Hełm, komplet','tył'),('Kurtka Hebi','bliżej'),('Kurtka Hebi','bok'),('Kurtka Hebi','bieg'),('Kurtka Hebi','celowanie')],L[:2],H+'_t/_2.png','',GR+' Kurtka Hebi leży na wierzchu kurtki kurierskiej, dlatego z przodu widać nową talię.',side=170)
        z=lambda n:[W(n,'ekz',i,480,480) for i in range(8)]
        table([z('P2'),z('N'),z('H')],[('Kamizelka',x) for x in('przód','bok','tył','skos')]+[('Hełm',x) for x in('przód','lewy bok','tył','prawy bok')],['Przed,\ndzisiejsze','Po, bez\nłatki hełmu','Po, z łatką\nhelm_po'],H+'_t/_3.png','',GR,side=170);sklej(O,(0,1,2,3))
    if w=='poprawki':
        s=(420,420);b=lambda n,a:[W(n,a,i,560,560,s) for i in range(6)]
        table([b('S','bokz'),b('N','bokz'),b('SD','bokz'),b('ND','bokz')],[(f'{k}°','dzisiejsze: ręce uniesione') for k in(70,110,140,-70,-110,-140)],['Poprzednia,\ndzisiejsze','Po,\ndzisiejsze','Poprzednia,\ndocelowe','Po,\ndocelowe'],H+'_t/_0.png','Seki: poprawki po ocenie','Poprzednia = talia-3/seki.vrm. Pas zabrudzenia kończy się na szwie panelu, jeden szew boczny od pachy do ściągacza, talia z boku płytsza o 8 mm. '+GR,side=170)
        table([b('S','bieg2'),b('N','bieg2'),b('SD','bieg2'),b('ND','bieg2')],[('Bieg',x) for x in('80°','120°','-120°','-80°','180°','45°')],['Poprzednia,\ndzisiejsze','Po,\ndzisiejsze','Poprzednia,\ndocelowe','Po,\ndocelowe'],H+'_t/_1.png','',GR,side=170)
        h=lambda n:[W(n,'hel8',i,460,460,(330,330)) for i in range(8)]
        table([h('HB'),h('H')],[('Hełm',f'{a}°') for a in(0,45,90,135,180,-135,-90,-45)],['Bez łatki','Z łatką\nhelm_po'],H+'_t/_2.png','','Ten sam nowy model. Łatka silnika: włosy cięte na brzegu hełmu, obwódka hełmu i kamizelki 6 mm zamiast ok. 20 mm. Podgląd docelowego cieniowania nie zakłada hełmu, więc go tu nie ma.',side=170);sklej(O,(0,1,2))
