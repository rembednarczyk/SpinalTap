"""Render do arkuszy: bufor geometrii w C, cieniowanie kreskówkowe w numpy (2-3 tony, cień rzucany, kontur o zmiennej grubości)."""
import ctypes,math,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/glowa2/'
G=ctypes.CDLL(D+'gb.so');cp=lambda a:a.ctypes.data_as(ctypes.c_void_p)
def hx(s): return np.array([int(s[i:i+2],16)/255 for i in (1,3,5)],np.float32)
def norm(v): v=np.array(v,float);return v/np.linalg.norm(v)
def smooth01(a,b,x): t=((x-a)/(b-a)).clip(0,1);return t*t*(3-2*t)
TONES=dict(skin=(hx('#a27272'),hx('#704858')),cloth=(hx('#7480a0'),hx('#444c6c')),hair=(hx('#6d7390'),hx('#4c5270')),shell=(hx('#9aa6be'),hx('#66749a')),dark=(hx('#6a7290'),hx('#3a4060')))
class Mat:
    def __init__(s,tex=None,col=(1,1,1),kind='skin',bias=None,ink=1.,grp=0,cast=True,recv=True,alpha=False,zb=0.,cull=0,crease=0.,unlit=0.,spec=0.,mask=False):
        s.tex=None if tex is None else np.asarray(tex.convert('RGBA') if isinstance(tex,Image.Image) else tex,np.uint8);s.col=np.array(col[:3],np.float32);s.kind=kind;s.bias=None if bias is None else np.asarray(bias,np.float32)
        s.ink=ink;s.grp=grp;s.cast=cast;s.recv=recv;s.alpha=alpha;s.zb=zb;s.cull=cull;s.crease=crease;s.unlit=unlit;s.spec=spec;s.mask=mask
class Part:
    def __init__(s,name,P,N,UV,T,mat): s.name=name;s.P=np.asarray(P,np.float32);s.N=np.asarray(N,np.float32);s.UV=np.zeros((len(s.P),2),np.float32) if UV is None else np.asarray(UV,np.float32);s.T=np.asarray(T,np.int32).reshape(-1,3);s.mat=mat
def cam(yaw,pitch,target,dist):
    y=math.radians(yaw);q=math.radians(pitch);b=np.array([math.sin(y)*math.cos(q),math.sin(q),-math.cos(y)*math.cos(q)]);eye=np.array(target)+b*dist
    r=np.cross([0,1,0],b);r/=np.linalg.norm(r);return np.stack([r,np.cross(b,r),b]),eye
def raster(parts,V,eye,f,W,H):
    P=np.concatenate([p.P for p in parts]);T=[];TM=[];o=0
    for i,p in enumerate(parts): T.append(p.T+o);TM.append(np.full(len(p.T),i,np.int32));o+=len(p.P)
    T=np.ascontiguousarray(np.concatenate(T),np.int32);TM=np.concatenate(TM);d=(P-eye)@V.T;z=-d[:,2]
    S=np.ascontiguousarray(np.stack([W*.5+f*d[:,0]/z,H*.5-f*d[:,1]/z,z],1),np.float32)
    bi=np.array([p.mat.zb for p in parts],np.float32)[TM];cu=np.array([p.mat.cull for p in parts],np.uint8)[TM];Z=np.empty((H,W),np.float32);I=np.empty((H,W),np.int32);B=np.zeros((H,W,2),np.float32)
    U=np.ascontiguousarray(np.concatenate([p.UV for p in parts]),np.float32);ms=[p.mat.tex if p.mat.mask and p.mat.tex is not None and p.mat.tex.shape[2]==4 else None for p in parts];tx=np.array([i if m is not None else -1 for i,m in enumerate(ms)],np.int32)[TM];AR=(ctypes.c_void_p*len(ms))(*[None if m is None else m.ctypes.data for m in ms]);tw=np.array([1 if m is None else m.shape[1] for m in ms],np.int32);th=np.array([1 if m is None else m.shape[0] for m in ms],np.int32)
    G.rast(W,H,cp(S),len(T),cp(T),cp(bi),cp(cu),cp(U),cp(tx),AR,cp(tw),cp(th),cp(Z),cp(I),cp(B));return P,T,TM,Z,I,B
