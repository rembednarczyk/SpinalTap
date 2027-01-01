from PIL import Image
import numpy as np,os
S='/tmp/claude-0/s/999399459739/scratchpad/';O=os.path.dirname(os.path.abspath(__file__))+'/'
F=S+'pm/fbruk/';W=S+'wizja/shots/pelna-moc-';P=F+'zdj8/po/';B=F+'zdj1/przed/'
def cr(ps,box,out,cols=2,z=None,w=800):
    h=int(w*(box[3]-box[1])/(box[2]-box[0]));n=len(ps)
    c=Image.new('RGB',(w*cols,h*((n+cols-1)//cols)))
    for i,p in enumerate(ps): c.paste(Image.open(p).convert('RGB').crop(box).resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h))
    c.save(O+out)
cr([W+'mega.png',P+'mega.png',B+'mega.png',P+'w-mega.png'],(440,380,1000,720),'c1.png')
cr([W+'prog.png',P+'prog.png',B+'prog.png',P+'w-prog.png'],(0,540,1280,720),'c2.png',1,w=1600)
cr([W+'zdobienia.png',P+'zdobienia.png',B+'zdobienia.png',P+'klinika.png'],(0,540,1280,720),'c3.png',1,w=1600)
cr([B+'dzien-prog.png',P+'dzien-prog.png'],(640,360,1280,720),'c4.png')
cr([B+'tel-zdobienia.png',P+'tel-zdobienia.png',B+'tel-koi.png',P+'tel-koi.png'],(0,360,1280,720),'c5.png')
def L(p): return np.asarray(Image.open(p).convert('L'),float)/255
for n,a in(('zdob',W+'zdobienia.png'),('zdob po',P+'zdobienia.png'),('prog',W+'prog.png'),('prog po',P+'prog.png'),('prog przed',B+'prog.png'),('mega',W+'mega.png'),('mega po',P+'mega.png'),('mega przed',B+'mega.png')):
    l=L(a);b=l[620:] if 'zdob'!=n[:4] else l[650:]
    m=l[470:560,560:760]
    print(n,'L<.12 %.3f'%(l<.12).mean(),'bruk',np.round(np.percentile(b,[10,50,90]),2),'<.05 %.3f'%(b<.05).mean(),'koniec',np.round(np.percentile(m,[10,50,90]),2), np.asarray(Image.open(a).convert('RGB'))[470:560,560:760].mean((0,1)).round())
# film
for k in('przed','po'):
    f=np.stack([L(F+f'kl/{k}-{i:03d}.png') for i in range(90)]);f=f[:,200:]
    d2=np.abs(f[2:]-2*f[1:-1]+f[:-2]);d=np.abs(np.diff(f,axis=0))
    print(k,'2nd diff mean %.4f p99 %.3f >.15 %.4f'%(d2.mean(),np.percentile(d2,99),(d2>.15).mean()),'frame mean',np.round(d.mean((1,2))[::6],4),'max step',d.mean((1,2)).max(),d.mean((1,2)).argmax())
fr=[F+f'kl/{k}-{i:03d}.png' for i in(20,21,22,23) for k in('przed','po')]
cr(fr,(0,170,640,360),'f1.png')
cr([F+f'kl/{k}-{i:03d}.png' for i in(0,30,50,62,75,89) for k in('przed','po')],(0,0,640,360),'f2.png')
