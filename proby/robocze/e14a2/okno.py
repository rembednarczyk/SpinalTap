"""okno.py <wyjście> <katalog orto> i,x0,x1,y0,y1[,px/m] ... : wzór nad grą, ta sama skala, siatka w metrach"""
import sys;a=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'.')
import zloz;from PIL import Image,ImageDraw
W=zloz.W;dirs=a[1].split(',');O=[Image.open(W+f'orto-{d}/orto.png').convert('RGB') for d in dirs]
P=300;s=zloz.K*1.04;col=[]
for q in a[2:]:
    v=[float(t) for t in q.split(',')];i=int(v[0]);x0,x1,y0,y1=v[1:5];k=v[5] if len(v)>5 else 2000
    z=(round((x1-x0)*k),round((y1-y0)*k));cells=[zloz.REF.resize(z,Image.LANCZOS,box=(zloz.CX[i]+x0/.0035,512-y1/.0035,zloz.CX[i]+x1/.0035,512-y0/.0035))]
    for o in O:
        g=Image.new('RGB',(o.width+2*P,o.height+2*P));g.paste(o,(P,P));c=640*i+320+P;f=P+o.height-.05*zloz.K
        cells.append(g.resize(z,Image.LANCZOS,box=(c+x0*s,f-y1*s,c+x1*s,f-y0*s)))
    col.append(cells)
w=sum(c[0].width+6 for c in col);h=max(c[0].height for c in col)+6
g=Image.new('RGB',(w,h*(1+len(O))));x=0
for c in col:
    for r,im in enumerate(c): g.paste(im,(x,r*h))
    x+=c[0].width+6
g.save(W+a[0]);print(g.size)
