exec(open(__file__.replace('e.py','b.py')).read().split("cr([W+'mega")[0])
def ms(items,out,w=800,h=450,cols=2):
    c=Image.new('RGB',(w*cols,h*((len(items)+cols-1)//cols)))
    for i,(p,x,y,s) in enumerate(items):
        m=Image.open(p).convert('RGB').crop((x,y,x+int(w/s),y+int(h/s))).resize((w,h),Image.LANCZOS);c.paste(m,(i%cols*w,i//cols*h))
    c.save(O+out)
w=O+'wl/'
ms([(W+'mega.png',480,420,2.5),(P+'mega.png',480,440,2.5),(w+'para16-22.png',520,290,3),(w+'koniec-22.png',520,290,3),(w+'wstecz-22.png',380,290,2.5),(w+'srodek-22.png',0,420,1.8),(w+'klinbok-22.png',100,420,1.8),(w+'marsz-22.png',300,350,1.8)],'w2.png')
def L(p): return np.asarray(Image.open(p).convert('L'),float)/255
import numpy as np
def boxb(a,k=5):
    from scipy.ndimage import uniform_filter
    return uniform_filter(a,(0,k,k))
for k in('przed','po'):
    f=np.stack([L(F+f'kl/{k}-{i:03d}.png') for i in range(90)])[:,215:]
    d2=np.abs(f[2:]-2*f[1:-1]+f[:-2]); b=boxb(f); e=np.abs(b[2:]-2*b[1:-1]+b[:-2])
    print(k,'ground raw %.4f smooth %.4f p99 %.3f'%(d2.mean(),e.mean(),np.percentile(e,99)),'worst frames',np.argsort(-e.mean((1,2)))[:5]+1,np.sort(-e.mean((1,2)))[:5])
ms([(F+f'kl/{k}-{i:03d}.png',100,140,2) for i in(61,62,63,64) for k in('przed','po')],'w3.png')
