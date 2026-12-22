"""Składa strój z części na kopii Seki 2 i zapisuje VRM."""
from kroj import *
import pickle
MAT=dict(Tops=2048,Bottoms=1024,Accessory=1024,Shoes=1024)
def zakryte(P,T,fields,marg):
    """Trójkąty skóry w całości pod ubraniem: pole ubrania poniżej -marg i w obszarze danej części."""
    h=np.zeros(len(P),bool)
    for F,reg in fields: h|=(at(F,P)<-marg)&reg(P)
    return h[T].all(1)
JAS=.74
def gra_tex(im,g):
    a=np.asarray(im.convert('RGB'))/255.;return Image.fromarray(((np.clip(a*JAS,0,1)**(1/g))*255+.5).astype(np.uint8)) # gra odkodowuje sRGB i nie koduje z powrotem; słońce daje ok. x2
def zloz(name,parts,kryje,GAM=2.2,opis=None):
    b=base();v=V(PO+'seki-glowa.vrm');J=v.J;q0=J['meshes'][1]['primitives'];a=q0[0]['attributes'];P0,N0,U0,J0,W0=[v.A[a[k]] for k in('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')];mn=lambda q:J['materials'][q['material']]['name']
    mi={k:[q['material'] for q in q0 if k in mn(q)][0] for k in('SKIN','Tops','Bottoms','Accessory','Shoes')}
    sk=np.concatenate([v.A[q['indices']].reshape(-1,3) for q in q0 if 'SKIN' in mn(q)]);sk=sk[~zakryte(P0.astype(float),sk,kryje,.0025)]
    # stopy w butach i zamaskowany tułów wychodzą razem z zakrytymi
    keep,j=np.unique(sk,return_inverse=True);j=j.reshape(-1,3);hi=int(np.argmax(P0[:,1]));keep=np.r_[keep,hi];PP=[P0[keep]];NN=[N0[keep]];UU=[U0[keep]];JJ=[J0[keep].astype(np.uint16)];WW=[W0[keep]];o=len(keep);pr=[(mi['SKIN'],j)];rep={}
    over=dict(pickle.load(open(PO+'seki-glowa.pkl','rb')));cnt={'skora':len(j)}
    for m,size in MAT.items():
        ps=[p for p in parts if p.mat==m]
        if not ps: continue
        out,im,fill=atlas(ps,size);TT=[]
        for p,(P,N,uv,T,vm) in zip(ps,out):
            W=p.W[vm] if p.W is not None else weights(P);k=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,k,1);w[w<.01]=0;w/=w.sum(1,keepdims=True);PP.append(P);NN.append(N);UU.append(uv);JJ.append(k.astype(np.uint16));WW.append(w);TT.append(T+o);o+=len(P);cnt[p.name]=cnt.get(p.name,0)+len(T)
        pr.append((mi[m],np.concatenate(TT)));ti=v.tex(mi[m]);im.save(H+f'_t/{name}_{m}.png');v.setimg(ti,gra_tex(im,GAM));over[m+'_01']=dict(tex=np.asarray(im.convert('RGBA')));rep[m]=round(fill,2)
        J['materials'][mi[m]]['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1]
    f=lambda x,t:np.ascontiguousarray(np.concatenate(x),t);at_=dict(POSITION=v.add(f(PP,np.float32),'VEC3'),NORMAL=v.add(f(NN,np.float32),'VEC3'),TEXCOORD_0=v.add(f(UU,np.float32),'VEC2'),JOINTS_0=v.add(f(JJ,np.uint16),'VEC4'),WEIGHTS_0=v.add(f(WW,np.float32),'VEC4'))
    J['meshes'][1]['primitives']=[dict(attributes=dict(at_),indices=v.add(np.ascontiguousarray(t,np.uint32).ravel(),'SCALAR'),material=m,mode=4) for m,t in pr]
    v.prune();p=H+f'{name}.vrm';v.save(p);pickle.dump(over,open(H+f'{name}.pkl','wb'));print(name,'MB',round(os.path.getsize(p)/1e6,2),'trojkaty',cnt,'razem ciało+strój',sum(cnt.values()),'atlas',rep,flush=True);return p
