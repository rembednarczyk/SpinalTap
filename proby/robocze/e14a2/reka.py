from lib import *
f,(kind,p,n,j,w,t,uv)=stan()
q=f.part('Body_00_SKIN');im=q.image.convert('RGB');print(im.size,q.image.size)
im.resize((1024,1024)).save('/root/wzor-seki/e14a2/s-skora.png')
own=uv[:,0,0]>5
c=over.Canvas(q);m=(abs(c.p[:,0])>.36);print('dłonie kolor',np.percentile(c.colour[m],[1,10,50,90,99],axis=0))
u=(uv[own]%1);print('tri z pudeł paznokci',((u.mean(1)[:,1]>.79)).sum(),own.sum())
d=over.Canvas(q);print('zakres x skóry rysowanej',q.p[:,0].min(),np.unique(np.round(abs(q.p[:,0]),1)))
