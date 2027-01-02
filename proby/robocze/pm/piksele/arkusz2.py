# ark2.png: kolumny wzór (1), przed (0,7 zwykle), po (0,85, 0,7, 0,6 skala); wycinki z miejsc wskazanych w ocenie
import glob,os
from PIL import Image,ImageDraw,ImageFont
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/'
L='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/low/'
F={}
for g in (P+'zdj1/**/*.png',P+'zdj3/**/*.png',P+'twarz/*.png',L+'*.png',P+'zdj4/**/*.png'):
    F.update({os.path.basename(x):x for x in glob.glob(g,recursive=True) if 'moj-' not in x})
F.update({os.path.basename(x):x for x in glob.glob(P+'zdj5/**/moj-*.png',recursive=True)})
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
K=[('1,zwykle','1: wzór, jak dziś','white'),('0.7,zwykle','0,7 zwykle: przed','white'),('0.85,skala','0,85 skala: PROPONOWANE','#8f8'),('0.7,skala','0,7 skala: KOMPROMIS','#fd6'),('0.6,skala','0,6 skala: ODRADZANE','#f88')]
W=318
def sheet(rows,out):
    hs=[round(W*c[3]/c[2]) for *_,c in rows]
    o=Image.new('RGB',(W*5+8,26+sum(h+28 for h in hs)),'#101014'); d=ImageDraw.Draw(o); y=26
    for i,(_,t,col) in enumerate(K): d.text((i*(W+2)+4,3),t,font=f,fill=col)
    for (t,k,n,c),h in zip(rows,hs):
        d.text((4,y+2),t,font=f,fill='#9fd'); y+=24
        for i,(v,*_) in enumerate(K):
            p=F.get(f'{k}-{n}-{v}.png')
            if not p: d.text((i*(W+2)+4,y+20),'bez zdjęcia',font=f,fill='#888'); print('brak',k,n,v); continue
            a=Image.open(p).convert('RGB').crop((c[0],c[1],c[0]+c[2],c[1]+c[3]))
            o.paste(a.resize((W,h),Image.LANCZOS),(i*(W+2),y))
        y+=h+4
    o.save(out); print(out,o.size)
H,LO,M='telefon-high','telefon-low','moj-high'
B=[('dalekie szyldy na deptaku','deptak',(1385,440,160,100)),('ławka','deptak',(525,665,160,90)),('kable i lampiony','deptak',(1060,390,160,90)),('DZIEDZINIEC SMAKU, Rynek nocą w deszczu','rynek',(750,440,160,100)),('twarz Seki z 3 m','twarz',(1108,440,130,110))]
S=615/1080
own=lambda c:(round(916.5+(c[0]-1200)*S),round(c[1]*S),round(c[2]*S),round(c[3]*S))
if __name__=='__main__':
    full=(0,0,2400,1080)
    sheet([('high, 756 linii: '+t,H,n,c) for t,n,c in B]+[('high, 615 linii jak na telefonie użytkownika: '+t,M,n,own(c)) for t,n,c in (B[0],B[3],B[4])]+[('low, 425 linii: '+t,LO,n,c) for t,n,c in (B[0],B[3],B[4])],P+'ark2.png')
    sheet([('high: '+t,H,n,full) for t,n in (('deptak nocą','deptak'),('Rynek nocą w deszczu','rynek'),('Rynek w południe','poludnie'),('jazda nocą','jazda'),('twarz Seki z 3 m','twarz'))]
      +[('low: '+t,LO,n,full) for t,n in (('deptak nocą','deptak'),('Rynek nocą w deszczu','rynek'),('Rynek w południe','poludnie'),('twarz Seki z 3 m','twarz'))],P+'ark1.png')
