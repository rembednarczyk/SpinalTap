"""Arkusze po poprawkach. python3 ark_po.py glowny|rozmowa|miny|przedpo  (zapis do ../arkusz_*_po.png)"""
import sys,os;HB=os.path.dirname(os.path.abspath(__file__))+'/';sys.path[:0]=[HB]
import lib
from ark import *
sys.path.insert(0,HB)
import ark,final as F,B
from PIL import Image,ImageDraw,ImageFont
OUT=os.path.dirname(HB[:-1])+'/';W=['dzis','v1','v2','v3'];NM=dict(dzis='Dziś w grze',v1='1. Blisko dziś',v2='2. Pośrodku',v3='3. Pełny styl')
OP=dict(dzis='obecna twarz, bez zmian',v1='ta sama siatka, dojrzalsze rysy',v2='nowa dorosła twarz, duże oczy',v3='nowa twarz, proporcje jak u Moriego')
f=lambda s,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
BG=(16,20,26);FG=(236,236,232);DM=(160,172,182)
def table(rows,heads,sides,path,title,foot,side=190,gap=10):
    """rows: lista wierszy obrazów. Podpisy tylko w pasach poza obrazami."""
    w,h=rows[0][0].size;nc=len(rows[0]);T=64;Hh=74;Fh=44;S=Image.new('RGB',(side+nc*(w+gap)+gap,T+Hh+len(rows)*(h+gap)+Fh),BG);d=ImageDraw.Draw(S);d.text((20,14),title,fill=FG,font=f(30,1))
    for i,(a,b) in enumerate(heads): d.text((side+i*(w+gap)+8,T+4),a,fill=FG,font=f(27,1));d.text((side+i*(w+gap)+8,T+40),b,fill=DM,font=f(19))
    for j,r in enumerate(rows):
        y=T+Hh+j*(h+gap)
        for k,l in enumerate(sides[j].split('\n')): d.text((16,y+h//2-24+k*30),l,fill=FG,font=f(22,1))
        for i,m in enumerate(r): S.paste(m,(side+i*(w+gap),y))
    d.text((20,S.height-34),foot,fill=DM,font=f(18));S.save(path);print(path,S.size)
H4=[(NM[n],OP[n]) for n in W];AR='Rysunek w cieniowaniu arkuszowym (jak nowy Mori). To nie jest obraz z gry: gra cieniuje dziś inaczej, patrz arkusz_gra_po.png.'
if __name__=='__main__':
    w=sys.argv[1]
    if w=='glowny':
        P={n:load(n) for n in W};R=[[render(P[n],a,size=540,ss=2,target=(0,YC[n],-.01)) for n in W] for a in(0,35,90)];table(R,H4,['Przód','Trzy\nczwarte','Bok'],OUT+'arkusz_glowny_po.png','Seki: dziś i trzy warianty nowego stylu',AR)
    if w=='miny':
        N=['v1','v2','v3'];S=[('spokój',None)]+[(l,{k:1.}) for k,l in((0,'mrugnięcie'),(1,'usta „a”'),(2,'usta „i”'),(3,'usta „u”'),(4,'usta „e”'),(5,'usta „o”'))]
        R=[[render(load(n,m),0,size=360,ss=2,h=.20,target=(0,YC[n]-.03,-.01)) for n in W] for _,m in S];table(R,H4,[l for l,_ in S],OUT+'arkusz_miny_po.png','Seki: miny zapisane w pliku modelu',AR)
    if w=='rozmowa':
        m=F.place(B.build(),38,(.20,0,.05),1.03,arms=False);I={}
        for n in W:
            s=F.place(load(n),-34,(-.21,0,-.02),1.04);sc=m+s;own={id(p) for p in s};sc=[p for p in sc if not p.mat.alpha]+[p for p in sc if p.mat.alpha];q=[]
            for p in sc:
                M=Mat(**{**p.mat.__dict__})
                if M.grp and id(p) in own: M.grp+=200
                q.append(Part(p.name,p.P,p.N,p.UV,p.T,M))
            for gm in(False,True): I[n,gm]=render(q,0,size=560,w=900,ss=2,h=.50,target=(0,1.575,0),dist=1.7,game=gm)
        table([[I[n,g] for g in(False,True)] for n in W],[('Cieniowanie arkuszowe','kierunek stylu'),('Kontrola: przybliżenie dzisiejszej gry','skóra Moriego i Seki rozjeżdża się tu kolorem')],[NM[n].replace('. ','.\n',1) if n!='dzis' else 'Dziś' for n in W],OUT+'arkusz_rozmowa_po.png','Rozmowa z nowym Morim','Oba obrazy to rysunek z modeli 3D, nie zrzut z gry.')
    if w=='gra':
        o=lambda p:Image.open(p).convert('RGB');K=lambda n:OUT+'podglad/arkusze/dzis/' if n=='dzis' else HB+f'gra/{n}/';FT='Prawdziwy render silnika gry (strona podglądu, shader bez zmian). Fiolet w oczach „Dziś” i 1 to istniejący błąd gry, nie część projektu.'
        c=lambda im,i:im.crop((480*i,26,480*i+480,480))
        R=[[c(o(K(n)+'twarz.png'),i) for n in W] for i in(0,1,2)]+[[c(o(K(n)+'noc.png'),i) for n in W] for i in(0,1)];table(R,H4,['Dzień,\nprzód','Dzień,\ntrzy\nczwarte','Dzień,\nbok','Noc,\nprzód','Noc,\ntrzy\nczwarte'],OUT+'arkusz_gra_po.png','Seki w prawdziwym renderze gry',FT)
        R=[[(lambda im:im.crop((0,26,im.width,im.height)))(o(K(n)+f'odleglosci-{d}.png')) for n in W] for d in(1,2)];table(R,H4,['Z 3 m','Z 10 m'],OUT+'arkusz_odleglosci_po.png','Seki z odległości w renderze gry',FT)
    if w=='przedpo':
        import importlib;R=[]
        for n in('v1','v2','v3'):
            r=[]
            for z in(OUT,HB):
                t=dict(gbr.TONES)
                if z==OUT: gbr.TONES.update(skinF=(hx('#c08a88'),hx('#8f6270')))
                ps=parts(z+f'{n}.vrm',None,over=pickle.load(open(z+f'{n}.pkl','rb')))
                r+=[render(ps,a,size=460,ss=2,h=.26,target=(0,YC[n]-.02,-.01)) for a in(0,35)];gbr.TONES.update(t)
            R.append(r)
        table(R,[('Przed: przód','wersja, którą widzieli oceniający'),('Przed: trzy czwarte',''),('Po: przód','po trzech obiegach'),('Po: trzy czwarte','')],[NM[n].replace('. ','.\n',1) for n in('v1','v2','v3')],OUT+'arkusz_przed_po.png','Seki przed i po poprawkach',AR)
