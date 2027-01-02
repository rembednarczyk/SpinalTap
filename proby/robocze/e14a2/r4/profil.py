"""profil.py <orto dir>...: środek linii obrysu (mm od osi) i jej szerokość, wzór i gra, ten sam sposób."""
import sys;D=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'.')
import zloz,numpy as np;from PIL import Image
K=.001
def cut(o,i,x0,x1,y0,y1):
    w,h=round((x1-x0)/K),round((y1-y0)/K)
    if o is None: R=zloz.REF.resize((w,h),Image.BICUBIC,box=(zloz.CX[i]+x0/.0035,512-y1/.0035,zloz.CX[i]+x1/.0035,512-y0/.0035))
    else:
        s=zloz.K*1.04;c=640*i+320;f=o.height-.05*zloz.K;R=o.resize((w,h),Image.BICUBIC,box=(c+x0*s,f-y1*s,c+x1*s,f-y0*s))
    return np.asarray(R).astype(float)@[.3,.59,.11]
def brzeg(L,x0,way):
    """Pierwsza ciemna linia od strony tła: (środek, szerokość w mm przy połowie głębokości)."""
    out=[]
    for r in L:
        r=r if way>0 else r[::-1];bg=np.median(r[:12]);t=70
        k=np.flatnonzero(r<min(t+25,bg-50))
        if not len(k): out.append((np.nan,np.nan));continue
        a=k[0];b=a
        while b+1<len(r) and r[b+1]<95: b+=1
        m=r[a:b+1];c=a+np.argmin(m);half=(bg+m.min())/2
        u=c
        while u>0 and r[u]<half:u-=1
        v=c;hi=(150+m.min())/2
        while v<len(r)-1 and r[v]<hi:v+=1
        x=(u+v)/2;x=x if way>0 else len(r)-1-x
        out.append((x0*1000+x,v-u))
    return np.array(out)
if __name__=='__main__':
    O=[None]+[Image.open(zloz.W+f'orto-{d}/orto.png').convert('RGB') for d in D]
    for nm,i,x0,x1,way in (('bok tył',2,-.20,-.02,1),('bok przód',2,0.02,.16,-1),('ukos lewa',1,-.24,-.05,1),('ukos prawa',1,.03,.22,-1),('tył lewa',3,-.26,-.1,1)):
        print(nm);B=[brzeg(cut(o,i,x0,x1,.50,1.10),x0,way) for o in O]
        for y in np.arange(1.08,.50,-.02):
            j=slice(int((1.10-y-.005)/K),int((1.10-y+.005)/K));v=[np.nanmedian(b[j],0) for b in B]
            print('%.2f '%y,'  '.join('%6.0f(%2.0f)'%tuple(q) for q in v),' różnica','  '.join('%4.0f'%(q[0]-v[0][0]) for q in v[1:]))
