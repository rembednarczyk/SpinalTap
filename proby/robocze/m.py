from PIL import Image, ImageDraw
import numpy as np
O='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/'
Z='pm/fokna/zdj3/'
W='wizja/shots/pelna-moc-'
def a(p): return np.asarray(Image.open(p).convert('RGB')).astype(float)/255
w=np.array([.2126,.7152,.0722])
def st(n,p,b):
  v=(a(p)@w)[b[1]:b[3],b[0]:b[2]].ravel(); c=np.median(a(p)[b[1]:b[3],b[0]:b[2]].reshape(-1,3),0)
  print(n,b,'p10 %.2f med %.2f p75 %.2f p90 %.2f'%tuple(np.percentile(v,[10,50,75,90])),'rgb',np.round(c,2))
for k in ['zdobienia','prog','mega']:
  for n,p in [('wizja',W+k+'.png'),('przed',Z+'przed/'+k+'.png'),('po',Z+'po/'+k+'.png')]:
    print(k,n,'mrok %.1f'%(100*((a(p)@w)<.12).mean()),'sr %.3f'%(a(p)@w).mean())
print('wizja')
z=W+'zdobienia.png';p=W+'prog.png'
st('okno',z,(872,318,928,398));st('okno2',z,(1042,340,1130,420));st('roz',z,(870,515,950,645));st('roz2',z,(764,520,822,640));st('siec',z,(1020,552,1175,660));st('koi okno zgasz',p,(520,390,555,438));st('pomar',p,(228,512,268,580));st('szyld',z,(750,435,945,492))
print('po')
Q=Z+'po/'
st('okno',Q+'zdobienia.png',(845,350,912,432));st('okno klin',Q+'klinika.png',(480,242,545,332));st('roz klin',Q+'klinika.png',(830,435,905,580));st('roz3',Q+'klinika.png',(948,435,1022,582));st('drzwi',Q+'klinika.png',(600,505,636,568));st('siec roz',Q+'siec.png',(385,350,440,535));st('siec ciepl',Q+'siec.png',(565,350,622,535));st('siec drzwi',Q+'siec.png',(748,350,888,420));st('ruszt ciepl',Q+'obr.png',(300,350,435,525));st('ruszt roz',Q+'obr.png',(485,360,558,515));st('setka',Q+'setka.png',(690,350,810,475));st('setka drzwi',Q+'setka.png',(556,355,660,400));st('buks',Q+'buks.png',(480,372,535,470));st('buks prog',Q+'prog.png',(97,492,127,540));st('buks prog2',Q+'prog.png',(292,495,320,540));st('szyld',Q+'klinika.png',(748,355,995,413));st('szyld lit',Q+'klinika.png',(806,370,932,398));st('ramen',Q+'klinika.png',(300,452,405,548));st('grodz',Q+'grodzka.png',(1020,190,1150,310))
def sheet(items,out,cols,wd,ht):
  im=Image.new('RGB',(cols*wd,((len(items)+cols-1)//cols)*(ht+16)));d=ImageDraw.Draw(im)
  for i,(n,p,b) in enumerate(items):
    c=Image.open(p).convert('RGB'); c=c.crop(b) if b else c
    s=min(wd/c.width,ht/c.height); c=c.resize((int(c.width*s),int(c.height*s)),Image.LANCZOS)
    x,y=(i%cols)*wd,(i//cols)*(ht+16); im.paste(c,(x,y+16)); d.text((x+3,y+2),n,fill='white')
  im.save(O+out)
sheet([(k,Q+k+'.png',None) for k in ['dzien-zdobienia','dzien-ulica','tel-zdobienia','tel-prog','full-zdobienia','full-prog']],'a.png',2,800,450)
b1=(560,420,980,660)
sheet([('wizja parter',z,(570,420,990,680)),('po parter',Q+'zdobienia.png',(550,440,970,660)),('wizja okna',z,(740,300,1160,540)),('po okna',Q+'zdobienia.png',(560,300,980,540)),('wizja prog okna',p,(360,370,640,530)),('po prog okna',Q+'prog.png',(360,330,640,490)),('wizja lombard',p,(60,460,350,620)),('po buks',Q+'prog.png',(60,460,350,620))],'b.png',2,800,460)
r=[('ruch%d %s'%(i,t),Z+f'{t}/ruch-ulica-{i}.png',(0,250,400,480)) for t in ['po','przed'] for i in range(3)]
sheet(r+[('usch',Q+'ulica-wsch.png',(0,0,640,720))],'c.png',3,533,310)
def roz(i,j,t):
  D=np.abs(a(Z+f'{t}/ruch-ulica-{i}.png')@w-a(Z+f'{t}/ruch-ulica-{j}.png')@w);print('ruch',t,i,j,'sr %.4f >.15 %.2f%% okna %.4f'%(D.mean(),100*(D>.15).mean(),D[120:450,150:400].mean()))
for t in['przed','po']: roz(0,1,t);roz(1,2,t)
