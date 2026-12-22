from PIL import Image,ImageDraw,ImageFont
import glob
F=lambda s,b=1:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
P='../../pm/elewacje/zrzuty/po6-'; BG=(20,18,28)
def L(n): return Image.open(n if '/' in n else 'kadry/%s.png'%n).convert('RGB')
def fit(i,w,h,kot=.5):
    r=max(w/i.width,h/i.height);i=i.resize((round(i.width*r),round(i.height*r)),Image.LANCZOS);x=(i.width-w)//2;y=round((i.height-h)*kot);return i.crop((x,y,x+w,y+h))
def cale(i,w,h):
    r=min(w/i.width,h/i.height);i=i.resize((round(i.width*r),round(i.height*r)),Image.LANCZOS);o=Image.new('RGB',(w,h),BG);o.paste(i,((w-i.width)//2,(h-i.height)//2));return o
class Ark:
    def __init__(s,W): s.W=W;s.w=[]
    def tytul(s,t,p='',r=30):
        i=Image.new('RGB',(s.W,r+(34 if p else 16)+14),BG);d=ImageDraw.Draw(i);d.text((14,10),t,font=F(r),fill=(255,235,205))
        if p:d.text((14,16+r),p,font=F(20,0),fill=(200,196,214))
        s.w.append(i)
    def rzad(s,l,h,pod=None,g=6):
        n=len(l);w=(s.W-g*(n+1))//n;i=Image.new('RGB',(s.W,h+g),BG);d=ImageDraw.Draw(i)
        for k,(o,t,*z) in enumerate(l):
            if o is None: continue
            q=z[0] if z else .5;im=cale(L(o),w,h) if q=='cale' else fit(L(o),w,h,q);x=g+k*(w+g);i.paste(im,(x,0))
            if t:
                f=F(19);b=d.textbbox((0,0),t,font=f);d.rectangle((x,0,x+b[2]+16,30),fill=(10,9,14));d.text((x+8,4),t,font=f,fill=(255,214,120) if t.startswith('PROJEKT') else (150,220,235) if t.startswith('WZ') else (225,225,230))
        s.w.append(i)
    def tekst(s,lin,r=20):
        i=Image.new('RGB',(s.W,len(lin)*(r+9)+14),BG);d=ImageDraw.Draw(i)
        for k,t in enumerate(lin):d.text((14,6+k*(r+9)),t,font=F(r,k==0),fill=(222,218,232))
        s.w.append(i)
    def zapis(s,n):
        H=sum(i.height for i in s.w);o=Image.new('RGB',(s.W,H),BG);y=0
        for i in s.w:o.paste(i,(0,y));y+=i.height
        o.save(n,optimize=True);print(n,o.size)
if __name__=='__main__':
    A=Ark(2400)
    A.tytul('Nadbudowy 2077, ark-1: dziewięć domów, dziś i projekt','DZIŚ = zrzut z gry. DZIŚ (szkic) i PROJEKT = proste bryły na tych samych obrysach. Drzew, szyldów i detalu elewacji w szkicu nie ma; światło ulicy jest w szkicu umowne.',38)
    A.tytul('1. Oczy gracza, noc: sześć warstw')
    A.rzad([(P+'22-prog.png','DZIŚ: Neon Koi'),('n-prog','PROJEKT: Akwedukt i Kapsuły'),('./wzor-uzytkownika.png','WZÓR użytkownika','cale')],448)
    A.rzad([('t-oczy-kl','DZIŚ (szkic): strona północna'),('n-oczy-kl','PROJEKT: Gołębnik, Warsztat, Arkada, Jarzmo'),('n-oczy-pd','PROJEKT: Kapsuły i Akwedukt')],448)
    from warstwy import LIN
    A.tekst(LIN)
    A.tytul('2. Pierzeja północna, noc (te same kamery co w grze)')
    A.rzad([(P+'22-pn-%d.png'%k,'DZIŚ') for k in (1,2,3)],448); A.rzad([('n-pn-%d'%k,'PROJEKT: '+t) for k,t in ((1,'Nawis'),(2,'Gołębnik, Warsztat, Arkada, Jarzmo'),(3,'Arkada, Jarzmo'))],448)
    A.tytul('3. Pierzeja południowa, noc')
    A.rzad([(P+'22-pd-%d.png'%k,'DZIŚ') for k in (1,2,3)],448); A.rzad([('n-pd-%d'%k,'PROJEKT: '+t) for k,t in ((1,'Arkada z tarasem, Wodociąg'),(2,'Kapsuły, Akwedukt'),(3,'Akwedukt'))],448)
    A.tytul('4. Całe wysokości, dzień i noc','Widok z daleka, bez kabli. Kamery z punktów 2 i 3 ucinają górę najwyższych domów, tu widać ją całą.')
    for a,b in (('pn-a','pn-b'),('pd-a','pd-b')):
        for d in ('','-d'):
            A.rzad([('t-'+a+d,'DZIŚ (szkic)',.18),('n-'+a+d,'PROJEKT',.18),('t-'+b+d,'DZIŚ (szkic)',.18),('n-'+b+d,'PROJEKT',.18)],276)
    A.tytul('5. Dzień, te same kamery co w grze')
    A.rzad([(P+'13-pn-2.png','DZIŚ'),(P+'13-pd-1.png','DZIŚ'),(P+'13-pd-2.png','DZIŚ')],448);A.rzad([('n-pn-2-13','PROJEKT'),('n-pd-1-13','PROJEKT'),('n-pd-2-13','PROJEKT')],448)
    A.tytul('6. Z góry')
    A.rzad([('t-gora-z-d','DZIŚ (szkic)'),('n-gora-z-d','PROJEKT')],660);A.rzad([('t-gora-z','DZIŚ (szkic)'),('n-gora-z','PROJEKT')],660);A.rzad([('t-gora-w','DZIŚ (szkic)'),('n-gora-w','PROJEKT')],660)
    A.rzad([(P+'22-dachy.png','DZIŚ: kadr dachów'),('n-dachy','PROJEKT: kadr dachów')],660)
    A.zapis('ark-1.png')
    N=[('w67499280','Nawis'),('w67499274','Gołębnik'),('w67499276','Warsztat'),('w67499277','Arkada z oranżerią'),('w67499278','Jarzmo'),('w66330644','Akwedukt'),('w66330638','Kapsuły'),('w67498760','Wodociąg'),('r1156579','Arkada z tarasem')]
    B=Ark(2400);B.tytul('Nadbudowy 2077, ark-2: typy, sylwetki, poziomy szczegółu','',36)
    for z in (N[:5],N[5:]):
        B.rzad([('typ-'+i,t) for i,t in z]+[(None,'')]*(5-len(z)),436);B.rzad([('typn-'+i,t+', noc') for i,t in z]+[(None,'')]*(5-len(z)),436)
    for d in ('50','20'):
        B.tytul('Sylwetki z %s m: u góry dziś, na dole projekt'%d)
        B.rzad([('st%s-%s'%(d,i),'') for i,_ in N],260);B.rzad([('sn%s-%s'%(d,i),t.split()[0] if k!=8 else 'Taras') for k,(i,t) in enumerate(N)],260)
    B.tytul('Poziomy szczegółu: blisko, telefon, daleko')
    for p in ('typ-','tel-typ-','dal-typ-'):B.rzad([(p+i,t+{'typ-':', blisko','tel-typ-':', telefon','dal-typ-':', daleko'}[p]) for i,t in (N[0],N[3],N[5],N[7])],400)
    B.zapis('ark-2.png')
