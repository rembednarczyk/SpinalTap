"""Arkusz domknięcia: wzór | przyjęty | po poprawkach, te same kadry."""
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/';N=S+'graffiti-zdj10/po/';P=S+'graffiti-zdj8/po/';M=S+'graf-oc3/moje/'
F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
w,h=760,428
R=[('remur_akira10','REMUR i Akira, 9,5 m, noc'),('remur4','REMUR, 4,8 m, noc'),('nana4','NANA, 4 m, noc'),('karp10','karp, 10 m, noc'),('karp23','karp, 23 m, noc'),('trasa_warstwy','ściana z warstwami przy trasie, noc'),('trasa_warstwy_b','druga ściana z warstwami, noc'),('warstwy_lampa','ściana przy szyldzie, noc'),('warstwy_targ','mur targu, noc'),('warstwy_kabel','KABEL, noc'),('zgrzyt','ZGRZYT, noc'),('karp_szczyt','drugi karp, noc')]
R=[(P+k+'.png',N+k+'.png',t) for k,t in R]
D=[('remur_akira10','REMUR i Akira'),('remur4','REMUR'),('nana4','NANA'),('karp10','karp 10 m'),('trasa_warstwy','ściana z warstwami'),('trasa_warstwy_b','druga ściana z warstwami'),('warstwy_lampa','ściana przy szyldzie'),('warstwy_targ','mur targu'),('zgrzyt','ZGRZYT')]
R+=[(P+'dzien-'+k+'.png',N+'dzien-'+k+'.png',t+', 13:00') for k,t in D]
R+=[(S+'graffiti-zdj9/po/dzien-karp_trasa.png',S+'graffiti-tri/po/dzien-karp_trasa.png','karp z trasy, 61 m, 13:00'),(M+'B-akira-brama-13.png',N+'dzien-akira_brama.png','rząd przy (300; 21), 13:00'),(M+'D-trasa-koi-13.png',N+'dzien-trasa_koi.png','trasa przy klinice, 13:00'),(M+'D-trasa-koi-22.png',N+'trasa_koi22.png','trasa przy klinice, noc bez deszczu'),(M+'A-remur-stary-13.png',N+'dzien-remur_stary.png','stary REMUR, 13:00'),(P+'tel-remur4.png',N+'tel-remur4.png','telefon, REMUR, noc'),(P+'full-remur.png',N+'full-remur.png','tylko look=full, noc')]
o=lambda p:Image.open(p).convert('RGB').resize((w,h),Image.LANCZOS)
W=Image.open(S+'graf-oc3/wz.png').convert('RGB');W=W.resize((w,round(W.height*w/W.width)),Image.LANCZOS)
H=len(R)*(h+26)+40
A=Image.new('RGB',(3*w,H),'#15151a');d=ImageDraw.Draw(A)
for i,t in enumerate(('WZÓR','PRZYJĘTY','PO POPRAWKACH')): d.text((i*w+8,8),t,font=F(20),fill='white')
A.paste(W,(0,40))
for n,(p,q,t) in enumerate(R):
  y=40+n*(h+26);d.text((w+6,y+4),t,font=F(15),fill='white');A.paste(o(p),(w,y+26));A.paste(o(q),(2*w,y+26))
A.save(S+'pm/graffiti/ark-koniec.png');print(A.size)
# do obejrzenia: same pary, po 5 rzędów
for k in range(0,len(R),5): A.crop((w,40+k*(h+26),3*w,min(H,40+(k+5)*(h+26)))).save(S+f'graffiti/kon-{k//5}.jpg',quality=88)
