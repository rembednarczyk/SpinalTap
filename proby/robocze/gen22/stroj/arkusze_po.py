"""Arkusze po polsku. bash py.sh arkusze.py glowny|rozmowa|ruch|odleglosci|gra|ekwipunek|porty|fpp"""
import sys
from pokaz import *
from PIL import Image,ImageDraw,ImageFont
W=['dzis','A_po','B_po','C_po'];NM=dict(dzis='Dziś w grze',A_po='A. Ostatni kurs',B_po='B. Pasy z wraku',C_po='C. Kurs dachami')
OP=dict(dzis='mundurek, kokarda, stara twarz',A_po='skórzana kurtka kurierska z nocy wypadku',B_po='dzianina, jeden pas z auta, saszetka',C_po='krótka kurtka na deszcz, wysokie buty')
f=lambda s,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
BG=(16,20,26);FG=(236,236,232);DM=(160,172,182)
def table(rows,heads,sides,path,title,foot,side=190,gap=10):
    w,h=rows[0][0].size;nc=len(rows[0]);T=70;Hh=74;Fh=26+24*len(foot.split('\n'));S=Image.new('RGB',(side+nc*(w+gap)+gap,T+Hh+len(rows)*(h+gap)+Fh),BG);d=ImageDraw.Draw(S);d.text((20,14),title,fill=FG,font=f(32,1))
    ft=lambda s,z,b=False: next(f(k,b) for k in range(z,8,-1) if d.textlength(s,font=f(k,b))<=w-12)
    for i,(a,b) in enumerate(heads): d.text((side+i*(w+gap)+8,T+4),a,fill=FG,font=ft(a,27,1));d.text((side+i*(w+gap)+8,T+40),b,fill=DM,font=ft(b,19) if b else f(19))
    for j,r in enumerate(rows):
        y=T+Hh+j*(h+gap);L=sides[j].split('\n')
        for k,l in enumerate(L): d.text((16,y+h//2-15*len(L)+k*30),l,fill=FG,font=f(22,1))
        for i,m in enumerate(r): S.paste(m.convert('RGB'),(side+i*(w+gap),y))
    for k,l in enumerate(foot.split('\n')): d.text((20,S.height-Fh+10+24*k),l,fill=DM,font=f(18))
    assert all(d.textlength(l,font=f(18))<S.width-30 for l in foot.split('\n')),'stopka za długa'
    S.save(path);print(path,S.size)
H4=[(NM[n],OP[n]) for n in W];AR='Rysunek z modeli 3D w cieniowaniu arkuszowym (kierunek stylu, jak nowy Mori).\nObraz z silnika gry jest na arkuszu arkusz_gra_po.png.'
GR='Prawdziwy render silnika gry (strona podglądu, dzisiejsze cieniowanie bez zmian).'
G=lambda n,a: Image.open(H+f'gra/wyniki/{n}/{a}.png').convert('RGB')
def wyc(im,i,w,h,box=None): im=im.crop((i*w,0,i*w+w,h));return im.crop(box) if box else im
RK=lambda a:Ry(-a)@KEY if abs(a)>90 else KEY
w=sys.argv[1]
if w=='glowny':
    P={n:laduj(n) for n in W};table([[cala(P[n],a,size=1000,w=560,key=RK(a)) for n in W] for a in(0,35,180)],H4,['Przód','Trzy\nczwarte','Tył'],H+'arkusz_glowny_po.png','Seki: dziś i trzy wersje stroju po poprawkach, ta sama skala',AR)
if w=='rozmowa':
    sys.modules.pop('lib',None);sys.path.insert(0,PO);import lib;import final as F,B
    m=F.place(B.build(),38,(.20,0,.05),1.03,arms=False);I=[]
    for n in W:
        s=F.place(laduj(n),-34,(-.21,0,-.02),1.04,arms=False);own={id(p) for p in s};sc=m+s;sc=[p for p in sc if not p.mat.alpha]+[p for p in sc if p.mat.alpha];q=[]
        for p in sc:
            M=gbr2.Mat(**{**p.mat.__dict__})
            if M.grp and id(p) in own: M.grp+=200
            q.append(gbr2.Part(p.name,p.P,p.N,p.UV,p.T,M))
        I.append(gbr2.render(q,0,size=760,w=800,ss=2,h=.80,target=(0,1.42,0),dist=2.2,sbox=1.1,bias0=.005,inkw=.8))
    table([I],H4,['Kadr\ndo pasa'],H+'arkusz_rozmowa_po.png','Rozmowa z nowym Morim',AR+'\nNowy Mori jest na razie szkicem popiersia, dlatego jego sylwetka kończy się na piersi.')
if w=='porty':
    R=[]
    P={n:laduj(n) for n in W};R=[[render(P[n],a,size=520,ss=2,target=(0,1.33,.02),dist=2.,h=.34,sbox=1.1,bias0=.005,inkw=.8,key=RK(180)) for n in W] for a in(180,215)]
    table(R,H4,['Tył','Tył,\ntrzy\nczwarte'],H+'arkusz_porty_po.png','Porty na karku: odsłonięte w każdej z trzech wersji',AR)
if w=='gra':
    R=[]
    for a in('obrot','obrotnoc'): R+=[[wyc(G(n,a),i,400,600) for n in W] for i in((0,1,3) if a=='obrot' else (1,3))]
    table(R,H4,['Dzień,\nprzód','Dzień,\ntrzy\nczwarte','Dzień,\ntył','Noc,\ntrzy\nczwarte','Noc,\ntył'],H+'arkusz_gra_po.png','Trzy stroje w prawdziwym silniku gry',GR+'\nFioletowe oczy w kolumnie „Dziś” to istniejący błąd gry.')
if w=='ruch':
    L=['Stanie','Chód','Chód, tył','Bieg','Bieg, tył','Kucanie','Kucanie, tył'];K=['Pistolet','Pistolet, tył','Karabin','Karabin w kucki']
    R=[[wyc(G(n,'ruch'),i,400,600) for i in range(7)]+[wyc(G(n,'cel'),i,400,600) for i in range(4)] for n in W[1:]]
    table(R,[(x,'') for x in L+K],[NM[n].replace('. ','.\n',1) for n in W[1:]],H+'arkusz_ruch_po.png','Stroje w ruchu, animacje i broń z gry',GR+' Klatki wybrane z animacji, nie cały ruch.')
if w=='odleglosci':
    R=[[G(n,f'odleglosci-{d}') for n in W] for d in range(1,7)];table(R,H4,['Dzień,\n3 m','Dzień,\n10 m','Dzień,\n25 m','Noc,\n3 m','Noc,\n10 m','Noc,\n25 m'],H+'arkusz_odleglosci_po.png','Rozpoznawalność z 3, 10 i 25 metrów',GR+' Obraz gry 1280 × 720, środek powiększony bez wygładzania.')
if w=='ekwipunek':
    N=['Kurtka Hebi,\nprzód','Kurtka Hebi,\ntrzy\nczwarte','Kurtka Hebi,\ntył','Kamizelka,\nprzód','Kamizelka,\ntrzy\nczwarte','Kamizelka,\ntył','Kamizelka,\nspodnie,\nhełm,\nkarabin','','Komplet,\ntył']
    R=[[wyc(G(n,'ekw'),i,400,600) for n in W] for i in(0,2,3,5,6,8)];table(R,H4,[N[i] for i in(0,2,3,5,6,8)],H+'arkusz_ekwipunek_po.png','Ekwipunek z gry założony na każdy strój',GR+'\nPrzejaskrawiona góra w kratce „Kurtka Hebi, przód” (C) to błąd światła po zmianie ubrania;\nna innych klatkach mają go też dzisiejsza Seki i pozostałe wersje.')
if w=='fpp':
    R=[[G(n,'fpp').crop((960*i,0,960*i+960,540)).resize((640,360),3) for i in(0,1)] for n in W];table(R,[('Pistolet',''),('Pałka, garda','')],[NM[n].replace('. ','.\n',1) if n!='dzis' else 'Dziś' for n in W],H+'arkusz_fpp_po.png','Rękawy w widoku z oczu',GR)
if w=='przed_po':
    V=['A','A_po','B','B_po','C','C_po'];T={'A':'A','B':'B','C':'C'};R=[[wyc(G(n,'obrot'),i,400,600) for n in V] for i in(0,1,3)]+[[wyc(G(n,'ruch'),4,400,600) for n in V]]
    table(R,[(x[0]+(' po' if 'po' in x else ' przed'),'') for x in V],['Przód','Trzy\nczwarte','Tył','Bieg,\ntył'],H+'arkusz_przed_po.png','Każda wersja przed poprawkami i po nich, silnik gry',GR)
