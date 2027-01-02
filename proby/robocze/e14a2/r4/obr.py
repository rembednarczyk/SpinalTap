"""Obrys: najciemniejszy piksel i szerokość w pikselach obrazu orto (surowe px) w wierszach nogi i ręki, trzy pliki."""
import sys;D=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'.')
import zloz,numpy as np;from PIL import Image
K=zloz.K*1.04
for nm,i,x0,x1,w in(('przód udo L',0,-.20,-.10,1),('bok udo tył',2,-.14,-.04,1),('bok udo przód',2,.04,.14,-1),('tył udo',3,-.22,-.10,1),('ukos udo P',1,.07,.19,-1)):
    for y in(.72,.66,.60,.54):
        s=''
        for d in D:
            o=np.asarray(Image.open(zloz.W+f'orto-{d}/orto.png').convert('L')).astype(int);f=o.shape[0]-.05*zloz.K;c=640*i+320
            r=o[round(f-y*K),round(c+x0*K):round(c+x1*K)];r=r if w>0 else r[::-1]
            k=np.argmax(np.abs(np.diff(r))>12);s+=f' | {d}: '+' '.join('%3d'%v for v in r[max(0,k-1):k+8])
        print(nm,y,s)
