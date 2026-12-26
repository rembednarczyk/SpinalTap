"""Mori B do VRM: glowa, wlosy, okulary, wszczep i kurtka z B.py na szkielecie i ciele ganger.vrm. Mapa cienia w occlusionTexture (kanal R)."""
import sys,copy;sys.dont_write_bytecode=True
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import B,vrmio,sculpt as sc
from gbr import *
OUT=sys.argv[1]
v=vrmio.V('/home/user/SpinalTap/packages/app/public/models/ganger.vrm');J=v.J;J0=[J['nodes'][i].get('name') for i in J['skins'][0]['joints']]
bone={n:i for i,n in enumerate(J0)}
b0=B.build(0,0);bb=B.build(1,0);ba=B.build(0,1)
teeth=[p for p in ba if p.name=='zęby']
def find(ps,i,n): # odpowiednik czesci b0[i] w innej minie
    q=[p for p in ps if p.name==n];k=[p for p in b0 if p.name==n].index(b0[i]);return q[k]
sz=np.array([1,1,1.])
# ---- materialy: tekstury osobno, jednolite barwy na palecie
pal=[];PAL=16
def pidx(c):
    c=tuple(int(round(x*255)) for x in c)
    if c not in pal: pal.append(c)
    return pal.index(c)
groups={} # nazwa -> listy
def add(g,P,N,UV,T,W4,D1,D2,mat):
    e=groups.setdefault(g,dict(P=[],N=[],U=[],T=[],JI=[],WW=[],D1=[],D2=[],o=0,mat=mat));T=np.asarray(T)
    fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);fl=(fn*N[T].mean(1)).sum(1)<0;T=T.copy();T[fl]=T[fl][:,::-1]
    e['P'].append(P);e['N'].append(N);e['U'].append(UV);e['T'].append(T+e['o']);e['JI'].append(W4[0]);e['WW'].append(W4[1]);e['D1'].append(D1);e['D2'].append(D2);e['o']+=len(P)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
H,NK,UC,SL,SR,UL,UR=(bone['J_Bip_'+n] for n in('C_Head','C_Neck','C_UpperChest','L_Shoulder','R_Shoulder','L_UpperArm','R_UpperArm'))
def wh(P):  # szyja i glowa
    y=(P[:,1]-sc.Y0)/sc.S*100;w=ss(-5.5,.8,y);c=1-ss(-9.5,-6.,y);a=np.zeros((len(P),4),np.uint16);a[:,0]=H;a[:,1]=NK;a[:,2]=UC;q=np.zeros((len(P),4),np.float32);q[:,0]=w;q[:,2]=(1-w)*c;q[:,1]=1-q[:,0]-q[:,2];return a,q
def wc(P):  # ubranie: gorna klatka, po bokach bark i ramie
    s=0*P[:,0];a=np.zeros((len(P),4),np.uint16);a[:,0]=UC;a[:,1]=np.where(P[:,0]<0,UL,UR);q=np.zeros((len(P),4),np.float32);q[:,1]=s;q[:,0]=1-s;return a,q
