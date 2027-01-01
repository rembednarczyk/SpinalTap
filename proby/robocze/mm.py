# miary z uwag: python3 -I mm.py katalog...
import sys,os,numpy as np
from PIL import Image
q=np.quantile
def I(f): return np.asarray(Image.open(f).convert('RGB'))/255.
lum=lambda a:a@np.array([.2126,.7152,.0722])
def top(a):
    l=lum(a); return (a[l>=q(l,.95)].mean(0)*255).round().astype(int)
def sat(a): return float(np.median((a.max(-1)-a.min(-1))/np.maximum(a.max(-1),1e-3)))
B=[('akwarium prog','prog',(360,640,790,718)),('prog bruk','prog',(80,610,1200,715)),('prog prawo','prog',(860,600,1230,715)),('zdob bruk','zdobienia',(280,640,1000,715)),('klinika dol','klinika',(160,600,1120,715)),('klinika lewy','klinika',(160,620,560,715)),('wsch srodek','ulica-wsch',(400,560,900,720)),('mega mgla','mega',(590,520,760,590)),('mega bruk','mega',(300,600,900,720)),('tel zdob koniec','tel-zdobienia',(0,430,200,560))]
for k in sys.argv[1:]:
    print('==',k)
    for n,f,(x0,y0,x1,y1) in B:
        p=f'{k}/{f}.png'
        if not os.path.exists(p): continue
        a=I(p)[y0:y1,x0:x1];l=lum(a)
        print('%-16s L p10 %.2f p50 %.2f p90 %.2f <.05 %.1f%% top5 %s med RGB %s nas %.2f'%(n,q(l,.1),q(l,.5),q(l,.9),(l<.05).mean()*100,top(a),(np.median(a.reshape(-1,3),0)*255).round().astype(int),sat(a)))