def tsamp(t,uv):
    h,w=t.shape[:2];x=uv[:,0]*w-.5;y=uv[:,1]*h-.5;x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=(x-x0)[:,None];fy=(y-y0)[:,None];c=lambda a,m:a.clip(0,m-1)
    t=t if t.ndim==3 else t[...,None];g=lambda i,j:t[c(y0+j,h),c(x0+i,w)].astype(np.float32)
    return (g(0,0)*(1-fx)+g(1,0)*fx)*(1-fy)+(g(0,1)*(1-fx)+g(1,1)*fx)*fy
KEY=norm([-.40,.52,-.76]);RIM=norm([.70,.25,.62])
def background(H,W,kind):
    y=np.linspace(0,1,H)[:,None];x=np.linspace(0,1,W)[None];g=(.55*y+.45*x)[...,None]
    a,b=(hx('#1f4a52'),hx('#0f2233')) if kind=='teal' else (hx('#5c626c'),hx('#4a4f5a'));im=(a*(1-g)+b*g)
    if kind=='teal': im=im*(1+.10*np.sign(np.sin((x*3+y*1.3)*7))[...,None]*(x>.5)[...,None])
    return im.astype(np.float32)
def render(parts,yaw=0,pitch=0,size=560,target=(0,1.60,-.01),dist=1.5,h=.36,ss=3,key=KEY,rim=RIM,bg='teal',thr=.12,inkw=1.0,w=None,shadows=True,soft=.012,game=False):
    H=size*ss;W=(w or size)*ss;V,eye=cam(yaw,pitch,target,dist);f=H/(h/dist);op=[p for p in parts if not p.mat.alpha];tr=[p for p in parts if p.mat.alpha]
    rgb=background(H,W,bg)
    P,T,TM,Z,I,B=raster(op,V,eye,f,W,H);m=I>=0;t=I[m];q=T[t];b=B[m];b=np.concatenate([b,1-b.sum(1,keepdims=True)],1)[...,None];pid=TM[t]
    X=(P[q]*b).sum(1);Nn=np.concatenate([p.N for p in op]);U=np.concatenate([p.UV for p in op]);n=(Nn[q]*b).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;uv=(U[q]*b).sum(1)
    v=eye-X;v/=np.linalg.norm(v,axis=1,keepdims=True)
    fn=np.cross(P[q[:,1]]-P[q[:,0]],P[q[:,2]]-P[q[:,0]]);back=((n*fn).sum(1)*0+(n*v).sum(1)<-.25);n[back]*=-1
    alb=np.ones((len(t),3),np.float32);bias=np.zeros(len(t),np.float32);un=np.zeros(len(t),np.float32);s1=np.zeros((len(t),3),np.float32);s2=s1.copy();recv=np.ones(len(t),bool);sp=np.zeros(len(t),np.float32)
    for i,p in enumerate(op):
        k=np.nonzero(pid==i)[0]
        if not len(k): continue
        a=p.mat;alb[k]=a.col
        if a.tex is not None: alb[k]*=tsamp(a.tex,uv[k])[:,:3]/255
        if a.bias is not None: bias[k]=(tsamp(a.bias,uv[k])[:,0]-128)/128*1.6
        s1[k],s2[k]=TONES[a.kind];recv[k]=a.recv;un[k]=a.unlit;sp[k]=a.spec
    ndl=n@key;lit=smooth01(thr-soft,thr+soft,ndl+bias)
    cs=np.ones(len(t),np.float32)
    if shadows:
        ca=[p for p in op if p.mat.cast];c=np.array(target);far=8.;eL=c+key*far;up=np.array([0,1,0]);r=np.cross(up,key);r/=np.linalg.norm(r);VL=np.stack([r,np.cross(key,r),key]);n_=2600;fL=n_/(.42/far)
        _,_,_,ZL,_,_=raster(ca,VL,eL,fL,n_,n_);dd=(X+n*.0012-eL)@VL.T;zz=-dd[:,2];x=n_*.5+fL*dd[:,0]/zz;y=n_*.5-fL*dd[:,1]/zz
        ok=(ZL>1e8);ZL=np.where(ok,1e3,ZL)
        acc=np.zeros(len(t),np.float32)
        for ox,oy in ((0,0),(3,0),(-3,0),(0,3),(0,-3)): acc+=(ZL[(y+oy).clip(0,n_-1).astype(int),(x+ox).clip(0,n_-1).astype(int)]>zz-.0035)
        cs=np.where(recv,smooth01(.3,.7,acc/5),1)
        cs=np.maximum(cs,smooth01(.6,.8,bias))
        # okruchy cienia rzucanego na skórze (nos, warga) mniejsze niż ok. 0,25 cm2: rozdzielczość mapy cienia, nie rysunek
        sk_=np.isin(pid,[i for i,p in enumerate(op) if 'Face_00_SKIN' in p.name]);C_=np.zeros((H,W),bool);C_[m]=sk_&(cs<.97)&(lit>.5);lb_,nl_=nd.label(C_)
        if nl_: sz_=np.bincount(lb_.ravel());ml=(sz_[lb_]<.25*(H/(h*100))**2)&(lb_>0);cs=np.where(ml[m]&sk_&(lit>.5),1,cs)
    L=lit*cs;deep=smooth01(-.60-soft,-.60+soft,-(ndl+bias)*1.0-1.15)*0+smooth01(.62,.64,-(ndl+bias))
    deep=deep*(1-L)
    sh=s1*(1-deep[:,None])+s2*deep[:,None];warm=np.array([1.06,1.0,.93],np.float32)
    col=alb*(sh*(1-L[:,None])+warm*L[:,None])
    nv=(n*v).sum(1);rm=smooth01(.043,.045,np.abs(X[:,0]))*smooth01(.60,.63,1-nv.clip(0,1))*smooth01(.42,.46,n@rim)*(1-un);col=col*(1-.75*rm[:,None])+(alb*.25+hx('#7fd6da')*.78)*.75*rm[:,None]
    hv=key+v;hv/=np.linalg.norm(hv,axis=1,keepdims=True);sq=smooth01(.965,.97,(n*hv).sum(1))*sp*L;col=col*(1-sq[:,None])+sq[:,None]*np.array([1,.97,.9])
    col=col*(1-un[:,None])+alb*un[:,None]
    if game: # wzory z toon-shader.ts: band(), kolor cienia, dopełnienie od kamery, obrys światłem; bez mapy cienia i bez cienia twarzy
        ND=np.concatenate([p.N for p in op]);bd=lambda x:smooth01(.03,.07,x)*.55+smooth01(.42,.47,x)*.45;moon=bd(np.maximum(ndl,0))*cs;ky=v+np.array([0,.35,0]);ky/=np.linalg.norm(ky,axis=1,keepdims=True);kk=bd(np.maximum((n*ky).sum(1),0)*.6+.4*(nv>=0));lb=bd(np.maximum(n@norm([-.75,.55,-.6]),0)*1.2);fl=.55
        l0=np.maximum(moon,kk*fl*.8).clip(0,1)[:,None];li=hx('#625a5c')*.80*(1+fl)+hx('#5c5a5e')*.5*moon[:,None]+hx('#ece0d2')*.92*(kk*fl)[:,None]+hx('#ffdcb4')*.24*lb[:,None]
        col=alb*(hx('#9488b0')*(1-l0)+l0)*li+hx('#9ff6ff')*(smooth01(.66,.70,1-np.maximum(nv,0))*.16*(.35+.65*l0[:,0])*(un<.5))[:,None]
    rgb[m]=col.clip(0,1)
    # kontur
    grp=np.zeros((H,W),np.int32);ga=np.array([p.mat.grp or 100+i for i,p in enumerate(op)]);ia=np.array([p.mat.ink for p in op]);ca_=np.array([p.mat.crease for p in op]);grp[m]=ga[pid];ink=np.zeros((H,W),np.float32);ink[m]=ia[pid];cr=np.zeros((H,W),np.float32);cr[m]=ca_[pid]
    Zf=np.where(m,Z,3.);NN=np.zeros((H,W,3),np.float32);NN[m]=n;LL=np.zeros((H,W),np.float32);LL[m]=L
    E=np.zeros((H,W),np.float32)
    for ax in(0,1):
        a=lambda A:np.roll(A,-1,ax);ge=(grp!=a(grp));dz=np.abs(np.roll(Zf,1,ax)+a(Zf)-2*Zf);de=(dz>.0042)&(grp==a(grp));ne=((NN*a(NN)).sum(-1)<.80)&(cr>0)&(a(cr)>0)&(grp==a(grp))
        if game: gap=np.abs(Zf-a(Zf))/np.minimum(Zf,a(Zf));E=np.maximum(E,((gap>.05)|(((1-(NN*a(NN)).sum(-1))>.45)&m&a(m)))*1.);continue
        near=np.maximum(ink,a(ink))*(ge|de)+np.minimum(ink,a(ink))*0+ne*.55*np.minimum(cr,a(cr))
        # krawędź między grupami liczy się tylko, gdy bliższa powierzchnia ma tusz
        front=np.where(Zf<a(Zf),ink,a(ink));E=np.maximum(E,np.where(ge|de,front,0));E=np.maximum(E,ne*.55*np.minimum(cr,a(cr)))
    lb,nl=nd.label((E>0)&(grp==1),np.ones((3,3)))
    if nl and not game: sz=np.bincount(lb.ravel());E[(sz[lb]<70*ss*size/560)&(lb>0)]=0 # drobne okruchy konturu na skórze
    E[:2]=E[-2:]=0;E[:,:2]=E[:,-2:]=0
    if inkw>0 and (E>0).any():
        dt,(iy,ix)=nd.distance_transform_edt(E<=0,return_indices=True);r=np.random.default_rng(2);nz=nd.zoom(r.random((H//(26*ss)+2,W//(26*ss)+2)),26*ss,order=1)[:H,:W]
        wd=(E[iy,ix]>.3)*.8*ss*size/540 if game else E[iy,ix]*(.55+.85*(1-nd.uniform_filter(LL,5*ss)[iy,ix]))*(.65+.7*nz[iy,ix])*inkw*ss*size/900
        al=smooth01(.5,-.5,dt-wd)[...,None];ic=hx('#17131c');rgb=rgb*(1-al)+ic*al
    if tr:
      for p in tr:
        P,T,TM,Zt,I,B=raster([p],V,eye,f,W,H);k=(I>=0)&(Zt<Z);t=I[k];q=T[t];b=B[k];b=np.concatenate([b,1-b.sum(1,keepdims=True)],1)[...,None];uv=(p.UV[q]*b).sum(1);c=tsamp(p.mat.tex,uv)/255;c[:,:3]*=p.mat.col
        rgb[k]=rgb[k]*(1-c[:,3:])+c[:,:3]*c[:,3:]
    rgb=rgb.reshape(size,ss,W//ss,ss,3).mean((1,3));return Image.fromarray((rgb.clip(0,1)*255+.5).astype(np.uint8))
try: FONT=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
except Exception: FONT=None
def sheet(ims,cols,path,labels=None):
    w,h=ims[0].size;r=(len(ims)+cols-1)//cols;S=Image.new('RGB',(w*cols,(h+24)*r),(16,20,26));d=ImageDraw.Draw(S)
    for i,m in enumerate(ims):
        S.paste(m,(i%cols*w,i//cols*(h+24)))
        if labels and i<len(labels): d.text((i%cols*w+6,i//cols*(h+24)+h+3),labels[i],fill=(230,230,230),font=FONT)
    S.save(path)
