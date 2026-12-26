from A import *
import json
from strands import strands
def iris_tex(core='#3d2b20',mid='#6e5138',size=None):
    """Tęczówka z ganger.vrm przebarwiona na szarobrąz, przygaszona."""
    a=np.asarray(TEX[5].convert('RGBA')).astype(np.float32)/255;l=a[...,:3].max(-1);o=a.copy()
    o[...,:3]=(hx(core)*.55+(hx(mid)*1.25-hx(core)*.55)*(l[...,None]**.9)).clip(0,1);return (o*255).astype(np.uint8)
HL=[(0,1.700),(.030,1.703),(.062,1.712),(.090,1.690),(.112,1.655),(.122,1.625),(.118,1.605),(.20,1.60)]
HLA=[(0,1.700),(.030,1.703),(.062,1.712),(.090,1.690),(.112,1.655),(.122,1.625),(.118,1.605),(.20,1.60)]
HL=[(0,1.695),(.030,1.698),(.060,1.708),(.085,1.695),(.108,1.665),(.118,1.638),(.125,1.622),(.2,1.615)]
hline=lambda s:np.interp(s,[h[0] for h in HL],[h[1] for h in HL])
def hair_tex(p,Q,seed=1):
    """Podkład włosów: kosmyki z tekstury dawcy, ciemna siwizna, zakola w alfie, siwe skronie."""
    a=np.asarray(TEX[21].convert('RGBA').resize((2048,2048),3)).astype(np.float32)/255;l=((a[...,0]-.45)*1.9+.5).clip(0,1)
    pm=posmap(p.UV,p.T,Q);X=pm[...,:3];S,Y=cyl(X);hy=hline(np.abs(S));temple=np.clip((1.690-Y)/.06,0,1)
    k=(l*.75+temple*.30-.08).clip(0,1);k=np.where(k<.25,.08,np.where(k<.5,.36,np.where(k<.75,.62,.95)))
    rng=np.random.default_rng(seed);n=rng.random(512);fr=np.interp(S*300+256,np.arange(512),n)*.014
    o=np.empty((2048,2048,4),np.float32);o[...,:3]=hx('#3b393f')+(hx('#c3c1bd')-hx('#3b393f'))*k[...,None]
    o[...,3]=np.where(X[...,2]<.0,(Y>hy+fr-.008)*1.,1)*a[...,3];return (o*255).clip(0,255).astype(np.uint8)
def eyeline_tex():
    a=np.asarray(TEX[13].convert('RGBA')).copy();h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(float);yy/=h;xx/=w
    u=np.where(xx<.5,(xx-.09)/.39,(.91-xx)/.39).clip(0,1) # 0 = kącik zewnętrzny
    th=.055+.055*np.sin(np.pi*u.clip(0,1))**.7+.03*(1-u);up=np.clip((yy-(.462-th))/.012,0,1);al=a[...,3]/255.*np.where(yy<.47,up,.55)
    a[...,:3]=255;a[...,3]=(al*255).astype(np.uint8);return a
