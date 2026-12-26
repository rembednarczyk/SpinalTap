"""Arkusze ark-*.png. bash py.sh arkusze.py przed-po|detale|rozmowa|gra|ruch|ekwipunek|fpp|odleglosci"""
import sys
import pokaz
from pokaz import *
from PIL import Image,ImageDraw,ImageFont
pokaz.PIERS=True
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

AR='Rysunek z modelu 3D w cieniowaniu arkuszowym (kierunek stylu, jak nowy Mori). Obraz z silnika gry jest na ark-gra.png.'
GR='Prawdziwy render silnika gry na pustym placu, dzisiejsze cieniowanie.'
G=lambda n,a: Image.open(H+f'gra/wyniki/{n}/{a}.png').convert('RGB')
def wyc(im,i,w,h,box=None): im=im.crop((i*w,0,i*w+w,h));return im.crop(box) if box else im
RK=lambda a:Ry(-a)@KEY if abs(a)>90 else KEY
PN='seki-ostatni-kurs';w=sys.argv[1];O=H+f'ark-{w}.png'
K2=[('Przed','wersja A po poprzednich poprawkach, na twarzy 2'),('Po','dopracowany „Ostatni kurs”, twarz „blisko dziś”')]
if w=='przed-po':
    A,B_=laduj('A_po'),laduj(PN);S4=(0,35,-90,180);R=[[cala(p,a,size=1000,w=520,key=RK(a)) for a in S4] for p in(A,B_)]
    table(R,[('Przód',''),('Trzy czwarte',''),('Bok',''),('Tył','')],['Przed','Po'],O,'„Ostatni kurs”: przed i po dopracowaniu',AR+'\nPrzed: wersja A na próbnej twarzy 2. Po: ciało, szyja i głowa z wybranej twarzy „blisko dziś”.\nObręcze na prawym przedramieniu to wszczep, który rysuje gra; tu dorysowane w tym samym miejscu i kolorze.')
if w=='detale':
    P=laduj(PN);D=lambda y,a,h,x=0.,z=.02,**k: render(P,a,size=620,ss=2,target=(x,y,z),dist=2.2,h=h,sbox=1.1,bias0=.005,inkw=.8,key=RK(a),**k)
    R=[[D(1.17,20,.50),D(1.17,180,.50),D(1.32,180,.26),D(1.29,12,.26)],[D(1.10,90,.50),D(1.10,-90,.50),D(.55,40,.56),D(.12,40,.34)]]
    T=[[('Ślad po pasie','starta skóra, przypalone brzegi, zamsz na barku i biodrze'),('Plecy','spalony znak paczki, pas ostrzegawczy z odblaskiem'),('Kark','stójka wycięta z tyłu, oba porty odsłonięte'),('Stójka i zamek','zamek poza osią, listwa od wiatru, koszulka')],[('Prawy rękaw','pikowany bark pod pasek torby, łata, mankiet nad wszczepem'),('Lewy rękaw','nadpalona opaska z odblaskiem, zszyte rozcięcie'),('Spodnie','pusta kieszeń na skaner, płótno na kolanach'),('Buty','gumowy nosek, jasna podeszwa, ściągacz nad kostką')]]
    c,hh=R[0][0].size;S=Image.new('RGB',(20+4*(c+14),70+2*(hh+76)+40),BG);d=ImageDraw.Draw(S);d.text((20,14),'„Ostatni kurs”: detale',fill=FG,font=f(32,1))
    import textwrap
    for j in(0,1):
        for i in range(4):
            x,y=20+i*(c+14),70+j*(hh+76);S.paste(R[j][i].convert('RGB'),(x,y));d.text((x,y+hh+4),T[j][i][0],fill=FG,font=f(20,1));z=next(q for q in range(17,9,-1) if d.textlength(T[j][i][1],font=f(q))<=c);d.text((x,y+hh+32),T[j][i][1],fill=DM,font=f(z))
    d.text((20,S.height-34),AR,fill=DM,font=f(18));S.save(O);print(O,S.size)
if w=='rozmowa':
    ps=[laduj('A_po'),laduj(PN)];sys.modules.pop('lib',None);sys.path.insert(0,PO);import lib;import final as F,B
    I=[]
    for a in ps:
        m=F.place(B.build(),38,(.20,0,.05),1.03,arms=False);s=F.place(a,-34,(-.21,0,-.02),1.04,arms=False);own={id(p) for p in s};sc=m+s;sc=[p for p in sc if not p.mat.alpha]+[p for p in sc if p.mat.alpha];q=[]
        for p in sc:
            M=gbr2.Mat(**{**p.mat.__dict__})
            if M.grp and id(p) in own: M.grp+=200
            q.append(gbr2.Part(p.name,p.P,p.N,p.UV,p.T,M))
        I.append(gbr2.render(q,0,size=900,w=950,ss=2,h=.80,target=(0,1.42,0),dist=2.2,sbox=1.1,bias0=.005,inkw=.8))
    table([I],K2,['Kadr\ndo pasa'],O,'Rozmowa z nowym Morim',AR+'\nNowy Mori jest na razie szkicem popiersia, dlatego jego sylwetka kończy się na piersi.')
