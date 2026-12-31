from PIL import Image,ImageDraw
import numpy as np
O='fragment/ocena-a/';G='fragment/zdj1/po/';W='wizja/shots/pelna-moc-'
def crops(n,l,cols=2,cw=800):
    ims=[Image.open(f).convert('RGB').crop(b) for f,b in l]
    ims=[i.resize((cw,int(i.height*cw/i.width)),Image.LANCZOS) for i in ims]
    hs=[max(i.height for i in ims[r:r+cols]) for r in range(0,len(ims),cols)]
    c=Image.new('RGB',(cw*cols,sum(hs)));y=0
    for r in range(len(hs)):
        for j,i in enumerate(ims[r*cols:r*cols+cols]): c.paste(i,(j*cw,y))
        y+=hs[r]
    c.save(O+n)
crops('w1.png',[(W+'zdobienia.png',(550,80,1000,440)),(G+'zdobienia.png',(550,80,1000,440)),(W+'zdobienia.png',(550,420,1000,720)),(G+'zdobienia.png',(550,420,1000,720))])
crops('w2.png',[(W+'prog.png',(350,60,950,400)),(G+'prog.png',(350,60,950,400)),(W+'prog.png',(350,400,950,720)),(G+'prog.png',(350,400,950,720))])
crops('w3.png',[(W+'dachy.png',(300,400,900,720)),(G+'dachy.png',(300,400,900,720)),(W+'dachy.png',(850,60,1280,400)),(G+'dachy.png',(850,60,1280,400))])
crops('w4.png',[(W+'mega.png',(300,380,900,720)),(G+'mega.png',(300,380,900,720)),(W+'mega.png',(860,180,1280,480)),(G+'mega.png',(860,180,1280,480))])
crops('w5.png',[(G+'ulica-wsch.png',(430,220,860,500)),(G+'ulica-zach.png',(540,200,900,440)),(G+'ulica-wsch.png',(0,330,260,620)),(G+'koi.png',(700,360,1280,720)),(G+'dachy.png',(560,520,900,720)),(G+'portal.png',(100,0,300,270))])
# tel, ruch
a=[np.asarray(Image.open(G+f'ruch-{k}-{i}.png').convert('RGB')).astype(int) for k in ('ulica','klinika') for i in range(3)]
for x,y,n in((0,1,'u01'),(1,2,'u12'),(3,4,'k01'),(4,5,'k12')):
    d=abs(a[x]-a[y]).max(2); print(n,(d>40).mean()*100,(d>90).mean()*100)
    Image.fromarray(np.clip(d*2,0,255).astype('uint8')).save(O+'d-'+n+'.png')
def box(f,b):
    p=np.asarray(Image.open(f).convert('RGB').crop(b)).reshape(-1,3)/255; L=p@[.2126,.7152,.0722]
    return 'rgb %s L med %.2f p90 %.2f cv %.2f'%((np.median(p,0)*255).astype(int),np.median(L),np.quantile(L,.9),L.std()/L.mean())
for n,f,b in [('bruk zdob W',W+'zdobienia.png',(260,640,1000,715)),('bruk zdob G',G+'zdobienia.png',(280,640,1000,715)),('bruk prog W',W+'prog.png',(80,610,1200,715)),('bruk prog G',G+'prog.png',(80,610,1200,715)),('mgla mega W',W+'mega.png',(560,520,800,590)),('mgla mega G',G+'mega.png',(590,520,760,590)),('witr klin W',W+'zdobienia.png',(870,515,950,640)),('witr klin G',G+'zdobienia.png',(815,525,960,635)),('korona drz W',W+'zdobienia.png',(100,490,200,580)),('korona drz G',G+'zdobienia.png',(60,320,300,540)),('korona prog G',G+'prog.png',(830,170,1050,470)),('dachy dol W',W+'dachy.png',(0,520,640,715)),('dachy dol G',G+'dachy.png',(0,520,640,715)),('dachy srod W',W+'dachy.png',(0,500,1280,600)),('dachy srod G',G+'dachy.png',(0,500,1280,600)),('niebo W',W+'dachy.png',(900,20,1000,100)),('niebo G',G+'dachy.png',(700,60,800,150))]: print(n,box(f,b))
