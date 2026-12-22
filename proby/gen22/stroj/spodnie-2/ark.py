"""Arkusze ark-*.png do S2. bash py.sh ark.py przed-po|gra|ruch|kolana|ekwipunek|odleglosci|latka"""
import sys
_a=sys.argv[:];sys.argv=['x','nic']
import re
exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/spodnie-2/arkusze.py').read().split("\nPN=")[0])
from PIL import ImageOps
w=_a[1];O=H+f'ark-{w}.png';W=lambda n,a,i,cw,ch,r=0,s=None: (lambda q: ImageOps.pad(q,s,color=BG) if s else q)(Image.open(H+f'gra/wyniki/{n}/{a}.png').convert('RGB').crop((i*cw,r*ch,(i+1)*cw,(r+1)*ch)))
AR='Rysunek z modelu 3D w cieniowaniu arkuszowym (kierunek stylu). Obraz z silnika gry jest na ark-gra.png i ark-ruch.png.'
GR='Render silnika gry (kod origin/main 948343fe) na pustym placu, bez karty graficznej.'
if w=='przed-po':
    A,B_=laduj('wzor/przed'),laduj('ok');S4=(0,35,-90,180);R=[[cala(p,a,size=1000,w=520,key=RK(a)) for a in S4] for p in(A,B_)]
    table(R,[('Przód',''),('Trzy czwarte',''),('Bok',''),('Tył','')],['Przed','Po'],O,'Seki: figura i spodnie, przed i po',AR+'\nPo: głowa 95 %, pełniejsze biodra i pośladki, krok spodni o 7,4 cm wyżej, stan o 3,4 cm wyżej, osobne ochraniacze z paskami. Kurtka, buty i rysy twarzy bez zmian.\nObręcze na prawym przedramieniu to wszczep, który rysuje gra; tu dorysowane w tym samym miejscu.')
if w=='gra':
    K=[(k,i) for k in('obrotw','obrotwn') for i in range(4)];rz=[('przed','Przed,\ndzisiejsze'),('ok','Po, sam\nmodel,\ndzisiejsze'),('ok_lata','Po, z łatką,\ndzisiejsze'),('ok_doc_latad','Po, z łatką,\ndocelowe')]
    table([[W(n,k,i,400,600) for k,i in K] for n,_ in rz],[(x,y) for x in('Dzień','Noc') for y in('przód','trzy czwarte','lewy bok','tył')],[x for _,x in rz],O,'Seki w silniku gry: dzień i noc, dwa cieniowania',GR+'\nŁatka to obrys.diff (obrys świetlny bez plam). Ostatni rząd: podgląd docelowego cieniowania z osobnymi teksturami (seki-docelowe.vrm); ten podgląd nie rysuje obręczy wszczepu.')
if w=='ruch':
    s=(300,450);rz=[('przed','Przed'),('ok','Po, sam\nmodel'),('ok_lata','Po,\nz łatką'),('ok_doc_latad','Po, z łatką,\ndocelowe\ncieniow.')]
    def rzad(n): return [W(n,'ruch',1,400,600,0,s),W(n,'ruch',2,400,600,0,s)]+[W(n,'biegy',2*i+(i%2),300,420,0,s) for i in range(6)]+[W(n,'ruch',4,400,600,0,s),W(n,'ruch',5,400,600,0,s),W(n,'kucx',3,420,560,0,s),W(n,'siadx',2,420,560,0,s),W(n,'siadx',3,420,560,0,s)]+([W(n,'cel',0,400,600,0,s)] if n!='ok_doc_latad' else [Image.new('RGB',s,BG)])
    table([rzad(n) for n,_ in rz],[('Chód','bok'),('Chód','tył')]+[('Bieg',f'faza {i+1}') for i in range(6)]+[('Bieg','tył'),('Kucanie','bok'),('Kucanie','tył'),('Siad','bok'),('Siad','tył'),('Celowanie','')],[x for _,x in rz],O,'Seki w ruchu: przed, sam model i model z łatką obrysu',GR+' Klatki wybrane z animacji, nie cały ruch. Siad jest na skrzyni testowej.\nW docelowym cieniowaniu celowania nie renderowano.')
