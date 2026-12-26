import ctypes,numpy as np,math
from PIL import Image,ImageDraw
import sys;sys.path.append("../glowa")
from lib import load
D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/glowa/'
class CM(ctypes.Structure):
    _fields_=[('tex',ctypes.c_void_p),('w',ctypes.c_int),('h',ctypes.c_int),('c',ctypes.c_float*4),('mode',ctypes.c_int),('zb',ctypes.c_float),('outl',ctypes.c_float),('cull',ctypes.c_int)]
R=ctypes.CDLL(D+'r.so')
def hx(s): return np.array([int(s[i:i+2],16)/255 for i in (1,3,5)],np.float32)
class Mat:
    def __init__(s,tex=None,col=(1,1,1,1),mode=0,zb=0,outl=0.0013,cull=1):
        s.tex=None if tex is None else np.ascontiguousarray(np.asarray(tex.convert('RGBA') if isinstance(tex,Image.Image) else tex,np.uint8));s.col=tuple(col)+((1,) if len(col)==3 else ());s.mode=mode;s.zb=zb;s.outl=outl;s.cull=cull
class Part:
    def __init__(s,name,P,N,UV,T,mat): s.name=name;s.P=np.asarray(P,np.float32);s.N=np.asarray(N,np.float32);s.UV=np.asarray(UV,np.float32);s.T=np.asarray(T,np.int32).reshape(-1,3);s.mat=mat
    def compact(s):
        u,i=np.unique(s.T,return_inverse=True);p=Part(s.name,s.P[u],s.N[u],s.UV[u],i.reshape(-1,3),s.mat);p.idx=u;return p
def normals(P,T):
    """Normalne wygładzone z sum pól, sklejone po położeniu."""
    P=np.asarray(P,np.float64);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    _,g=np.unique(np.round(P,5),axis=0,return_inverse=True);g=g.ravel();n=np.zeros((g.max()+1,3))
    for k in range(3): np.add.at(n,g[T[:,k]],f)
    n=n[g];return (n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)).astype(np.float32)
def norm(v): v=np.array(v,float);return v/np.linalg.norm(v)
LIGHT=np.concatenate([norm([.35,.8,-.45]),hx('#5c5a5e')*.5,hx('#625a5c')*.80,hx('#ece0d2')*.92,[.55],norm([-.75,.55,-.6]),hx('#ffdcb4')*.24,hx('#9488b0'),hx('#9ff6ff'),[.16]]).astype(np.float32)
def render(parts,yaw=0,pitch=0,size=560,target=(0,1.612,-.02),dist=1.6,h=.36,bg=(.36,.38,.42),ss=2):
    W=H=size*ss;P=np.concatenate([p.P for p in parts]);N=np.concatenate([p.N for p in parts]);U=np.concatenate([p.UV for p in parts])
    T=[];TM=[];o=0
    for i,p in enumerate(parts): T.append(p.T+o);TM.append(np.full(len(p.T),i,np.int32));o+=len(p.P)
    T=np.concatenate(T).astype(np.int32);TM=np.concatenate(TM);M=(CM*len(parts))()
    for i,p in enumerate(parts):
        m=p.mat
        if m.tex is not None: M[i].tex=m.tex.ctypes.data;M[i].h,M[i].w=m.tex.shape[:2]
        for k in range(4): M[i].c[k]=m.col[k]
        M[i].mode=m.mode;M[i].zb=m.zb;M[i].outl=m.outl;M[i].cull=m.cull
    y=math.radians(yaw);q=math.radians(pitch);tg=np.array(target)
    b=np.array([math.sin(y)*math.cos(q),math.sin(q),-math.cos(y)*math.cos(q)]) # od celu do oka, przod = -Z
    eye=(tg+b*dist).astype(np.float32);r=np.cross([0,1,0],b);r/=np.linalg.norm(r);u=np.cross(b,r)
    V=np.array([r,u,b],np.float32);f=H/(h/dist)
    rgb=np.empty((H,W,3),np.float32);rgb[:]=bg
    c=lambda a:a.ctypes.data_as(ctypes.c_void_p)
    P=np.ascontiguousarray(P,np.float32);N=np.ascontiguousarray(N,np.float32);U=np.ascontiguousarray(U,np.float32)
    R.render(W,H,len(P),c(P),c(N),c(U),len(T),c(T),c(TM),M,c(V),c(eye),ctypes.c_float(f),c(LIGHT),c(rgb))
    rgb=rgb.reshape(size,ss,size,ss,3).mean((1,3))
    return Image.fromarray((rgb.clip(0,1)*255+.5).astype(np.uint8))
def tint(img,col):
    a=np.asarray(img.convert('RGBA')).astype(np.float32)/255;l=a[...,:3]@np.array([.299,.587,.114]);o=a.copy()
    o[...,:3]=(np.asarray(col)*(.3+.85*l[...,None])).clip(0,1);return (o*255+.5).astype(np.uint8)
