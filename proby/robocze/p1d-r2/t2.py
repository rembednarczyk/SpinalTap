from sim import *
n='../v-p1d1/out/a-tpp'; i,o=load(n); g=grade(o[...,:3]/255.); f=np.array(Image.open(n+'.png').convert('RGB'))/255.
def show(m,t):
    print(t)
    for lo in (0,.02,.04,.06,.08,.12,.2,.3,.5):
        x=(g@L7); k=m&(x>=lo)&(x<lo+.01)
        if k.sum()>50: print(lo,k.sum(),np.median(o[k][:,:3]/255.,0).round(3),np.median(g[k],0).round(3),np.median(f[k],0).round(3))
Y,X=np.mgrid[0:720,0:1280]; c=np.hypot((X-640)/640,(Y-360)/360)
show(c<.4,'środek'); show(c>1.0,'róg')
