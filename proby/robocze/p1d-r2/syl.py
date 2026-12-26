from sim import *
from scipy.ndimage import label,maximum_filter as D
for b in ('r6','r7'):
  for n in ('m0','zdobienia','rynek','mega'):
    try: p,_=load('out/r1-'+n); i,o=load(f'out/{b}-'+n)
    except Exception as e: print(b,n,e); continue
    fp=(p[...,3]>=219)&(p[...,3]<=227); fo=(o[...,3]>=0)&(i[...,3]>=219)&(i[...,3]<=227)
    lb,c=label(D(fp,3)); L=lambda a:a[...,:3]/255.@L7
    for q in range(1,c+1):
        f=(lb==q)&fp
        if f.sum()<250: continue
        near=D(f,41); g=fo&near
        def m(a,f,fig,al): r=D(f,17)&~D(fig,3)&(al==255); e=f&D(~f,9); E,R=L(a)[e].mean(),L(a)[r].mean(); return E,R,abs(E-R)/(E+R)
        A=m(p,f,fp,p[...,3]); B=m(o,g,fo,i[...,3]); I=m(i,g,fo,i[...,3]); y,x=np.argwhere(f).mean(0)
        print(b,n,int(x),int(y),'wspólne %.2f'%((f&g).sum()/f.sum()),'brzeg %.3f %.3f tło %.3f %.3f'%(A[0],B[0],A[1],B[1]),'kontrast P1b %.3f, z malunkiem przed pędzlem %.3f, po %.3f'%(A[2],I[2],B[2]))
print('ta sama sylwetka (P1b) na obu tłach, wspólny pierścień')
for n in ('m0','zdobienia','rynek','mega'):
    p,_=load('out/r1-'+n); i,o=load('out/r7-'+n)
    fp=(p[...,3]>=219)&(p[...,3]<=227); fo=(i[...,3]>=219)&(i[...,3]<=227); lb,c=label(D(fp,3)); L=lambda a:a[...,:3]/255.@L7
    for q in range(1,c+1):
        f=(lb==q)&fp
        if f.sum()<250: continue
        u=f|(fo&D(f,41)); r=D(u,17)&~D(fp|fo,3)&(p[...,3]==255)&(i[...,3]>=252); e=f&D(~f,9)
        E=L(p)[e].mean(); k=lambda a:abs(E-L(a)[r].mean())/(E+L(a)[r].mean()); y,x=np.argwhere(f).mean(0)
        # miejscowo: mediana różnicy piksel brzegu - najbliższe tło, w 8 pasach wysokości
        def loc(a):
            v=[]; ys=np.argwhere(f)[:,0]
            for yy in np.array_split(np.arange(ys.min(),ys.max()+1),8):
                m=np.zeros(f.shape,bool); m[yy]=1
                if (e&m).sum()>5 and (r&m).sum()>5: A,B=L(p)[e&m].mean(),L(a)[r&m].mean(); v.append(abs(A-B)/(A+B))
            return np.mean(v)
        print(n,int(x),int(y),'%.3f -> %.3f'%(k(p),k(o)),'w pasach %.3f -> %.3f'%(loc(p),loc(o)))
