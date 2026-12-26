import sys; sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2")
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from an import load
L=lambda n:(np.asarray(Image.open(n).convert('RGB')).astype(float)@np.array([.2126,.7152,.0722]))/255
RB=lambda a:a[...,0].sum()/a[...,2].sum()
for f in sys.argv[1:]:
    j,i,o=load('out/po-'+f); al=i[...,3]; p,q=L(f'out/przed-{f}.png'),L(f'out/po-{f}.png')
    A,B=[np.asarray(Image.open(f'out/{w}-{f}.png').convert('RGB')).astype(float) for w in('przed','po')]
    ma,mb=(p>.06)&(p<.12),(q>.06)&(q<.12)
    print('==',f,'cień<.12 %.1f -> %.1f%%'%(100*(p<.12).mean(),100*(q<.12).mean()),'czerń<.04 %.1f -> %.1f%%'%(100*(p<.04).mean(),100*(q<.04).mean()),'R/B cienia %.2f -> %.2f'%(RB(A[ma]),RB(B[mb])))
    ch=((al>=220)&(al<=226))
    if f in('lawka','stolik','low'): ch|=nd.binary_opening(al==253,iterations=5)
    lab,n=nd.label(ch)
    for k in range(1,n+1):
        m=lab==k
        if m.sum()<120: continue
        ring=nd.binary_dilation(m,iterations=9)&~nd.binary_dilation(ch,iterations=3)
        e=m&nd.binary_dilation(~m,iterations=6)
        # postać ta sama w obu wersjach? różnica wnętrza
        inn=nd.binary_erosion(m,iterations=3); d=np.abs(A-B).max(2)[inn]
        w=lambda l:(abs(l[e].mean()-l[ring].mean()))/(l[e].mean()+l[ring].mean()+1e-6)
        # rozkład: 1 - wspólna część histogramów postaci i tła (jasność)
        def ov(l):
            h=lambda s:np.histogram(l[s],32,(0,.8))[0]/s.sum()
            return 1-np.minimum(h(e),h(ring)).sum()
        ys,xs=np.where(m); c=lambda I:np.linalg.norm(I[e].mean(0)-I[ring].mean(0))/255
        print('  sylwetka wys.%d px @%d,%d  kontrast %.3f -> %.3f (%+.1f%%)  rozdz. %.3f -> %.3f  barwa %.3f -> %.3f | tło %.3f -> %.3f | wnętrze zm. mediana %.0f'%(np.ptp(ys)+1,xs.mean(),ys.mean(),w(p),w(q),100*(w(q)/w(p)-1),ov(p),ov(q),c(A),c(B),p[ring].mean(),q[ring].mean(),np.median(d) if d.size else -1))
