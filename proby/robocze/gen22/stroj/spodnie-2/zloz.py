"""Składa strój z części na kopii Seki 2 i zapisuje VRM."""
from kroj import *
import pickle
MAT=dict(Tops=2048,Bottoms=1024,Accessory=1024,Shoes=1024)
def zakryte(P,T,fields,marg):
    """Trójkąty skóry w całości pod ubraniem: pole ubrania poniżej -marg i w obszarze danej części."""
    h=np.zeros(len(P),bool)
    for F,reg in fields: h|=(at(F,P)<-marg)&reg(P)
    return h[T].all(1)
JAS=.78;KOR=np.array([1.,.98,.83])*.88;KORD=np.array([1.,.98,.92]) # KOR: światło gry wzmacnia błękit ok. 1,25 raza względem czerwieni i zieleni (zmierzone), więc tkanina dostaje go mniej
PODB=np.array([1.62,1.46,1.35]) # jaśniejsze i szarośliwkowe płaty kurtki, żeby w nocy odcinały się od podłoża; ciemne boki bez zmian
ODBL=(238,242,245)
def gra_tex(im,g):
    a=np.asarray(im.convert("RGB"));od=(a>225).all(-1)[...,None];a=a/255.;k=np.clip((a[...,2]-a[...,0])/.05,0,1)[...,None];j=np.clip((a.mean(-1,keepdims=True)-.15)/.08,0,1);K=np.where(od,1.,JAS*(KOR*(1+(PODB-1)*j)*k+KORD*(1-k))) # granat traci więcej błękitu niż ciepłe tkaniny; odblask zostaje pełny
    return Image.fromarray(((np.clip(a*K,0,1)**(1/g))*255+.5).astype(np.uint8)) # gra odkodowuje sRGB i nie koduje z powrotem; słońce daje ok. x2
def pelna(t):
    """Pełna krycie: dziury są już wycięte w siatce, a ich teksele dostają kolor najbliższego pełnego pola."""
    a=np.asarray(t.convert('RGBA'));o=a[...,3]>=128
    if not o.all(): i=nd.distance_transform_edt(~nd.binary_erosion(o),return_distances=False,return_indices=True);a=a[tuple(i)]
    return Image.fromarray(a[...,:3])
def zloz(name,parts,kryje,GAM=2.2,opis=None,docelowy=False):
    b=base();v=V(GL+'.vrm');J=v.J;q0=J['meshes'][1]['primitives'];mn=lambda q:J['materials'][q['material']]['name'];a=[q for q in q0 if 'SKIN' in mn(q)][0]['attributes'];P0,N0,U0,J0,W0=[v.A[a[k]] for k in('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')]
    mi={k:[q['material'] for q in q0 if k in mn(q)][0] for k in('SKIN','Tops','Bottoms','Accessory','Shoes')}
    sk=np.concatenate([v.A[q['indices']].reshape(-1,3) for q in q0 if 'SKIN' in mn(q)]);sk=sk[~zakryte(P0.astype(float),sk,kryje,.0025)]
    # stopy w butach i zamaskowany tułów wychodzą razem z zakrytymi
    keep,j=np.unique(sk,return_inverse=True);j=j.reshape(-1,3);hi=int(np.argmax(P0[:,1]));keep=np.r_[keep,hi];PP=[P0[keep]];NN=[N0[keep]];UU=[U0[keep]];JJ=[J0[keep].astype(np.uint16)];WW=[W0[keep]];o=len(keep);pr=[(mi['SKIN'],j)];rep={}
    over=dict(pickle.load(open(GL+'.pkl','rb')));cnt={'skora':len(j)}
    if docelowy: # czysty kolor, bez poprawek pod dzisiejszy shader, także na głowie
        for k_,o_ in over.items(): t_=Image.fromarray(o_['tex']);v.setimg(v.tex(v.mat(k_)),t_ if 'Eyeline' in k_ else pelna(t_))
    for m,size in MAT.items():
        ps=[p for p in parts if p.mat==m]
        if not ps: continue
        out,im,fill=atlas(ps,size);TT=[]
        for p,(P,N,uv,T,vm) in zip(ps,out):
            W=p.W[vm] if p.W is not None else weights(P);k=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,k,1);w[w<.01]=0;w/=w.sum(1,keepdims=True);PP.append(P);NN.append(N);UU.append(uv);JJ.append(k.astype(np.uint16));WW.append(w);TT.append(T+o);o+=len(P);cnt[p.name]=cnt.get(p.name,0)+len(T)
        pr.append((mi[m],np.concatenate(TT)));ti=v.tex(mi[m]);im.save(H+f'_t/{name}_{m}.png');v.setimg(ti,im.convert('RGB') if docelowy else gra_tex(im,GAM));over[m+'_01']=dict(tex=np.asarray(im.convert('RGBA')));rep[m]=round(fill,2)
        J['materials'][mi[m]]['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1]
    f=lambda x,t:np.ascontiguousarray(np.concatenate(x),t);at_=dict(POSITION=v.add(f(PP,np.float32),'VEC3'),NORMAL=v.add(f(NN,np.float32),'VEC3'),TEXCOORD_0=v.add(f(UU,np.float32),'VEC2'),JOINTS_0=v.add(f(JJ,np.uint16),'VEC4'),WEIGHTS_0=v.add(f(WW,np.float32),'VEC4'))
    J['materials'][mi['SKIN']]['doubleSided']=True # silnik rysuje odcięte resztki skóry pod kurtką na lewą stronę (clothRemainder nie kopiuje sideOrientation): bez tego w karku jest dziura
    J['meshes'][1]['primitives']=[dict(attributes=dict(at_),indices=v.add(np.ascontiguousarray(t,np.uint32).ravel(),'SCALAR'),material=m,mode=4) for m,t in pr]
    v.prune();p=H+f'{name}.vrm';v.save(p);pickle.dump(over,open(H+f'{name}.pkl','wb'));print(name,'MB',round(os.path.getsize(p)/1e6,2),'trojkaty',cnt,'razem ciało+strój',sum(cnt.values()),'atlas',rep,flush=True);return p
