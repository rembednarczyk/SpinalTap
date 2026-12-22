"""Arkusze koncowe. python3 -I arkusze.py glowny|rozmowa|miny|shader"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import lib
from ark import *
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import final as F, B
W=['dzis','v1','v2','v3'];NM=dict(dzis='Dziś (seki.vrm)',v1='1. Blisko dziś',v2='2. Pośrodku',v3='3. Pełny styl')
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
if __name__=='__main__':
    w=sys.argv[1]
    if w=='glowny':
        I=[];L=[]
        for n in W:
            ps=load(n)
            for a,l in((0,'przód'),(35,'trzy czwarte'),(90,'bok')): I.append(render(ps,a,size=560,ss=2,target=(0,YC[n],-.01)));L.append(f'{NM[n]}: {l}')
        sheet(I,3,HERE+'arkusz_glowny.png',L)
        # przegląd poziomy: cztery przody obok siebie
        sheet([I[i] for i in(0,3,6,9,1,4,7,10)],4,HERE+'arkusz_obok_siebie.png',[L[i] for i in(0,3,6,9,1,4,7,10)])
    if w=='miny':
        I=[];L=[]
        for n in W:
            for m,l in((None,'spokój'),({0:1.},'mrugnięcie'),({1:1.},'usta „a”')): I.append(render(load(n,m),0,size=480,ss=2,h=.24,target=(0,YC[n]-.02,-.01)));L.append(f'{NM[n]}: {l}')
        sheet(I,3,HERE+'arkusz_miny.png',L)
    if w=='shader':
        I=[];L=[]
        for n in W:
            ps=load(n)
            for a,l in((0,'przód'),(35,'trzy czwarte')): I.append(render(ps,a,size=460,ss=2,target=(0,YC[n],-.01),game=True,shadows=True));L.append(f'{NM[n]}, przybliżenie shadera gry')
        sheet(I,4,HERE+'arkusz_shader.png',L)
    if w=='rozmowa':
        I=[];L=[];m=F.place(B.build(),38,(.20,0,.05),1.03,arms=False)
        for n in W:
            s=F.place(load(n),-34,(-.21,0,-.02),1.04);sc=m+s;own={id(p) for p in s}
            sc=[p for p in sc if not p.mat.alpha]+[p for p in sc if p.mat.alpha];q=[]
            for p in sc:
                M=Mat(**{**p.mat.__dict__})
                if M.grp and id(p) in own: M.grp+=200
                q.append(Part(p.name,p.P,p.N,p.UV,p.T,M))
            for gm in(False,True): I.append(render(q,0,size=600,w=1000,ss=2,h=.50,target=(0,1.575,0),dist=1.7,game=gm));L.append(f'Nowy Mori (B) i Seki: {NM[n]}, '+('przybliżenie shadera gry' if gm else 'cieniowanie arkuszowe'))
        sheet(I,2,HERE+'arkusz_rozmowa.png',L)
