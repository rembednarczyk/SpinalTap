from lib import *
f,(kind,p,n,j,w,t,uv)=stan()
for k in ('Index','Middle','Ring','Little','Thumb'):
    for i in (1,2,3):print(k,i,f.where(f'R_{k}{i}').round(4))
q=p[(p[:,0]>0)&(p[:,1]<.07)&(p[:,2]<-.085)]
for a in np.arange(.036,.116,.004):
    m=abs(q[:,0]-a)<.003
    if m.any(): print('x %.3f min z %.4f  y maks %.4f'%(a,q[m,2].min(),q[m,1].max()))
u=(uv%1)*1024;c=u.mean(1)
def box(a,b): return ((c[:,0]>a)&(c[:,0]<b)|(c[:,0]>1024-b)&(c[:,0]<1024-a))&(c[:,1]>808)
for nm,(a,b) in dict(palce=(320,350),stopy=(354,382)).items():
    m=box(a,b);g=p[t[m]].mean(1);g=g[g[:,0]>0];print(nm,m.sum());
    from scipy.cluster.hierarchy import fcluster,linkage
    l=fcluster(linkage(g,'single'),.006,'distance')
    for i in np.unique(l):
        r=g[l==i];print('  ',len(r),r.min(0).round(4),r.max(0).round(4))
