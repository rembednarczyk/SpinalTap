import sys,struct,json,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt as edt
D=sys.argv[1]+'/metryki/'
def exr(p):
    b=open(p,'rb').read(); i=8; ch=[]; 
    def z(i):
        j=b.index(b'\0',i); return b[i:j].decode(),j+1
    while b[i]!=0:
        n,i=z(i); t,i=z(i); L=struct.unpack('<i',b[i:i+4])[0]; i+=4; v=b[i:i+L]; i+=L
        if n=='channels':
            k=0
            while v[k]!=0:
                e=v.index(b'\0',k); c=v[k:e].decode(); ty=struct.unpack('<i',v[e+1:e+5])[0]; ch.append((c,ty)); k=e+17
        if n=='compression': assert v[0]==0
        if n=='dataWindow': x0,y0,x1,y1=struct.unpack('<4i',v)
    i+=1; W,H=x1-x0+1,y1-y0+1; off=struct.unpack(f'<{H}Q',b[i:i+8*H]); o={c:np.zeros((H,W),np.float32) for c,_ in ch}
    for q in off:
        y=struct.unpack('<i',b[q:q+4])[0]; q+=8
        for c,ty in ch:
            s={1:2,2:4,0:4}[ty]; o[c][y]=np.frombuffer(b[q:q+s*W],{1:'<f2',2:'<f4',0:'<u4'}[ty]); q+=s*W
    return o
def load(n,v):
    e=exr(f'{D}{n}_{v}.exr'); k=lambda s:next(e[c] for c in e if c.endswith(s))
    a=k('Combined.A'); rgb=np.stack([k('Combined.R'),k('Combined.G'),k('Combined.B')],-1)
    lin=np.clip(rgb+(1-a)[...,None],0,1); s=np.where(lin<=.0031308,lin*12.92,1.055*np.maximum(lin,1e-9)**(1/2.4)-.055)
    N=np.stack([k('Normal.X'),k('Normal.Y'),k('Normal.Z')],-1); Z=k('Depth.Z')if any(c.endswith('Depth.Z') for c in e) else k('Depth.V')
    m=(a>.5)&(Z<5); return dict(m=m,s=s,N=N,Z=Z)
def edges(o):  # krawedzie wewnetrzne: skok jasnosci plaskiego koloru
    g=o['s'].mean(-1); gx=np.abs(np.diff(g,axis=1,prepend=g[:,:1])); gy=np.abs(np.diff(g,axis=0,prepend=g[:1])); inner=edt(o['m'])>4
    return (np.maximum(gx,gy)>.08)&inner
import torch; torch.set_num_threads(2)
from transformers import Dinov2Model,Dinov2Config
from safetensors.torch import load_file
M,info=Dinov2Model.from_pretrained(D+'dino',output_loading_info=True); print('braki wag',len(info['missing_keys']),len(info['unexpected_keys'])); M.eval()
def emb(o):
    im=Image.fromarray((o['s']*255).astype(np.uint8)).resize((224,224),Image.BICUBIC); x=(np.asarray(im)/255-[.485,.456,.406])/[.229,.224,.225]
    with torch.no_grad(): h=M(torch.tensor(x,dtype=torch.float32).permute(2,0,1)[None]).last_hidden_state[0]
    return torch.nn.functional.normalize(h[0],dim=0),torch.nn.functional.normalize(h[1:],dim=1)
names=['mori','mori-bezrysow','mori-plaska','mori-oczy','kaito','kurosawa','seki','hana']; out={}
for v in('przod','skos'):
    R=load('mori',v); er=edges(R); fr=emb(R); print(f'== {v}\n{"model":15}{"IoU%":>7}{"kat norm.":>10}{"glebia mm":>10}{"kraw. px":>9}{"DINO cls":>9}{"DINO patch":>11}')
    for n in names:
        o=load(n,v); i=R['m']&o['m']; iou=100*i.sum()/(R['m']|o['m']).sum()
        ang=np.degrees(np.arccos(np.clip((R['N']*o['N']).sum(-1)/(np.linalg.norm(R['N'],axis=-1)*np.linalg.norm(o['N'],axis=-1)+1e-9),-1,1)))[i].mean()
        dz=(o['Z']-R['Z'])[i]; dz=1000*np.abs(dz-np.median(dz)).mean(); eo=edges(o)
        ch=(edt(~er)[eo].mean()+edt(~eo)[er].mean())/2 if eo.any() else float('nan'); f=emb(o)
        r=[iou,ang,dz,ch,float(fr[0]@f[0]),float((fr[1]*f[1]).sum(1).mean())]; out[f'{n}/{v}']=r
        print(f'{n:15}{r[0]:7.1f}{r[1]:10.1f}{r[2]:10.1f}{r[3]:9.2f}{r[4]:9.3f}{r[5]:11.3f}')
json.dump({k:[float(x) for x in r] for k,r in out.items()},open(sys.argv[1]+'/metryki-glowa.json','w'),indent=1)
S=Image.new('RGB',(8*200,4*200+20),'white'); d=ImageDraw.Draw(S)
for i,n in enumerate(names):
    d.text((i*200+4,4),n,fill='black')
    for j,v in enumerate(('przod','skos')):
        o=load(n,v); S.paste(Image.fromarray((o['s']*255).astype(np.uint8)).resize((200,200)),(i*200,20+j*400))
        nn=np.where(o['m'][...,None],o['N']*.5+.5,1); S.paste(Image.fromarray((np.clip(nn,0,1)*255).astype(np.uint8)).resize((200,200)),(i*200,220+j*400))
S.save(sys.argv[1]+'/metryki-glowa.png')
print('== wycinek twarzy (oczy do brody), przod'); c=(slice(int(.5*256),int(.86*256)),slice(int(.30*256),int(.70*256)))
def crop(o): return {k:x[c] for k,x in o.items()}
R=load('mori','przod'); er=edges(R)[c]; fr=emb(crop(R))
for n in names:
    q=load(n,'przod'); eo=edges(q)[c]; o=crop(q); f=emb(o); i=crop(R)['m']&o['m']; A,B=crop(R)['N'],o['N']
    ang=np.degrees(np.arccos(np.clip((A*B).sum(-1)/(np.linalg.norm(A,axis=-1)*np.linalg.norm(B,axis=-1)+1e-9),-1,1)))[i]
    print(f"{n:15} IoU {100*i.sum()/(crop(R)['m']|o['m']).sum():6.1f} kat sr {ang.mean():5.1f} p95 {np.percentile(ang,95):5.1f} IoU krawedzi {100*(er&eo).sum()/(er|eo).sum():5.1f} DINO cls {float(fr[0]@f[0]):.3f} patch {float((fr[1]*f[1]).sum(1).mean()):.3f} min patch {float((fr[1]*f[1]).sum(1).min()):.3f}")
