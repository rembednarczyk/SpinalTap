import json,sys; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc,raster
f,c,i,turn=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
b=gc.Ubrany(wz.O+f+'.vrm'); q=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))[c][i]; belt=json.load(open(wz.O+f+'.json'))['pasek_m']
p,flip=b.posed(q); m=np.stack([B@np.array(q[n]).reshape(4,4) if n in q else np.zeros((4,4)) for n,B in zip(b.names,b.binds)]); M=np.einsum('ij,ijkl->ikl',b.w,m[b.j])[:,:3,:3]
h=np.array(q['J_Bip_C_Hips']).reshape(4,4)[3,:3]*[1,1,flip]+[0,-.12,0]
front,share=raster.shot(p,b.t,turn,h,.45,(300,400),0); on=front>=0; k,s=front[on],share[on]; to=raster.axes(turn,0)[2]
nn=np.einsum('nk,nkc->nc',s,np.einsum('ik,ikl->il',b.n,M)[b.t[k]]*[1,1,flip]); nn/=np.linalg.norm(nn,axis=1,keepdims=True); own=(b.layer[k]=='plaszcz')&(b.piece[k]!='podszewka')&(nn@to<.34); v=b.t[k[own]][:,0]; y=belt-b.p[v,1]
best=np.einsum('nij,j->ni',M[v],to*[1,1,flip]); best/=np.linalg.norm(best,axis=1,keepdims=True); x=np.abs(b.p[v,0]); best[:,0]*=np.sign(b.p[v,0]); n=b.n[v]*np.column_stack([np.sign(b.p[v,0]),0*y+1,0*y+1])
for lo,hi in ((-.2,-.02),(-.02,.03),(.03,.08),(.08,.15),(.15,.25),(.25,.6)):
    g=(y>=lo)&(y<hi)
    for a,z in ((0,.13),(.13,.2),(.2,.4)):
        u=g&(x>=a)&(x<z)
        if u.sum()>15: print('%.2f..%.2f x %.2f..%.2f'%(lo,hi,a,z),u.sum(),'do oka',best[u].mean(0).round(2),'jest',n[u].mean(0).round(2))