def UPL(x): return 1.5362+0*x
BLINK_LIMIT[0]=True
def build(L=L,morph=None,paint=True,glasses=True,hairs=2600,tex=None,lash=False):
    ps=ganger(skin='#cf9f7e',hair='#8a8a8c',morph=morph);out=[];src=ganger(skin='#cf9f7e',hair='#8a8a8c') if morph else ps
    if tex is None and paint:
        LL=dict(L);LL['hairs']=hairs;cv=draw(LL);out_tex=None
    for p,p0 in zip(ps,src):
        n=p.name
        if 'ash' in n: continue
        if 'Tops' in n: out.append(p);continue
        if 'Brow' in n and paint: continue
        P0=p.P.copy();Q=smirk(deform(P0),P0);N=normals(Q,p.T)
        if 'Iris' in n or 'Highl' in n:  # tęczówka okrągła: skala ze środka zamiast spłaszczenia
            for s in(-1,1):
                k=P0[:,0]*s>0;c=(P0[k].min(0)+P0[k].max(0))/2;cd=smirk(deform(c[None]),c[None])[0];Q[k]=cd+(P0[k]-c)*[.86,.86,1]+[0,.0012,0]
        if 'Mouth' in n: Q[:,2]+=.0022
        q=Part(n,Q,N,p.UV,p.T,p.mat);q.P0=P0;out.append(q)
        if 'Iris' in n: q.mat=Mat(iris_tex(),(1,1,1),1,.003,0)
        if 'White' in n: q.mat=Mat(p.mat.tex,(.93,.89,.84),0,.001,0)
        if 'yeline' in n:
            t=eyeline_tex();q.mat=Mat(t,(.15,.08,.07),2,.002,0)
        if 'HAIR' in n and paint: q.mat=Mat(hair_tex(p,Q),(1,1,1),1,0,.0013,0)
        if 'Face_00_SKIN' in n and paint and tex is None:
            if out_tex is None:
                fs=[a for a in zip(ps,src) if 'Face_00_SKIN' in a[0].name]
                UV=np.concatenate([a[1].UV for a in fs]);o=0;T=[]
                for a in fs: T.append(a[1].T+o);o+=len(a[1].P)
                PP=np.concatenate([smirk(deform(a[1].P),a[1].P) for a in fs]);pm=posmap(UV,np.concatenate(T),PP)
                S,Y=cyl(pm[...,:3]);col=cv.sample(S,Y)
                ear=np.asarray(Image.fromarray(fs[0][0].mat.tex).resize((2048,2048)).convert('RGB')).astype(np.float32)
                yy,xx=np.mgrid[0:2048,0:2048]/2048;w=((np.abs(xx-.5)>.32)&((yy<.17)|(yy>.83)))[...,None]
                col=np.where(w,ear*.97,col);col[pm[...,3]==0]=SKIN*255
                out_tex=np.dstack([col,np.full((2048,2048),255.)]).astype(np.uint8)
            q.mat=Mat(out_tex,(1,1,1),0,0,.0013)
        elif 'Face_00_SKIN' in n and tex is not None: q.mat=Mat(tex,(1,1,1),0,0,.0013)
        if 'HAIR' in n and paint: out.append(strands(Q,p.T,hline))
        if 'Highl' in n:
            t=np.asarray(TEX[6].convert('RGBA')).copy();t[...,:3]=255;t[...,3]=((t[...,3]/255.)**2.2*230).astype(np.uint8);q.mat=Mat(t,(1,1,1),2,.0025 if not (morph and morph.get(0)) else -.004,0)
        if 'Face_00_SKIN' in n and len(p.T)==1072: # szczelina ust: górna warga zachodzi na dolną
            for S_,Y_ in [cyl(smirk(deform(p0.P),p0.P))]:
                k=(np.abs(S_)<.0285)&(np.abs(p0.P[:,1]-UPL(p0.P[:,0]))<.00025)&(p0.P[:,2]<-.08);q.P[k,1]-=.0006
    if glasses: out+=okulary()
    return out
def face_tex(ps): return [p.mat.tex for p in ps if 'Face_00_SKIN' in p.name][0]
def trojka(ps,path,lab,size=480): sheet([render(ps,y,size=size) for y in(0,35,90)],3,path,[lab,'',''])
if __name__=='__main__':
    n=sys.argv[1];t0=time.time();ps=build();t1=time.time();trojka(ps,D+f'A_obieg{n}.png',f'A obieg {n}');print('budowa',t1-t0,'render',time.time()-t1)
    render(ps,0,size=900,h=.24,target=(0,1.59,-.02)).save(D+f'A_obieg{n}_zbl.png')
    Image.fromarray(face_tex(ps)).convert('RGB').save(D+'A_tekstura.png')
