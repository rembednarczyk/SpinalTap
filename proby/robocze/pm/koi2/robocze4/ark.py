import sys
from PIL import Image, ImageDraw, ImageFont
B='/tmp/claude-0/s/999399459739/scratchpad/pm/'; K=B+'koi2/'
W=Image.open(B+'p4/karp.png').convert('RGB')
cz=lambda x,y0,y1:W.crop((x,y0,x+764,y1))
A={k:cz(31,*v) for k,v in {'10':(490,918),'40':(993,1421),'dach':(2043,2470),'dzien':(2546,2973)}.items()}
C={k:cz(1603,*v) for k,v in {'10':(490,918),'40':(993,1421),'dach':(2043,2470),'dzien':(2546,2973)}.items()}
f=lambda s,b=True:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
o=lambda p:Image.open(K+p).convert('RGB')
z=lambda i,cx,cy,w:i.crop((int(cx-w/2),int(cy-w*9/32),int(cx+w/2),int(cy+w*9/32)))
w,h,cap=520,293,24
def ark(tytul,R,plik):
    S=Image.new('RGB',(3*w,52+sum((34 if t else 6)+h+cap for t,_ in R)),(16,14,24)); d=ImageDraw.Draw(S); d.text((8,8),tytul,font=f(24),fill=(255,255,255)); y=52
    for t,r in R:
        if t: d.text((8,y+6),t,font=f(18),fill=(255,190,80)); y+=34
        else: y+=6
        for i,(im,c) in enumerate(r):
            S.paste(im.resize((w,h),Image.LANCZOS),(i*w,y)); d.text((i*w+6,y+h+3),c,font=f(14,False),fill=(120,230,240))
        y+=h+cap
    S.save(K+plik); print(S.size,plik)
FE='full,elewacje'
def noc():
    p=lambda n,a,b,cx,cy,s:(z(o(a),cx,cy,s),z(o(b),cx,cy,s))
    def r(t,wz,wn,a,b,n,look,box=None):
        x,y=(o(a),o(b)) if box is None else (z(o(a),*(box if type(box[0])!=tuple else box[0])),z(o(b),*(box if type(box[0])!=tuple else box[1])))
        return (t,[(wz,wn),(x,'przyjęty, '+n+', '+look),(y,'po poprawkach')])
    ark('Neon Koi: karp A i wypływający hologram, wersja końcowa (ADR-0143 P4)',[
     r('Rzeźba, 22:00',A['10'],'wzór A, 10 m','m6/k10-1320.png','k6/k10-1320.png','10 m','samo full'),
     r('',A['40'],'wzór A, 40 m','n6/k40-1320.png','k2/k40-1320.png','40 m',FE),
     r('Pysk rzeźby od strony kliniki',A['dach'],'wzór A, z dachu','k0/nos-1320.png','k1/nos-1320.png','od wschodu','samo full',BOX['nos']),
     r('Hologram, 22:00',C['10'],'wzór C, 10 m','m2/l10-1338.5.png','k2/l10-1338.5.png','10 m',FE),
     r('',C['40'],'wzór C, 40 m','m2/l40-1339.5.png','k2/l40-1339.5.png','40 m',FE),
     r('Zwrot z 50, 55 i 63 m: głowa bez bieli',C['40'],'wzór C','k0/p50-1340.6.png','k1/p50-1340.6.png','50 m, wycinek','samo full',BOX['p50']),
     r('',C['40'],'wzór C','k7/p55-1340.6.png','k6/p55-1340.6.png','55 m, wycinek','samo full',BOX['p55']),
     r('',C['40'],'wzór C','k0/p63-1341.2.png','k1/p63-1341.2.png','63 m, wycinek','samo full',BOX['p63']),
     r('Z 80 m i zwykły kąt gry z 55 m',C['40'],'wzór C','m1/l80b-1340.5.png','k1/l80b-1340.5.png','80 m, wycinek','samo full',BOX['l80b']),
     r('',C['10'],'wzór C','k0/g45-1338.5.png','k1/g45-1338.5.png','kąt 45 stopni','samo full',BOX['g45']),
     r('Z dachu kliniki',C['dach'],'wzór C, z dachu','k7/f4-1341.png','k6/f4-1341.png','s. 1341','samo full')],'ark-koniec.png')
def dzien():
    D=lambda n:[(o('k4/'+n+'.png'),'po poprawkach, '+FE),(o('k5/'+n+'.png'),'po poprawkach, samo full')]
    ark('Neon Koi w dzień, 13:00, wersja końcowa (ADR-0143 P4)',[
     ('Rzeźba z 10 m',[(A['dzien'],'wzór A, 13:00')]+D('k10-780')),
     ('Rzeźba z 40 m: przyjęty i po poprawkach',[(A['dzien'],'wzór A, 13:00'),(o('n4/k40-780.png'),'przyjęty, '+FE),(o('k4/k40-780.png'),'po poprawkach, '+FE)]),
     ('Chwila, w której nocą płynie hologram: w dzień go nie ma',[(o('n4/l10-800.png'),'odrzucona próba: blady hologram w dzień'),(o('m5/l10-800.png'),'przyjęty, bez hologramu'),(o('k4/l10-800.png'),'po poprawkach, 10 m, '+FE)]),
     ('',[(o('m5/l80b-800.png'),'przyjęty, 80 m')]+D('l80b-800'))],'ark-koniec-dzien.png')
BOX={'nos':(696,264,480),'p50':((537,348,480),(516,324,480)),'p55':(545,340,460),'p63':(545,343,440),'l80b':(514,285,512),'g45':(636,307,640)}
if __name__=='__main__': globals()[sys.argv[1]]()