if w=='kolana':
    P=laduj('ok');r=lambda a: render(P,a,size=620,ss=2,target=(0,.52,0),dist=2.,h=.42,sbox=1.1,bias0=.005,inkw=.8,key=RK(a)).convert('RGB');s=(620,620)
    a=[r(x) for x in(0,90,-90,180,140)]
    b=[W('ok_lata','kol',i,420,420,0,s) for i in(0,2,1,3)]+[W('ok_lata','nogi',5,420,560,0,s)]
    c=[W('ok_lata','zgieb',0,420,420,1,s),W('ok_lata','zgieb',1,420,420,1,s),W('ok_lata','kol',5,420,420,0,s),W('ok_lata','kol',4,420,420,0,s),W('ok_lata','kol',7,420,420,0,s)]
    d=[W('ok_lata','zgieb',0,420,420,0,s),W('ok_lata','zgieb',1,420,420,0,s),W('ok_lata','zgieb',2,420,420,0,s),W('ok_lata','zgieb',3,420,420,0,s),W('ok_lata','kol',6,420,420,0,s)]
    table([a,b,c,d],[('Przód',''),('Prawy bok',''),('Lewy bok',''),('Tył',''),('Tył, skos','')],['Rysunek\nz modelu,\nnoga prosta','Silnik,\nstanie','Silnik, noga\nzgięta:\nbieg, bieg,\nklęk, klęk,\nsiad','Silnik,\nnajwiększe\nzgięcie:\nbieg 121-128°\n(4 klatki),\nklęk od tyłu'],O,'Ochraniacze na kolana: podkładka, czasza, dwa paski, klamry z boku',GR+' Nagłówki kolumn dotyczą dwóch pierwszych rzędów; w dwóch dolnych opis pozy jest z lewej, od lewej do prawej.\nPaski ściskają nogawkę (wgłębienie w siatce i krótkie fałdy w rysunku), klamra stoi na zewnętrznym boku.',side=230)
if w=='ekwipunek':
    a=[W('ok','ekw',i,400,600) for i in(0,2,3,5,6,8)];b=[W('ok','bron',i,400,600) for i in(0,1,3,4,5)]+[W('ok','hebi',5,400,600)]
    table([a],[('Kurtka Hebi','przód'),('Kurtka Hebi','tył'),('Kamizelka','przód'),('Kamizelka','tył'),('Pełny zestaw','kamizelka, spodnie, hełm'),('Pełny zestaw','tył, karabin')],['Odzież\ni hełm'],H+'_t/_a.png','Ekwipunek na nowym modelu',GR)
    table([b],[('Pałka','garda'),('Karabin i ostrze','na plecach'),('Karabin i pałka','bok'),('Karabin','celowanie'),('Karabin','tył'),('Kurtka Hebi','kucanie')],['Broń'],H+'_t/_b.png','',GR+' Ekwipunek pokazany bez łatki obrysu.')
    a,b=[Image.open(H+f'_t/_{k}.png') for k in'ab'];a=a.crop((0,0,a.width,a.height-50));b=b.crop((0,66,b.width,b.height));o=Image.new('RGB',(a.width,a.height+b.height),BG);o.paste(a,(0,0));o.paste(b,(0,a.height));o.save(O);print(O,o.size)
if w=='odleglosci':
    table([[Image.open(H+f'gra/wyniki/{n}/odleglosci-{i}.png').convert('RGB') for i in range(1,7)] for n in('przed','ok_lata')],[(a,b) for a in('Dzień','Noc') for b in('3 m','10 m','25 m')],['Przed','Po,\nz łatką'],O,'Seki z 3, 10 i 25 metrów',GR+' Obraz gry 1280 × 720, środek powiększony bez wygładzania.')
if w=='latka':
    s=(400,600);a=lambda n,k:[W(n,k,i,400,600) for i in(1,2,3,5,7)]
    t=lambda n,k: Image.open(H+f'gra/wyniki/{n}/{k}.png').convert('RGB').crop((0,60,1200,560)).resize((1004,418))
    table([a('ok','obsd'),a('ok_lata','obsd'),a('ok','obsn'),a('ok_lata','obsn')],[('Kaito','tył'),('Mori','trzy czwarte'),('Mori','tył'),('Ume','tył'),('Kurosawa','tył')],['Dzień,\nbez łatki','Dzień,\nz łatką','Noc,\nbez łatki','Noc,\nz łatką'],H+'_t/_a.png','Łatka obrysu na innych postaciach i tłumie',GR)
    table([[t('ok','tlumd'),t('ok_lata','tlumd')],[t('ok','tlumn'),t('ok_lata','tlumn')]],[('Tłum bez łatki',''),('Tłum z łatką','')],['Dzień','Noc'],H+'_t/_b.png','',GR+' Płaskie boki postaci tłumu tracą jasny bok, bo cała płaska ścianka zapalała się naraz.')
    a,b=[Image.open(H+f'_t/_{k}.png') for k in'ab'];a=a.crop((0,0,a.width,a.height-50));b=b.crop((0,66,b.width,b.height));o=Image.new('RGB',(max(a.width,b.width),a.height+b.height),BG);o.paste(a,(0,0));o.paste(b,(0,a.height));o.save(O);print(O,o.size)