rig=lambda P:(np.tile(np.array([H,0,0,0],np.uint16),(len(P),1)),np.tile(np.array([1,0,0,0],np.float32),(len(P),1)))
for i,p in enumerate(b0+teeth):
    t=i>=len(b0);n=p.name;m=p.mat;q1=p if t else find(bb,i,n);q2=p if t else find(ba,i,n);d1=q1.P-p.P if len(q1.P)==len(p.P) else 0*p.P;d2=q2.P-p.P if len(q2.P)==len(p.P) else 0*p.P
    if n not in('twarz','oko','jama'): d1=d1*0;d2=d2*0
    U=p.UV
    if m.alpha: g='M00_B_Szklo'
    elif n=='twarz': g='M00_B_Face_00_SKIN'
    elif n=='ucho': g='M00_B_Ear_SKIN'
    elif n=='oko': g='M00_B_Galka_EYE'
    elif n=='włosy' and m.tex is not None: g='M00_B_Czub_HAIR'
    else: g='M00_B_Pal_'+{'skin':'SKIN','hair':'HAIR','cloth':'CLOTH','shell':'MECH','dark':'MECH'}[m.kind]
    if n in('jama','zęby'): g='M00_B_Pal_EYE'
    if m.tex is None or m.alpha:
        c=np.array(m.col) if not m.alpha else np.array(m.tex[0,0,:3])/255;k=pidx(c);U=np.tile([(k%PAL+.5)/PAL,(k//PAL+.5)/PAL],(len(p.P),1)).astype(np.float32)
        if m.alpha: groups.setdefault('alfa',{}); 
    if g=='M00_B_Szklo': U=np.tile([.25 if m.tex[0,0,3]<100 else .75,.5],(len(p.P),1)).astype(np.float32)
    w=wc(p.P) if n=='ubranie' else wh(p.P) if n in('twarz','kabel','port','gniazdo','łata') else rig(p.P)
    add(g,p.P,p.N,U.astype(np.float32),p.T,w,d1,d2,m)
groups.pop('alfa',None)
print({k:(g['o'],sum(map(len,g['T']))) for k,g in groups.items()},'palette',len(pal))
# ---- obrazy
J['images']=[];J['textures']=[];v.I=[];J['samplers']=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497),dict(magFilter=9728,minFilter=9728)]
old=vrmio.V('/home/user/SpinalTap/packages/app/public/models/ganger.vrm')
def tex(im,s=0):
    J['images'].append(dict(name='t%d'%len(J['images'])));v.I.append(b'');v.setimg(len(v.I)-1,im);J['textures'].append(dict(source=len(v.I)-1,sampler=s));return len(J['textures'])-1
pi=np.zeros((PAL,PAL,3),np.uint8)
for k,c in enumerate(pal): pi[k//PAL,k%PAL]=c
PT=tex(Image.fromarray(pi).resize((PAL*4,PAL*4),0),1);gl=np.zeros((4,8,4),np.uint8);gl[:,:4]=(168,226,226,34);gl[:,4:]=(236,250,250,120);GT=tex(Image.fromarray(gl),1)
mats=[];mp=[]
def mat(name,t,occ=None,alpha='OPAQUE',ds=False,fac=(1,1,1)):
    m=dict(name=name,pbrMetallicRoughness=dict(baseColorTexture=dict(index=t),baseColorFactor=[*map(float,fac),1.],metallicFactor=0.,roughnessFactor=.9),alphaMode=alpha,doubleSided=ds,extensions={'KHR_materials_unlit':{}})
    if occ is not None: m['occlusionTexture']=dict(index=occ);m['extensions']={}
    if alpha=='MASK': m['alphaCutoff']=.5
    mats.append(m);q=copy.deepcopy(old.J['extensions']['VRM']['materialProperties'][0]);q['name']=name;q['textureProperties']={'_MainTex':t};mp.append(q);return len(mats)-1
def gray(b):
    b=np.asarray(b);b=b if b.ndim==2 else b[...,0];return Image.fromarray(b.clip(0,255).astype(np.uint8)).convert('RGB')
prims=[]
for g,e in groups.items():
    m=e['mat']
    if g=='M00_B_Szklo': mi=mat(g,GT,alpha='BLEND',ds=True)
    elif '_Pal_' in g: mi=mat(g,PT,ds=True)
    else:
        t=tex(Image.fromarray(np.asarray(m.tex)[...,:3]));o=tex(gray(m.bias)) if m.bias is not None else None;mi=mat(g,t,o,ds=g.endswith('EYE') or 'Czub' in g or 'Ear' in g)
    P=np.concatenate(e['P']).astype(np.float32);N=np.concatenate(e['N']).astype(np.float32);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    a=dict(POSITION=v.add(P,'VEC3'),NORMAL=v.add(N,'VEC3'),TEXCOORD_0=v.add(np.concatenate(e['U']).astype(np.float32),'VEC2'),JOINTS_0=v.add(np.concatenate(e['JI']),'VEC4'),WEIGHTS_0=v.add(np.concatenate(e['WW']),'VEC4'))
    prims.append(dict(attributes=a,indices=v.add(np.concatenate(e['T']).astype(np.uint32).ravel(),'SCALAR'),material=mi,targets=[dict(POSITION=v.add(np.concatenate(e[d]).astype(np.float32),'VEC3')) for d in('D1','D2')]))
J['meshes'][0]=dict(name='Glowa',primitives=prims,extras=dict(targetNames=['blink','a']))
# ---- cialo: bez wlosow, krawata, szyi i tego, co kryje kurtka
nb=[]
for q in J['meshes'][1]['primitives']:
    nm=old.J['materials'][q['material']]['name'];P=v.A[q['attributes']['POSITION']]
    if 'HAIR' in nm or 'Tie' in nm: continue
    T=v.A[q['indices']].reshape(-1,3);C=P[T].mean(1);X=np.abs(C[:,0]);Y=C[:,1];kill=((Y>1.33)|((Y>1.24)&(X>.150))) if 'Tops' in nm else ((Y>.95)&(X<.16))|((Y>1.24)&(X<.30))
    if 'Tops' in nm or 'SKIN' in nm: T=T[~kill]
    if not len(T): continue
    v.A.append(T.astype(np.uint32).ravel());d=dict(J['accessors'][q['indices']]);d.update(componentType=5125,count=T.size);d.pop('bufferView',None);J['accessors'].append(d)
    im=old.img(old.tex(q['material']));f=(1,1,1)
    if 'Tops' in nm: g_=np.asarray(im).astype(float);l=g_[...,:3]@[.3,.59,.11];l=l/max(np.percentile(l[g_[...,3]>200],60),1);o=np.concatenate([(l.clip(.55,1.15)[...,None]*hx('#3f5558')*255).clip(0,255),g_[...,3:]],-1);im=Image.fromarray(o.astype(np.uint8))
    if 'SKIN' in nm: a_=np.asarray(im).astype(float);w=hx('#d79e7a')/np.array([.98,.86,.80]);a_[...,:3]=(a_[...,:3]*w).clip(0,255);im=Image.fromarray(a_.astype(np.uint8))
    key=(nm,);cache=globals().setdefault('_c',{})
    if key not in cache: cache[key]=mat(nm,tex(im),alpha='MASK' if 'CLOTH' in nm else 'OPAQUE',ds='CLOTH' in nm)
    nb.append(dict(attributes=q['attributes'],indices=len(J['accessors'])-1,material=cache[key]))
J['meshes'][1]['primitives']=nb
J['materials']=mats;X=J['extensions']['VRM'];X['materialProperties']=mp
if 'texture' in X['meta']: X['meta']['texture']=PT
X['meta'].update(title='Mori B (proba)',author='proba gen22')
for g in X['blendShapeMaster']['blendShapeGroups']:
    k={'blink':(0,100),'a':(1,100),'o':(1,75),'e':(1,45),'i':(1,25),'u':(1,30)}.get(g.get('presetName'));g['binds']=[dict(mesh=0,index=k[0],weight=k[1])] if k else [];g['materialValues']=[]
J['nodes'][0]['skin']=1
v.save(OUT);import os;print(OUT,os.path.getsize(OUT)//1024,'KiB',len(mats),'mat')