if w=='gra':
    R=[[wyc(G('A_po','obrotw'),i,400,600) for i in(0,1,3)]+[wyc(G('A_po','obrotwn'),i,400,600) for i in(0,1,3)],[wyc(G('ok','obrotw'),i,400,600) for i in(0,1,3)]+[wyc(G('ok','obrotwn'),i,400,600) for i in(0,1,3)],[wyc(G('ok_doc_shader','obrotw'),i,400,600) for i in(0,1,3)]+[wyc(G('ok_doc_shader','obrotwn'),i,400,600) for i in(0,1,3)]]
    table(R,[('Dzień','przód'),('Dzień','trzy czwarte'),('Dzień','tył'),('Noc','przód'),('Noc','trzy czwarte'),('Noc','tył')],['Przed,\ndzisiejsze\ncieniow.','Po,\ndzisiejsze\ncieniow.','Po,\ndocelowe\ncieniow.'],O,'„Ostatni kurs” w silniku gry, dzień i noc','Prawdziwy render silnika gry na pustym placu. Dwa zestawy kolorów: osobne tekstury na dzisiejsze i na docelowe cieniowanie.\nPodgląd docelowego cieniowania nie rysuje wszczepu ani ekwipunku, dlatego w trzecim rzędzie nie ma obręczy.')
if w=='ruch':
    r=[wyc(G('ok','ruch'),i,400,600) for i in range(7)];c=[wyc(G('ok','cel'),i,400,600) for i in range(4)];b=[wyc(G('ok','bron'),i,400,600) for i in(0,1,4)]
    a1=['Stanie','Chód','Chód, tył','Bieg','Bieg, tył','Kucanie','Kucanie, tył'];a2=['Pistolet','Pistolet, tył','Karabin','Karabin w kucki','Pałka, garda','Broń na plecach','Karabin, zbliżenie']
    S=[]
    for nm,row in((a1,r),(a2,c+b)): table([row],[(x,'') for x in nm],[''],H+'_t/_r.png','„Ostatni kurs” w ruchu i z bronią',GR+' Klatki wybrane z animacji, nie cały ruch.',side=10);S.append(Image.open(H+'_t/_r.png').copy())
    a,b=S;b=b.crop((0,70,b.width,b.height));a=a.crop((0,0,a.width,a.height-50));o=Image.new('RGB',(a.width,a.height+b.height),BG);o.paste(a,(0,0));o.paste(b,(0,a.height));o.save(O);print(O,o.size)
if w=='ekwipunek':
    N=['Kurtka Hebi, przód','Kurtka Hebi, tył','Kamizelka, przód','Kamizelka, tył','Kamizelka, spodnie, hełm, karabin','Komplet, tył'];k=(0,2,3,5,6,8)
    table([[wyc(G('ok','ekw'),i,400,600) for i in k]],[(x,'') for x in N],[''],O,'Ekwipunek z gry założony na „Ostatni kurs”',GR+'\nGra przy kamizelce barwi całą górę stroju na oliwkowo, a przy spodniach z ekwipunku cały dół na granatowo. Tak działa dziś ekwipunek.',side=10)
if w=='fpp':
    q=G('ok','fppx');N=['Pistolet','Karabin','Strzelba','Pałka','Pałka, garda','Pięści'];C=[q.crop((960*(i%3),540*(i//3)+24,960*(i%3)+960,540*(i//3)+540)).resize((800,430),3) for i in range(6)]
    S=[]
    for u in(0,3): table([C[u:u+3]],[(x,'') for x in N[u:u+3]],[''],H+'_t/_r.png','Rękawy w widoku z oczu',GR,side=10);S.append(Image.open(H+'_t/_r.png').copy())
    a,b=S;b=b.crop((0,70,b.width,b.height));a=a.crop((0,0,a.width,a.height-50));o=Image.new('RGB',(a.width,a.height+b.height),BG);o.paste(a,(0,0));o.paste(b,(0,a.height));o.save(O);print(O,o.size)
if w=='odleglosci':
    table([[G(n,f'odleglosci-{d}') for d in range(1,7)] for n in('A_po','ok')],[(a,b) for a in('Dzień','Noc') for b in('3 m','10 m','25 m')],['Przed','Po'],O,'Rozpoznawalność z 3, 10 i 25 metrów',GR+' Obraz gry 1280 × 720, środek powiększony bez wygładzania.')
