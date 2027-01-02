from see import *
p,n=posed();turn=-45;w,h=300,300
right=raster.axes(turn,0)[0];mid=right*-.22+[0,1.06,0]
front,share=raster.shot(p,T,turn,mid,.09,(w,h),0);o=front>=0;k,s=front[o],share[o]
rp,rn=(np.einsum('nk,nkc->nc',s,v[T[k]]) for v in(P,N));rn/=np.linalg.norm(rn,axis=1)[:,None]
fr=bodylines.seen(rp,rn);lab=np.zeros(len(rp),int)
for i,(f_,pts) in enumerate(bodylines.PATCHES):
    u,v_,which=fr[f_];ins=which&(bodylines.within(u,v_,pts)>0);lab[ins]=i+1
    if ins.sum()>50: print(i,f_,ins.sum(),pts[:2])
far,l=bodylines.strips(rp);print('pasy',(far>0).sum(),'arm +' ,np.sign(rp[:,0]).mean(),'s',np.abs(rp[:,0]).min(),np.abs(rp[:,0]).max(),'pod',len(rp))
Image.fromarray(draw(turn,mid,.09,(300,300),way=1)).save('/root/wzor-seki/e14a2/t2.png')
