from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/';W=1600
F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
B=[]
def nag(t):
  i=Image.new('RGB',(W,40),'#2a2a30');ImageDraw.Draw(i).text((10,8),t,font=F(20),fill='white');B.append(i)
def rzad(l):
  w=W//len(l);c=[]
  for p,t in l:
    i=Image.open(S+p).convert('RGB');h=round(i.height*w/i.width);i=i.resize((w,h),Image.LANCZOS)
    k=Image.new('RGB',(w,h+24),'#111');k.paste(i,(0,24));ImageDraw.Draw(k).text((6,3),t,font=F(14),fill='white');c.append(k)
  r=Image.new('RGB',(W,max(k.height for k in c)))
  for n,k in enumerate(c): r.paste(k,(n*w,0))
  B.append(r)
z3='graffiti-zdj3/po/';z4='graffiti-zdj4/po/';z5='graffiti-zdj5/po/';d='graffiti/dzien/'
nag('WZÓR: świeże, spłowiałe, stare');rzad([('graffiti/wzory3.png','REMUR, NANA, アキラ na tynku'.replace('アキラ','Akira'))])
nag('PRZED i PO, te same miejsca, 13:00: zabytkowe kamienice bez graffiti')
rzad([(d+'mural-l27.png','przed: Lubartowska 27'),(d+'throwup-kp25.png','przed: Krakowskie 25'),(d+'wysoko-kp19.png','przed: Krakowskie 19')])
rzad([(z3+'dzis-mural-l27.png','po: Lubartowska 27'),(z3+'dzis-throwup-kp25.png','po: Krakowskie 25'),(z3+'dzis-wysoko-kp19.png','po: Krakowskie 19')])
nag('PO, noc w deszczu, look=full,elewacje')
rzad([(z3+'remur3.png','REMUR, ok. 4 m'),(z3+'remur10.png','REMUR, 10 m')])
rzad([(z3+'nana3.png','NANA, ok. 4 m'),(z3+'nana10.png','NANA, 10 m')])
rzad([(z3+'akira3.png','Akira, 4 m'),(z3+'akira10.png','Akira, 10 m')])
rzad([(z5+'remur30.png','REMUR, 30 m'),(z3+'swieci.png','wąż Hebi, farba świecąca'),(z3+'zuraw.png','żuraw na szczycie')])
rzad([(z3+'tagi.png','tag Akira, farba świecąca'),(z3+'sciana.png','ściana z kilku lat'),(z3+'karp.png','karp na szczycie')])
nag('PO, 13:00, look=full,elewacje')
rzad([(z3+'dzien-remur3.png','REMUR, ok. 4 m'),(z3+'dzien-akira3.png','Akira, 4 m')])
rzad([(z3+'dzien-remur10.png','REMUR, 10 m'),(z3+'dzien-nana10.png','NANA, 10 m'),(z5+'dzien-remur30.png','REMUR, 30 m')])
rzad([(z3+'dzien-zuraw.png','żuraw'),(z3+'dzien-karp.png','karp'),(z3+'dzien-zgrzyt.png','ZGRZYT i wąż Hebi')])
rzad([(z4+'stara_nana.png','stara NANA'),(z4+'stary_akira.png','stary Akira'),(z4+'stary_bzik.png','stary BZIK')])
nag('Telefon i pozostałe adresy, noc w deszczu')
rzad([(z3+'tel-nana10.png','telefon, quality=low'),(z3+'tel-remur3.png','telefon, quality=low')])
rzad([(z3+'full-nana10.png','tylko look=full'),(z3+'bez-nana10.png','bez parametru')])
A=Image.new('RGB',(W,sum(b.height for b in B)));y=0
for b in B: A.paste(b,(0,y));y+=b.height
A.save(S+'pm/graffiti/ark1.png');A.resize((900,round(A.height*900/W))).save(S+'graffiti/ark1-m.jpg');print(A.size)
