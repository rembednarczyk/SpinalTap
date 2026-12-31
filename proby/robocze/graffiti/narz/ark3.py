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
import sys
Z=sys.argv[1] if len(sys.argv)>1 else 'graffiti-zdj8'
z=Z+'/po/';d='graffiti/dzien/';G2=S+'graffiti/'
# wzornik: wzory-c bez starego kwadratowego karpia, nowy karp, nowe zamalowania, cały atlas na tynku
c=Image.open(G2+'wzory-c.png').convert('RGB');c.paste((20,20,24),(274,1062,708,1495));zu=c.crop((708,1062,1240,1495));c=c.crop((0,0,1500,1062))
k=Image.open(G2+'karp-dlugi.png').convert('RGB');q=Image.open(G2+'zam.png').convert('RGB')
w=Image.new('RGB',(1500,2+440),(20,20,24));h=430
for i,x in((zu,0),(k,538)): i=i.resize((round(i.width*(h if i is zu else 215)/i.height),h if i is zu else 215));w.paste(i,(x,4))
q=q.resize((round(q.width*h/q.height),h));w.paste(q,(1500-q.width,4));c2=Image.new('RGB',(1500,1062+442));c2.paste(c,(0,0));c2.paste(w,(0,1062));c2.save(G2+'wzory-d.png')
a=Image.open('/home/user/SpinalTap/.claude/worktrees/graffiti/'+'packages/app/public/textures/graffiti.webp').convert('RGBA');t=Image.new('RGBA',a.size,'#6f625c');t.alpha_composite(a);t=t.convert('RGB');n=t.width;p=t.height//2
b=Image.new('RGB',(2*n,p));b.paste(t.crop((0,0,n,p)),(0,0));b.paste(t.crop((0,p,n,2*p)),(n,0));b.save(G2+'atlas-tynk.png')
nag('WZÓR na tynku: REMUR, NANA i Akira w trzech wiekach, postarzone napisy, tagi, żuraw, karp w poziomie, nowe zamalowania');rzad([('graffiti/wzory-d.png','ziarno, odpryski i spłowienie policzone tak jak w grze')])
nag('WZÓR: cały atlas, 36 własnych malunków');rzad([('graffiti/atlas-tynk.png','atlas.webp na barwie tynku')])
nag('PRZED i PO, te same miejsca, 13:00: zabytkowe kamienice bez graffiti')
M=(('mural-l27','Lubartowska 27'),('throwup-kp25','Krakowskie 25'),('wysoko-kp19','Krakowskie 19'))
rzad([(d+k+'.png','przed: '+t) for k,t in M]);rzad([(z+'dzis-'+k+'.png','po: '+t) for k,t in M])
nag('PO, look=full,elewacje: po lewej noc w deszczu, po prawej 13:00')
def para(k,t): rzad([(z+k+'.png',t+', noc'),(z+'dzien-'+k+'.png',t+', 13:00')])
para('remur_akira10','REMUR i Akira przy trasie zadań (13 m od niej), 9,5 m');para('remur4','REMUR, 4,8 m');para('nana4','NANA przy trasie, przy klinice, 4 m');para('nana10','NANA, 10 m')
para('karp10','KARP 7 m, 10 m');para('karp23','karp, 23 m');Q=z;z='graffiti-zdj9/po/';para('karp_trasa','karp z trasy zadań, 61 m');para('karp_trasa_blizej','to samo miejsce, zbliżenie kamery');z=Q
rzad([(z+'akira4.png','Akira, 4 m, noc'),(z+'remur20.png','REMUR, 16 m, noc'),(z+'trasa_warstwy15.png','ściana z warstwami przy trasie, 14 m, noc')])
para('trasa_warstwy','ściana z warstwami przy trasie, 7,5 m');para('trasa_warstwy_b','druga ściana z warstwami przy trasie, 7 m');para('warstwy_lampa','ściana z warstwami przy szyldzie, 8 m')
for k,t in(('warstwy_targ','mur targu, 8 m'),('warstwy_kabel','KABEL cały, 8 m'),('zgrzyt','ZGRZYT cały, 7 m'),('deptak','deptak, dawny rząd trzech naklejek, 7 m'),('deptak2','deptak, 6 m'),('karp_szczyt','drugi karp, 9,5 m szerokości, z 14 m'),('zuraw','żuraw, 20 m'),('zuraw_maly','drugi żuraw, 15 m'),('jutro','JUTRO, 12 m')): para(k,t)
z='graffiti-zdj9/po/';para('gzyms25','GZYMS, 24 m');z=Q
rzad([(z+'dzien-mgielka.png','mgiełka w odcieniu farby, 4 m, 13:00'),(z+'dzien-koziolek.png','koziołek, 3 m, 13:00'),(z+'nabrzeze.png','nabrzeże, 4 m, noc')])
nag('Telefon (quality=low) i pozostałe adresy')
rzad([(z+'tel-remur4.png','telefon, 4,5 m, noc'),(z+'tel-karp10.png','telefon, karp, 10 m, noc')]);rzad([(z+'tel-dzien-karp.png','telefon, karp, 10 m, 13:00'),(z+'tel-trasa_warstwy.png','telefon, 7,5 m, noc')])
rzad([(z+'full-remur.png','tylko look=full, noc'),(z+'bez-remur.png','bez parametru, noc')])
A=Image.new('RGB',(W,sum(b.height for b in B)));y=0
for b in B: A.paste(b,(0,y));y+=b.height
A.save(S+'pm/graffiti/ark3.png');print(A.size)
h=A.height//2
h=A.height//3
for n in(0,1,2): A.crop((0,n*h,W,n*h+h)).resize((1100,round(h*1100/W))).save(S+f'graffiti/ark3-{n}.jpg',quality=88)
