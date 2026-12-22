"""python3 -I ark_twarz.py render|sklad : części do _t/a_*.png i arkusz ark-twarz.png"""
import sys,os;HB=os.path.dirname(os.path.abspath(__file__))+'/';sys.path[:0]=[HB]
import pickle
from vrmio import *;from gbr import *;import final as F,B
ZR=dict(dzis=(SRC,None),v1=(HB+'../po/v1.vrm',HB+'../po/v1.pkl'),nowa=(HB+'seki-glowa.vrm',HB+'seki-glowa.pkl'));K=['dzis','v1','nowa'];MIN=[('spokój',None),('mrugnięcie',{0:1.}),('„a”',{1:1.}),('„i”',{2:1.}),('„u”',{3:1.}),('„e”',{4:1.}),('„o”',{5:1.})]
def lad(n,m=None,**k): p,o=ZR[n];return parts(p,m,over=pickle.load(open(o,'rb')) if o else {},**k)
def ren(co,kto):
    for n in kto:
        if 'g' in co:
            p=lad(n)
            for a in(0,35,90): render(p,a,size=620,ss=2,target=(0,1.465,-.01)).save(HB+f'_t/a_{n}_{a}.png')
            render(p,180,size=310,ss=3,h=.17,target=(0,1.42,-.01),key=norm([.4,.52,.76])).save(HB+f'_t/a_{n}_180.png');render(p,212,size=310,ss=3,h=.17,target=(0,1.42,-.01),key=norm([-.2,.52,.76])).save(HB+f'_t/a_{n}_215.png')
        if 'r' in co:
            s=F.place(lad(n),-34,(-.21,0,-.02),1.04);m=F.place(B.build(),38,(.20,0,.05),1.03,arms=False);own={id(p) for p in s};sc=m+s;sc=[p for p in sc if not p.mat.alpha]+[p for p in sc if p.mat.alpha];q=[]
            for p in sc:
                M=Mat(**{**p.mat.__dict__})
                if M.grp and id(p) in own: M.grp+=200
                q.append(Part(p.name,p.P,p.N,p.UV,p.T,M))
            render(q,0,size=440,w=620,ss=3,h=.44,target=(-.035,1.565,0),dist=1.7).save(HB+f'_t/a_{n}_roz.png')
        if 'm' in co:
            for i,(l,m) in enumerate(MIN): render(lad(n,m),0,size=290,ss=3,h=.165,target=(0,1.425,-.01)).save(HB+f'_t/a_{n}_m{i}.png')
def sklad():
    f=lambda s,b=0:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s);BG=(16,20,26);FG=(236,236,232);DM=(160,172,182);W0=200;w=620;g=10;o=lambda n:Image.open(HB+'_t/'+n).convert('RGB')
    def gra(n,s,i): x=Image.open(HB+f'gra/wyniki/{n}/{s}.png').convert('RGB').crop((480*i+(0 if i<3 else 40),20,480*i+440+(0 if i<3 else 40),460));return x.resize((305,305),Image.LANCZOS)
    def para(a,b): S=Image.new('RGB',(w,305),BG);S.paste(a,(0,0));S.paste(b,(315,0));return S
    R=[('Przód',[o(f'a_{n}_0.png') for n in K]),('Trzy czwarte',[o(f'a_{n}_35.png') for n in K]),('Bok',[o(f'a_{n}_90.png') for n in K]),('Rozmowa\nz nowym\nMorim',[o(f'a_{n}_roz.png') for n in K]),('Kark,\nrysunek',[para(o(f'a_{n}_180.png').resize((305,305)),o(f'a_{n}_215.png').resize((305,305))) for n in K]),('Silnik gry,\ndzień',[para(gra(n,'dzien',0),gra(n,'dzien',1)) for n in K]),('Silnik gry,\nnoc',[para(gra(n,'noc',0),gra(n,'noc',1)) for n in K]),('Silnik gry,\nkark,\ndzień i noc',[para(gra(n,'dzien',3),gra(n,'noc',3)) for n in K])]
    H=150+sum(r[1][0].height+g for r in R)+60+3*(270+g)+60;S=Image.new('RGB',(W0+3*(w+g),H),BG);d=ImageDraw.Draw(S);d.text((20,14),'Seki, twarz „Blisko dziś”: dopracowana głowa do stroju',fill=FG,font=f(32,1))
    for i,(a,b) in enumerate((('Dziś w grze','bez zmian'),('Wariant 1, wybrany','plik po/v1.vrm bez zmian'),('Wariant 1 dopracowany','ta sama bryła twarzy, nowy rysunek i światło'))): d.text((W0+i*(w+g),66),a,fill=(255,150,60) if i==2 else FG,font=f(27,1));d.text((W0+i*(w+g),104),b,fill=DM,font=f(19))
    y=140
    for l,r in R:
        d.multiline_text((16,y+r[0].height//2-40),l,fill=FG,font=f(22,1),spacing=8)
        for i,m in enumerate(r): S.paste(m,(W0+i*(w+g),y))
        y+=r[0].height+g
    c=(S.width-W0-7*g)//7;d.text((16,y+16),'Miny',fill=FG,font=f(22,1))
    for i,(l,_) in enumerate(MIN): d.text((W0+i*(c+g),y+18),l,fill=FG,font=f(20,1))
    y+=54
    for n,l in zip(K,('Dziś','Wariant 1','Dopracowany')):
        d.text((16,y+c//2-14),l,fill=FG,font=f(22,1))
        for i in range(7): S.paste(o(f'a_{n}_m{i}.png').resize((c,c),Image.LANCZOS),(W0+i*(c+g),y))
        y+=c+g
    d.text((16,y+8),'Rysunek: cieniowanie arkuszowe z modeli 3D. Silnik gry: strona podglądu z kodem gałęzi feat/adr0132-e0-obsada (poprawka G-493, bez magenty), pusty plac, bez miasta.',fill=DM,font=f(18));S=S.crop((0,0,S.width,y+44));S.save(HB+'ark-twarz.png');print(S.size)
if __name__=='__main__':
    if sys.argv[1]=='sklad': sklad()
    else: ren(sys.argv[2],sys.argv[3].split(','))
