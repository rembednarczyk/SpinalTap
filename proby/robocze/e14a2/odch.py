"""Te same progi na wzorze i na obrazie gry: gdzie leży płat albo linia (mm od podłogi i od środka)."""
import sys;sys.argv=['x'];sys.path.insert(0,'.')
import zloz,numpy as np;from PIL import Image
from scipy import ndimage as nd
o=Image.open(zloz.W+'orto-pod-po/orto.png').convert('RGB')
def cut(i,x0,x1,y0,y1):
    w,h=round((x1-x0)*1000),round((y1-y0)*1000);R=zloz.REF.resize((w,h),Image.BICUBIC,box=(zloz.CX[i]+x0/.0035,512-y1/.0035,zloz.CX[i]+x1/.0035,512-y0/.0035))
    s=zloz.K*1.04;c=640*i+320;f=o.height-.05*zloz.K;return R,o.resize((w,h),Image.BICUBIC,box=(c+x0*s,f-y1*s,c+x1*s,f-y0*s))
E={'rzepka, płat':(0,-.105,-.05,.39,.475,.86),'pępek':(0,-.02,.02,.925,.985,.75),'kręgosłup pod paskiem':(3,-.02,.02,.935,1.075,.88),'ścięgno pod kolanem (wewn.)':(3,-.066,-.04,.42,.53,.88),'zgięcie pod kolanem':(3,-.092,-.066,.45,.475,.95),'łokieć z przodu':(0,-.26,-.19,1.02,1.09,.88),'łokieć z tyłu':(3,-.27,-.2,1.0,1.08,.88),'kostka z boku, płat':(2,-.085,-.015,.055,.14,.9),'bok talii z tyłu, płat':(3,.07,.105,.985,1.08,.88),'pacha z przodu, płat':(0,-.17,-.122,1.17,1.26,.9),'bark z boku, płat':(2,-.075,-.005,1.16,1.275,.93),'łokieć z boku, płat':(2,-.07,-.005,1.01,1.075,.9),'żebra w ukosie, płat':(1,-.105,-.03,.98,1.08,.88),'obojczyk':(0,.03,.06,1.265,1.305,.93)}
for n,(i,x0,x1,y0,y1,t) in E.items():
    r=[]
    for im in cut(i,x0,x1,y0,y1):
        a=np.asarray(im).astype(float);l=a@[.3,.59,.11];sk=np.percentile(l,80);m=(l<sk*t)&(a[...,0]>a[...,2]+8);m=nd.binary_opening(m,iterations=1) if 'płat' in n or 'łokieć' in n or 'kręg' in n else m
        L,k=nd.label(m)
        if not k: r.append(None);continue
        q=L==np.argmax(np.bincount(L.ravel())[1:])+1;ys,xs=np.nonzero(q);r.append([round(v) for v in(1000*x0+xs.min(),1000*x0+xs.max(),1000*y1-ys.max(),1000*y1-ys.min(),1000*x0+xs.mean(),1000*y1-ys.mean())])
    print(n,'| wzór x %s..%s y %s..%s śr %s,%s'%tuple(r[0]) if r[0] else n+' wzór brak','| jest x %s..%s y %s..%s śr %s,%s'%tuple(r[1]) if r[1] else 'jest brak')
