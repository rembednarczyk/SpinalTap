from PIL import Image
import numpy as np, colorsys
B='/tmp/claude-0/s/999399459739/scratchpad/'
G=B+'fragment/zdj1/po/';W=B+'wizja/shots/'
def m(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(float); l=(a@[.2126,.7152,.0722])
    mx=a.max(2);mn=a.min(2);s=np.where(mx>0,(mx-mn)/np.maximum(mx,1),0)
    n=l.size
    return dict(sr=round(l.mean(),1),med=round(np.median(l),1),p90=round(np.percentile(l,90),1),c20=round((l<20).mean()*100,1),c40=round((l<40).mean()*100,1),j200=round((l>200).mean()*100,2),j150=round((l>150).mean()*100,2),nasyc=round(s.mean(),2),czern=round((mx<16).mean()*100,1))
for n in ['zdobienia','prog','dachy','mega']:
    print(n,'WIZJA',m(W+f'pelna-moc-{n}.png'));print(n,'GRA  ',m(G+n+'.png'))
for n in ['klinika','deptak']: print('szkic',n,m(W+f'mrok/{n}-szkic-mrok1.png'))
for n in ['klinika','portal','koi','ulica-wsch','ulica-zach','tel-zdobienia','tel-prog','tel-mega','farba-zdobienia','farba-prog','dzien-zdobienia','dzien-prog','dzien-ulica']: print(n,m(G+n+'.png'))
