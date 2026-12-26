import sys,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
Y=np.array([.2126,.7152,.0722])
def raw(p):
    j=json.load(open(p+'.json')); w,h=j['w'],j['h']; return [np.frombuffer(open(p+e,'rb').read(),np.uint8).reshape(h,w,4)[::-1] for e in('.in.rgba','.out.rgba')]
img=lambda p:np.asarray(Image.open(p+'.png').convert('RGB')).astype(float)
RB=lambda a:a[:,0].sum()/a[:,2].sum()
for f in sys.argv[1:]:
    i,o=raw(f'out/{f}-z'); i0,_=raw(f'out/{f}-bez'); al=i[...,3].astype(int); ch=(i[...,:3]!=o[...,:3]).any(2); st=(al>=220)&(al<=226)
    A,B=img(f'out/{f}-bez'),img(f'out/{f}-z'); a,b=A@Y/255,B@Y/255; S=lambda n,m:f'{n} {int(m.sum())}/{int((m&ch).sum())}'
    # postacie także w scenie: farba w shaderach nie może ich ruszyć
    ds=(np.abs(i[...,:3].astype(int)-i0[...,:3]).max(2)>0); same=st&(i0[...,3]==i[...,3])
    print('==',f,'| px/zmienione:',S('postać',st),S('czyste253',al==253),S('mieszane',(al>25)&(al<220)|(al>226)&(al<252)),S('światło',al<=25),S('254',al==254),S('świat',al==255),'| postacie zmienione w samej scenie',int((ds&same).sum()),'| 253 w scenie',int((ds&(al==253)&(i0[...,3]==253)).sum()))
    ma,mb=[(q>.06)&(q<.12) for q in(a,b)]
    print('   cień<.12 %.1f -> %.1f%%  czerń<.04 %.1f -> %.1f%%  R/B %.2f -> %.2f'%(100*(a<.12).mean(),100*(b<.12).mean(),100*(a<.04).mean(),100*(b<.04).mean(),RB(A[ma]),RB(B[mb])))
    m0=st|nd.binary_opening(al==253,iterations=4) if any(x in f for x in('lawka','stolik')) else st
    m0=nd.binary_closing(m0,iterations=2); lab,n=nd.label(m0)
    for k in range(1,n+1):
        m=lab==k
        if m.sum()<60: continue
        ring=nd.binary_dilation(m,iterations=8)&~nd.binary_dilation(m0,iterations=3); e=m&nd.binary_dilation(~m,iterations=5); ys,xs=np.where(m)
        # odcinki obwodu: kontrast lokalny każdego piksela brzegu do tła obok; udział czytelnego obwodu
        w=lambda l:abs(l[m].mean()-l[ring].mean())/(l[m].mean()+l[ring].mean()+1e-6); we=lambda l:abs(l[e].mean()-l[ring].mean())/(l[e].mean()+l[ring].mean()+1e-6)
        h=lambda l,s:np.histogram(l[s],32,(0,.8))[0]/s.sum(); ov=lambda l:1-np.minimum(h(l,m),h(l,ring)).sum()
        c=lambda I:np.linalg.norm(I[m].mean(0)-I[ring].mean(0))/255
        print('   sylw. x%d y%d wys %d: całość %.3f -> %.3f  brzeg %.3f -> %.3f  rozdział %.3f -> %.3f  barwa %.3f -> %.3f  tło %.3f -> %.3f'%(xs.mean(),ys.mean(),np.ptp(ys)+1,w(a),w(b),we(a),we(b),ov(a),ov(b),c(A),c(B),a[ring].mean(),b[ring].mean()))
    fm=nd.binary_opening((al>=234)&(al<=237),iterations=1); lab,n=nd.label(nd.binary_closing(fm,iterations=2))
    for k in range(1,n+1):
        m=lab==k
        if m.sum()<150: continue
        ys,xs=np.where(m); ring=nd.binary_dilation(m,iterations=9)&~nd.binary_dilation(m,iterations=3)&(al>250)
        if ring.sum()<50: continue
        w=lambda l:abs(l[m].mean()-l[ring].mean())/(l[m].mean()+l[ring].mean()+1e-6); print('   drzwi x%d y%d wys %d px %d: %.3f -> %.3f'%(xs.mean(),ys.mean(),np.ptp(ys)+1,m.sum(),w(a),w(b)))
