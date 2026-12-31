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
z='graffiti-zdj7/po/';d='graffiti/dzien/'
nag('WZÓR na tynku: REMUR, NANA i Akira w trzech wiekach, dalej postarzone napisy, tagi i dwa murale');rzad([('graffiti/wzory-c.png','ziarno, odpryski i spłowienie policzone tak jak w grze')])
nag('PRZED i PO, te same miejsca, 13:00: zabytkowe kamienice bez graffiti')
rzad([(d+k+'.png','przed: '+t) for k,t in(('mural-l27','Lubartowska 27'),('throwup-kp25','Krakowskie 25'),('wysoko-kp19','Krakowskie 19'))])
rzad([(z+'dzis-'+k+'.png','po: '+t) for k,t in(('mural-l27','Lubartowska 27'),('throwup-kp25','Krakowskie 25'),('wysoko-kp19','Krakowskie 19'))])
nag('PO, look=full,elewacje: po lewej noc w deszczu, po prawej 13:00')
def para(k,t): rzad([(z+k+'.png',t+', noc'),(z+'dzien-'+k+'.png',t+', 13:00')])
para('remur4','REMUR, ok. 4 m');para('remur10','REMUR, 10 m');para('nana4','NANA, ok. 4 m');para('nana_akira10','NANA i Akira, 10 m')
rzad([(z+'akira4.png','Akira, 4 m, noc'),(z+'remur30.png','REMUR, 20 m, noc'),(z+'nana30.png','NANA i Akira, 22 m, noc')])
para('zuraw','żuraw, 20 m');para('karp','karp, 23 m')
for k,t in(('warstwy1','ściana z kilku lat, 8 m'),('warstwy2','ściana z kilku lat, 8 m'),('warstwy3','ściana z kilku lat, 9 m'),('zgrzyt','stare napisy, 7 m'),('deptak','deptak, 7 m'),('jutro','targ, 14 m')): para(k,t)
nag('Telefon (quality=low) i pozostałe adresy, noc w deszczu')
rzad([(z+'tel-remur4.png','telefon, 4 m'),(z+'tel-nana_akira10.png','telefon, 10 m'),(z+'tel-warstwy1.png','telefon, 8 m')])
rzad([(z+'full-nana.png','tylko look=full'),(z+'bez-nana.png','bez parametru')])
A=Image.new('RGB',(W,sum(b.height for b in B)));y=0
for b in B: A.paste(b,(0,y));y+=b.height
A.save(S+'pm/graffiti/ark2.png');print(A.size)
h=A.height//2
for n in(0,1): A.crop((0,n*h,W,n*h+h)).resize((1100,round(h*1100/W))).save(S+f'graffiti/ark2-{n}.jpg',quality=88)
