import sys;sys.path[:0]=['/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/ostatni-kurs/ocena-wykonanie']
from m1 import *
def alfy(p):
    m=M(p)
    for n,nm,q in m.prims():
        mt=next(x for x in m.J['materials'] if x['name']==nm);im=m.img(mt);T=m.a(q['indices']).reshape(-1,3).astype(int);U=m.a(q['attributes']['TEXCOORD_0']).astype(float)
        if im.mode!='RGBA': print(nm[-24:],mt.get('alphaMode'),mt.get('doubleSided'),len(T),im.mode);continue
        A=np.asarray(im)[...,3];h,w=A.shape;b=np.random.default_rng(0).dirichlet([1,1,1],60);uv=np.einsum('kj,njc->nkc',b,U[T]);s=A[(uv[...,1]*h).astype(int).clip(0,h-1),(uv[...,0]*w).astype(int).clip(0,w-1)]
        z=(s<128).mean(1);print(nm[-24:],mt.get('alphaMode'),mt.get('doubleSided'),len(T),'całe dziury',(z==1).sum(),'częściowe',((z>0)&(z<1)).sum(),im.size)
if __name__=='__main__':
    for p in sys.argv[1:]: print('==',p.split('/')[-1]);alfy(p)
