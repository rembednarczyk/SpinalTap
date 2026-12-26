from sim import *
def tiles(a,t=24):
    l=a@L7; h,w=l.shape; q=l[:h//t*t,:w//t*t].reshape(h//t,t,w//t,t).swapaxes(1,2).reshape(h//t,w//t,-1); return q
for n,b in (('zdobienia',(26,2,53,16)),('m0',(18,0,53,15)),('prog',(8,8,32,14))):
    p,_=load('out/r1-'+n); i,o=load('out/r7-'+n); al=tiles(np.repeat((p[...,3:4]==255)*1.,3,2)).min(-1)
    P=tiles(p[...,:3]/255.); O=tiles(o[...,:3]/255.); m=(al>.99)&(P.mean(-1)>.03)
    x0,y0,x1,y1=b; k=np.zeros(m.shape,bool); k[y0:y1,x0:x1]=1; m&=k
    d=P.std(-1)/P.mean(-1); s=m&(d<np.percentile(d[m],35))
    print(n,'gładkie kafle',s.sum(),'przed %.3f po %.3f'%(np.median(d[s]),np.median((O.std(-1)/O.mean(-1))[s])))
from scipy.ndimage import label,maximum_filter
for n in ('m0','zdobienia','rynek','mega'):
    p,_=load('out/r1-'+n); i,o=load('out/r7-'+n); al=i[...,3]; fig=(al>=219)&(al<=227)&(p[...,3]==al); lb,c=label(maximum_filter(fig,3))
    for q in range(1,c+1):
        f=(lb==q)&fig
        if f.sum()<250: continue
        dil=lambda m,k: maximum_filter(m,k); ring=dil(f,17)&~dil(fig,3)&(al==255); e=f&dil(~f,9); w=lambda a:(lambda l:abs(l[e].mean()-l[ring].mean())/(l[e].mean()+l[ring].mean()))(a[...,:3]/255.@L7)
        y,x=np.argwhere(f).mean(0); print(n,int(x),int(y),f.sum(),'%.3f -> %.3f'%(w(p),w(o)),'tło',(p[...,:3]/255.@L7)[ring].mean().round(3),(o[...,:3]/255.@L7)[ring].mean().round(3))
