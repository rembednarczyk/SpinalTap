"""Arkusze ../ark-*_po.png. bash py.sh ark.py przed-po|gra|katy|ruch|kolana|ekwipunek|odleglosci|latka"""
import sys
_a=sys.argv[:];sys.argv=['x','nic']
exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/spodnie-2/po/arkusze.py').read().split("\nPN=")[0])
from PIL import ImageOps
S_='../../../gra/wyniki/';P0,V1,V1D=S_+'przed',S_+'ok_lata',S_+'ok_doc_latad'
I=lambda n,a: Image.open(H+f'gra/wyniki/{n}/{a}.png').convert('RGB')
W=lambda n,a,i,cw,ch,r=0,s=None: (lambda q: ImageOps.pad(q,s,color=BG) if s else q)(I(n,a).crop((i*cw,r*ch,(i+1)*cw,(r+1)*ch)))
AR='Rysunek z modelu 3D w cieniowaniu arkuszowym (kierunek stylu). Obraz z silnika gry jest na pozostałych arkuszach.'
GR='Render silnika gry (kod origin/main 948343fe) na pustym placu, bez karty graficznej.'
def sklej(O,*k):
    q=[Image.open(H+f'_t/_{x}.png') for x in k];q=[(i.crop((0,66 if n else 0,i.width,i.height-(50 if n<len(q)-1 else 0)))) for n,i in enumerate(q)];o=Image.new('RGB',(max(i.width for i in q),sum(i.height for i in q)),BG);y=0
    for i in q: o.paste(i,(0,y));y+=i.height
    o.save(O);print(O,o.size)