J,ACC=load()
import glob
TEX=[Image.open(f) for f in sorted(glob.glob(D+'tex/*.png'))]
LAYER={'EyeHighlight':(.004,2),'EyeIris':(.003,1),'Eyeline':(.002,2),'Eyelash':(.002,2),'Brow':(.002,2),'EyeWhite':(.001,0)}
BLINK_LIMIT=[False]
def ganger(skin='#d9ad8a',hair='#4a3326',top='#c9c2b0',raw=False,morph=None):
    out=[]
    for m in J['meshes']:
        pr=m['primitives'][0];P=ACC(pr['attributes']['POSITION']).copy();N=ACC(pr['attributes']['NORMAL']);U=ACC(pr['attributes']['TEXCOORD_0'])
        if morph is not None and 'targets' in pr:
            P_=P.copy()
            for i,w in morph.items():
                d=w*ACC(pr['targets'][i]['POSITION'])
                if i==0 and BLINK_LIMIT[0]: # brwi są na skórze: powieka się zamyka, łuk brwiowy stoi
                    t=((P_[:,1]-1.617)/.010).clip(0,1);d=d*(1-t*t*(3-2*t))[:,None]
                P+=d
        P0_,N0_,U0_,a0_=P,N,U,pr['attributes']['POSITION']
        for q in m['primitives']:
            P,N,U=(P0_,N0_,U0_) if q['attributes']['POSITION']==a0_ else (ACC(q['attributes']['POSITION']),ACC(q['attributes']['NORMAL']),ACC(q['attributes']['TEXCOORD_0']))
            mm=J['materials'][q['material']];n=mm['name']
            if 'EyeExtra' in n or 'Shoes' in n or 'Bottoms' in n or 'Tie' in n: continue
            T=ACC(q['indices']).reshape(-1,3).astype(np.int32)
            if m['name'].startswith('Body') and 'HAIR' not in n and P[T.ravel()][:,1].max()<1.3: continue
            bt=mm['pbrMetallicRoughness'].get('baseColorTexture');tx=TEX[J['textures'][bt['index']]['source']] if bt else Image.new('RGBA',(2,2),(255,255,255,255));c=mm['pbrMetallicRoughness']['baseColorFactor'][:3] if 'baseColorFactor' in mm['pbrMetallicRoughness'] else (1,1,1)
            if raw is False:
                if 'SKIN' in n: tx=tint(tx,hx(skin));c=(1,1,1)
                elif 'HAIR' in n: tx=tint(tx,hx(hair));c=(1,1,1)
                elif 'Tops' in n: tx=tint(tx,hx(top)*1.0);c=(1,1,1)
                elif 'Brow' in n: c=tuple(hx(hair)*.6)
            mode={'OPAQUE':0,'MASK':1,'BLEND':2}[mm.get('alphaMode','OPAQUE')];zb=0
            for k,(z,md) in LAYER.items():
                if k in n: zb=z;mode=md
            if 'HAIR' in n: mode=1
            if 'Szkla' in n: zb=.0005*0;mode=2
            ol=0 if any(k in n for k in('Eye','Mouth','Brow','eyel')) else .0013
            out.append(Part(n,P,N,U,T,Mat(tx,c,mode,zb,ol,cull=0 if ('HAIR' in n or 'Szkla' in n) else 1)).compact())
    return out
def box(cx,cy,cz,w,h,d,ry=0):
    P=[];T=[];N=[]
    for ax in range(3):
        for s in(-1,1):
            n=np.zeros(3);n[ax]=s;a=np.zeros(3);a[(ax+1)%3]=1;b=np.zeros(3);b[(ax+2)%3]=1;o=len(P)
            for i,j in((-1,-1),(1,-1),(1,1),(-1,1)): P.append((n+a*i+b*j)*np.array([w,h,d])/2);N.append(n)
            T+=[[o,o+1,o+2],[o,o+2,o+3]] if s>0 else [[o,o+2,o+1],[o,o+3,o+2]]
    P=np.array(P);N=np.array(N);c,s=math.cos(ry),math.sin(ry);M=np.array([[c,0,s],[0,1,0],[-s,0,c]])
    return P@M.T+[cx,cy,cz],N@M.T,np.zeros((24,2)),np.array(T)
def glasses_game():
    """Okulary z model-accessories.ts, kość głowy (0,1.5387?), przód -Z."""
    hy=1.5425;hz=0.0;y,z,w,h,t=.068,.112,.046,.028,.005;o=[]
    for x in(-.033,.033):
        o+=[box(x,y+h/2,z,w+t,t,t),box(x,y-h/2,z,w+t,t,t),box(x-w/2,y,z,t,h,t),box(x+w/2,y,z,t,h,t)]
    o+=[box(0,.074,.112,.02,.005,.005),box(-.079,.074,.056,.005,.005,.12),box(.079,.074,.056,.005,.005,.12)]
    ps=[]
    for P,N,U,T in o:
        P=P*[1,1,-1]+[0,hy,hz];N=N*[1,1,-1];ps.append(Part('okulary',P,N,U,T[:,::-1],Mat(None,(.06,.06,.07),0,0,.0005)))
    return ps
def sheet(ims,cols,path,labels=None):
    w,h=ims[0].size;r=(len(ims)+cols-1)//cols;S=Image.new('RGB',(w*cols,(h+18)*r),(20,20,24));d=ImageDraw.Draw(S)
    for i,m in enumerate(ims):
        S.paste(m,(i%cols*w,i//cols*(h+18)));d.text((i%cols*w+4,i//cols*(h+18)+h+3),labels[i] if labels else str(i),fill=(230,230,230))
    S.save(path)
