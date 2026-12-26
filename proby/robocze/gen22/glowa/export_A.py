"""Droga A jako plik VRM: ganger.vrm z podmienionymi pozycjami, kształtami, teksturami; kosmyki i okulary na kości głowy."""
from Ab import *
import io,struct,copy,hashlib
from lib import P as SRC
raw=open(SRC,'rb').read();n,=struct.unpack_from('<I',raw,12);j=json.loads(raw[20:20+n]);BIN=bytearray(raw[20+n+8:]);
def view(b,target=None):
    while len(BIN)%4: BIN.append(0)
    v={'buffer':0,'byteOffset':len(BIN),'byteLength':len(b)}
    if target: v['target']=target
    BIN.extend(b);j['bufferViews'].append(v);return len(j['bufferViews'])-1
def acc(a,typ,ct,target=34962):
    a=np.ascontiguousarray(a);d={'bufferView':view(a.tobytes(),target),'componentType':ct,'count':len(a) if typ!='SCALAR' else a.size,'type':typ}
    if typ=='VEC3': d['min']=[float(x) for x in a.min(0)];d['max']=[float(x) for x in a.max(0)]
    j['accessors'].append(d);return len(j['accessors'])-1
def tex(a,q=None):
    im=Image.fromarray(a);im=im if a[...,3].min()<255 else im.convert('RGB');im=im.resize((1024,1024),3) if im.width>1024 else im
    f=io.BytesIO();im.save(f,'PNG',optimize=True);j['images'].append({'bufferView':view(f.getvalue()),'mimeType':'image/png'});j['textures'].append({'source':len(j['images'])-1,'sampler':0});return len(j['textures'])-1
ps=build();mats=j['materials']
def setmat(i,m,mode=None):
    pb=mats[i]['pbrMetallicRoughness']
    if m.tex is not None: pb['baseColorTexture']={'index':tex(m.tex)}
    pb['baseColorFactor']=[float(v) for v in m.col]
    if mode: mats[i]['alphaMode']=mode
byname={}
for p in ps: byname.setdefault(p.name,p)
for i,m in enumerate(list(mats)):
    if m['name'] in byname and 'Tops' not in m['name']: setmat(i,byname[m['name']].mat,'MASK' if 'HAIR' in m['name'] else None)
# pozycje i kształty twarzy
m=j['meshes'][0];a0=m['primitives'][0]['attributes'];X=ACC(a0['POSITION']).copy()
part=[np.zeros(len(X),bool) for _ in range(4)]
def idx(p): return np.unique(ACC(p['indices']))
nm=lambda p:mats[p['material']]['name']
iris=np.zeros(len(X),bool);mouth=iris.copy();skin=iris.copy()
for p in m['primitives']:
    k=idx(p)
    if 'Iris' in nm(p) or 'Highl' in nm(p): iris[k]=True
    if 'Mouth' in nm(p): mouth[k]=True
    if 'Face_00_SKIN' in nm(p): skin[k]=True
def full(X0,slit):
    Q=smirk(deform(X0),X0)
    for s in(-1,1):
        k=iris&(X[:,0]*s>0);c=(X[k].min(0)+X[k].max(0))/2;cd=smirk(deform(c[None]),c[None])[0];Q[k]=cd+(X0[k]-c)*[.86,.86,1]+[0,.0012,0]
    Q[mouth,2]+=.0022;Q[slit,1]-=.0006;return Q
S_,_=cyl(smirk(deform(X),X));slit=skin&(np.abs(S_)<.0285)&(np.abs(X[:,1]-1.5362)<.00025)&(X[:,2]<-.08)
Q=full(X,slit);T=np.concatenate([ACC(p['indices']).reshape(-1,3) for p in m['primitives']]).astype(int)
pa=acc(Q.astype('<f4'),'VEC3',5126);na=acc(normals(Q,T),'VEC3',5126);tg=[]
for i,t in enumerate(m['primitives'][0]['targets']):
    d=ACC(t['POSITION']).copy()
    if i==0: w=((X[:,1]-1.617)/.010).clip(0,1);d=d*(1-w*w*(3-2*w))[:,None]
    tg.append({'POSITION':acc((full(X+d,slit)-Q).astype('<f4'),'VEC3',5126)})
m['primitives']=[p for p in m['primitives'] if not any(q in nm(p) for q in('Brow','Eyelash'))]
for p in m['primitives']: p['attributes']['POSITION']=pa;p['attributes']['NORMAL']=na;p['targets']=copy.deepcopy(tg)
# włosy dawcy z zakolami w alfie zostają; kosmyki i okulary jako nowe siatki na kości głowy
b=j['meshes'][1]['primitives'];body=b[0]['attributes'];Xb=ACC(body['POSITION']).copy();hs=[p for p in b if 'HAIR' in nm(p) or 'Body_00_SKIN' in nm(p)]
k=np.unique(np.concatenate([idx(p) for p in hs]));Xb[k]=smirk(deform(Xb[k]),Xb[k]);pb_=acc(Xb.astype('<f4'),'VEC3',5126)
for p in b: p['attributes']['POSITION']=pb_
head=next(i for i,q in enumerate(j['nodes']) if q.get('name')=='J_Bip_C_Head')
joint=j['skins'][1]['joints'].index(head)
def add(name,parts,mode):
    P_=np.concatenate([p.P for p in parts]);N_=np.concatenate([p.N for p in parts]);U_=np.concatenate([p.UV for p in parts]);o=0;T_=[]
    for p in parts: T_.append(p.T+o);o+=len(p.P)
    J_=np.zeros((o,4),'<u2');J_[:,0]=joint;W=np.zeros((o,4),'<f4');W[:,0]=1
    mats.append({'name':name,'pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.9},'doubleSided':True,'alphaMode':mode});setmat(len(mats)-1,parts[0].mat,mode)
    VR=j['extensions']['VRM']['materialProperties'];VR.append(dict(copy.deepcopy(VR[-1]),name=name))
    b.append({'attributes':{'POSITION':acc(P_.astype('<f4'),'VEC3',5126),'NORMAL':acc(N_.astype('<f4'),'VEC3',5126),'TEXCOORD_0':acc(U_.astype('<f4'),'VEC2',5126),'JOINTS_0':acc(J_,'VEC4',5123),'WEIGHTS_0':acc(W,'VEC4',5126)},'indices':acc(np.concatenate(T_).astype('<u4').ravel(),'SCALAR',5125,34963),'material':len(mats)-1})
add('Kosmyki_HAIR',[p for p in ps if p.name=='kosmyki'],'OPAQUE')
add('Okulary',[p for p in ps if p.name in('okulary','zausznik','mostek')],'OPAQUE');add('Szkla',[p for p in ps if p.name=='odblask'],'BLEND')
while len(BIN)%4: BIN.append(0)
j['buffers'][0]['byteLength']=len(BIN);js=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
out=struct.pack('<4sII',b'glTF',2,28+len(js)+len(BIN))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(BIN),0x004E4942)+bytes(BIN)
open(D+'mori_glowa_A.vrm','wb').write(out);print(len(raw),len(out),hashlib.sha256(out).hexdigest()[:16])