for w in _a[1:]:
    O=H+f'../ark-{w}_po.png'
    if w=='przed-po':
        S4=(0,35,-90,180);R=[[cala(p,a,size=1000,w=520,key=RK(a)) for a in S4] for p in(laduj('wzor/przed'),laduj('wzor/v1'),laduj('ok'))]
        table(R,[('Przód',''),('Trzy czwarte',''),('Bok',''),('Tył','')],['Przed','Wersja\noceniana','Po ocenie'],O,'Seki: figura i spodnie po niezależnej ocenie',AR+'\nPo ocenie: pas przylega i sięga niżej z tyłu, noga ma łagodniejsze S, paski ściskają materiał nierówno, fałdy przy kroku są niesymetryczne, jest plisa rozporka.\nTwarz, włosy, ciało, kurtka i buty bez zmian. Obręcze na przedramieniu to wszczep rysowany przez grę, tu dorysowane w rzędach „Przed” i „Po ocenie”.')
    if w=='gra':
        K=[(k,i) for k in('obrotw','obrotwn') for i in range(4)]
        table([[W(n,k,i,400,600) for k,i in K] for n in(P0,V1,'ok_lata','ok_doc_latad')],[(x,y) for x in('Dzień','Noc') for y in('przód','trzy czwarte','lewy bok','tył')],['Przed,\ndzisiejsze','Oceniana,\nz łatką,\ndzisiejsze','Po ocenie,\nz łatkami,\ndzisiejsze','Po ocenie,\nz łatkami,\ndocelowe'],O,'Seki w silniku gry: dzień i noc, dwa cieniowania',GR+'\nŁatki: obrys_po.diff i ramiona_po.diff (armsOut 12). Docelowe: seki-docelowe_po.vrm z obrys-docelowe_po.diff; ten podgląd nie rysuje obręczy wszczepu.')
    if w=='katy':
        A=(-60,-35,20,35,60);r=lambda n,k:[W(n,k,i,420,560) for i in range(5)]
        table([r('v1_doc_starad','fr'),r('ok_doc_latad','fr'),r('v1_doc_starad','frn'),r('ok_doc_latad','frn'),r('v1_stara','fr'),r('ok_lata','fr')],[(f'{a}°','') for a in A],['Dzień,\ndocelowe,\noceniana','Dzień,\ndocelowe,\npo ocenie','Noc,\ndocelowe,\noceniana','Noc,\ndocelowe,\npo ocenie','Dzień,\ndzisiejsze,\noceniana','Dzień,\ndzisiejsze,\npo ocenie'],O,'Cień na spodniach od pasa do kostek, pięć kątów',GR)
    if w=='ruch':
        s=(300,450)
        def rzad(n): return [W(n,'ruch',1,400,600,0,s),W(n,'ruch',2,400,600,0,s)]+[W(n,'biegy',2*i+(i%2),300,420,0,s) for i in range(6)]+[W(n,'ruch',4,400,600,0,s),W(n,'ruch',5,400,600,0,s),W(n,'kucx',3,420,560,0,s),W(n,'siadx',2,420,560,0,s),W(n,'siadx',3,420,560,0,s)]
        table([rzad(n) for n in(P0,V1,'ok_lata','ok_doc_latad')],[('Chód','bok'),('Chód','tył')]+[('Bieg',f'faza {i+1}') for i in range(6)]+[('Bieg','tył'),('Kucanie','bok'),('Kucanie','tył'),('Siad','bok'),('Siad','tył')],['Przed','Oceniana,\nz łatką','Po ocenie,\nz łatkami','Po ocenie,\ndocelowe\ncieniow.'],O,'Seki w ruchu: dłonie nie wchodzą w spodnie',GR+' Klatki wybrane z animacji, nie cały ruch. Siad jest na skrzyni testowej.')
    if w=='kolana':
        s=(620,620);z=lambda i:W('ok_lata','zbl',i%4,640,640,i//4,s);y=lambda i:W('v1_stara','zbl',i%4,640,640,i//4,s)
        table([[y(i) for i in(0,1,2,3,6)],[z(i) for i in(0,1,2,3,6)],[W('ok_lata','kol',i,420,420,0,s) for i in(0,5,4,6,7)],[W('ok_lata','zgieb',i,420,420,0,s) for i in(0,1,2,3)]+[W('ok_lata','zgieb',0,420,420,1,s)]],[('Tył',''),('Tył, skos',''),('Prawy bok',''),('Lewy bok',''),('Tył, nogi','')],['Oceniana,\nstanie','Po ocenie,\nstanie','Po ocenie:\nprzód,\nklęk prawy,\nklęk lewy,\nklęk tył,\nsiad','Po ocenie:\nnajwiększe\nzgięcia\nw biegu'],O,'Paski ochraniaczy: wcisk, wałki materiału i fałdy',GR+' Nagłówki kolumn dotyczą dwóch pierwszych rzędów; w dwóch dolnych opis pozy jest z lewej.\nZbliżenia tylko do kontroli szwów i pasków; w grze kamera stoi dalej.',side=230)
    if w=='ekwipunek':
        table([[W('ok_lata','ekw',i,400,600) for i in(0,2,3,5,6,8)]],[('Kurtka Hebi','przód'),('Kurtka Hebi','tył'),('Kamizelka','przód'),('Kamizelka','tył'),('Pełny zestaw','kamizelka, spodnie, hełm'),('Pełny zestaw','tył, karabin')],['Odzież\ni hełm'],H+'_t/_a.png','Ekwipunek na poprawionym modelu, z łatkami obrysu i rąk',GR)
        table([[W('ok_lata','bron',i,400,600) for i in(0,1,3,4,5)]+[W('ok_lata','hebi',5,400,600)]],[('Pałka','garda'),('Karabin i ostrze','na plecach'),('Karabin i pałka','bok'),('Karabin','celowanie'),('Karabin','tył'),('Kurtka Hebi','kucanie')],['Broń'],H+'_t/_b.png','',GR)
        sklej(O,'a','b')
    if w=='odleglosci':
        table([[I(n,f'odleglosci-{i}') for i in range(1,7)] for n in(P0,'ok_lata')],[(a,b) for a in('Dzień','Noc') for b in('3 m','10 m','25 m')],['Przed','Po ocenie,\nz łatkami'],H+'_t/_a.png','Seki z 3, 10 i 25 metrów',GR+' Obraz gry 1280 × 720, środek powiększony bez wygładzania.')
        i=Image.open(H+'_t/_a.png');q=I('ok_lata','dal3').crop((0,80,1920,460));q=q.resize((i.width-200,int(380*(i.width-200)/1920)))
        table([[q]],[('Trzy metry, sześć ujęć: przód, bok, tył skos, tył, chód przód, chód tył','')],['Po ocenie,\ndzień'],H+'_t/_b.png','',GR+' Górne rzędy: obraz gry 1280 × 720, środek powiększony bez wygładzania.');sklej(O,'a','b')
    if w=='latka':
        a=lambda n,k:[W(n,k,i,400,600) for i in(0,1,2,3,5,7)]
        table([a('ok','obsn'),a('ok_stara','obsn'),a('ok_lata','obsn'),a('ok_lata','obsd')],[('Kaito','trzy czwarte'),('Kaito','tył'),('Mori','trzy czwarte'),('Mori','tył'),('Ume','tył'),('Kurosawa','tył')],['Noc,\nbez łatki','Noc,\npoprzednia\nłatka','Noc,\nnowa łatka','Dzień,\nnowa łatka'],H+'_t/_a.png','Łatka obrysu na innych postaciach i tłumie',GR)
        t=lambda n,k: I(n,k).crop((0,60,1200,560)).resize((1220,508))
        table([[t('ok','tlumd'),t('ok_lata','tlumd')],[t('ok','tlumn'),t('ok_lata','tlumn')]],[('Tłum bez łatki',''),('Tłum z nową łatką','')],['Dzień','Noc'],H+'_t/_b.png','',GR);sklej(O,'a','b')
