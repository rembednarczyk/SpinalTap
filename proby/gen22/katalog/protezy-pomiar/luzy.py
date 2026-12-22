# Luz ręki do tułowia przy ręce opuszczonej, luz między udami, najwcześniejszy początek osłony po stronie zgięcia. Tylko odczyt VRM.
import json,struct,sys
import numpy as np
P='/home/user/SpinalTap/packages/app/public/models/'
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(f):
    b=open(P+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(i):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); c=NC[a['type']]; t=CT[a['componentType']]
        s=v.get('byteStride') or c*np.dtype(t).itemsize; k=np.dtype(t).itemsize*c
        r=np.frombuffer(B,np.uint8,(a['count']-1)*s+k,o); ix=np.arange(a['count'])[:,None]*s+np.arange(k)[None]
        return np.frombuffer(r[ix].tobytes(),t).reshape(-1,c)
    return J,acc
for f in ('ganger.vrm','base-female.vrm'):
    J,acc=load(f); N=J['nodes']; par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
    def wp(i):
        p=np.zeros(3)
        while i is not None: p=p+np.array(N[i].get('translation',[0,0,0])); i=par.get(i)
        return p
    W={n.get('name'):wp(i)*1000 for i,n in enumerate(N) if n.get('name','').startswith('J_')}
    S=[]
    for n in N:
        if 'mesh' not in n or 'skin' not in n: continue
        js=[N[k].get('name') for k in J['skins'][n['skin']]['joints']]
        for p in J['meshes'][n['mesh']]['primitives']:
            m=J['materials'][p['material']]['name']
            if not any(k in m for k in ('Body','Tops','Bottoms','Shoes')): continue
            pos=acc(p['attributes']['POSITION'])*1000; jo=acc(p['attributes']['JOINTS_0']); we=acc(p['attributes']['WEIGHTS_0']); ix=acc(p['indices']).ravel().astype(int).reshape(-1,3)
            dom=np.array(js)[jo[np.arange(len(jo)),we.argmax(1)]]
            # próbki na trójkątach, żeby rzadka siatka dawała ciągły przekrój
            T=pos[ix]; g=[(a,b,1-a-b) for a in np.linspace(0,1,7) for b in np.linspace(0,1-a,7)]
            q=np.concatenate([a*T[:,0]+b*T[:,1]+c*T[:,2] for a,b,c in g]); d=np.tile(dom[ix[:,0]],len(g)); S.append((m,q,d))
    sx=np.sign(W['J_Bip_L_UpperArm'][0]); fz=np.sign(W['J_Bip_L_ToeBase'][2]-W['J_Bip_L_Foot'][2])
    sh,el,ha=W['J_Bip_L_UpperArm'],W['J_Bip_L_LowerArm'],W['J_Bip_L_Hand']; lu=np.linalg.norm(el-sh); ll=np.linalg.norm(ha-el)
    print('=====',f,'bark x',abs(sh[0]).round(),'y',sh[1].round(),'z',(sh[2]*fz).round())
    tors=lambda d: np.array([('L_UpperArm' not in b and 'L_LowerArm' not in b and 'L_Hand' not in b and not any(k in b for k in ('L_Thumb','L_Index','L_Middle','L_Ring','L_Little'))) for b in d])
    for deg in (6,8,18,25):
        out=[]
        for s in range(60,int(lu+ll)+180,40):
            x=abs(sh[0])+s*np.sin(np.radians(deg)); y=sh[1]-s*np.cos(np.radians(deg)); r=[]
            for m,q,d in S:
                k=tors(d)&(abs(q[:,1]-y)<12)&(abs((q[:,2]-sh[2]))<70)
                if k.any(): r.append((q[k][:,0]*sx).max())
            out.append((s,round(x-max(r)) if r else None))
        print('ręka %2d st. od pionu, luz od osi kości do ciała lub ubrania: '%deg,out)
    # uda
    for y0 in (.1,.25,.4,.6,.8):
        h,k=W['J_Bip_L_UpperLeg'],W['J_Bip_L_LowerLeg']; y=h[1]+(k[1]-h[1])*y0; r=[]
        x=h[0]*sx+(k[0]-h[0])*sx*y0
        print('udo %.0f%%: oś %d mm od środka ciała'%(y0*100,x),end='; ')
    print()
    def sec(a,b,own,ax,sg,mats):
        A,Bb=W[a],W[b]; L=np.linalg.norm(Bb-A); e=(Bb-A)/L; o=[]
        for s in range(10,int(L),20):
            r=[]
            for m,q,d in S:
                if not any(k in m for k in mats): continue
                t=(q-A)@e; k=(abs(t-s)<10)&np.isin(d,own); 
                if k.any(): r.append(((q[k]-A-np.outer(t[k],e))[:,ax]*sg).max())
            o.append((s,max(r) if r else 0))
        return L,o
    par_={'łokieć':(('J_Bip_L_UpperArm','J_Bip_L_LowerArm','J_Bip_L_Hand'),2,fz),'kolano':(('J_Bip_L_UpperLeg','J_Bip_L_LowerLeg','J_Bip_L_Foot'),2,-fz)}
    for st,((a,b,c),ax,sg) in par_.items():
        own=[a,b,c,a.replace('Bip','Sec')]
        for nazwa,mats in (('skóra',['SKIN']),('z ubraniem',['SKIN','Tops','Bottoms'])):
            L1,o1=sec(a,b,own,ax,sg,mats); L2,o2=sec(b,c,own,ax,sg,mats)
            for th in (90,110,125,136,151):
                t=np.tan(np.radians((180-th)/2)); g=max([L1-s for s,r in o1 if r>(L1-s)*t],default=0); d=max([s for s,r in o2 if r>s*t],default=0)
                print('%s %s zgięcie %d: człon górny koliduje do %d mm od osi, dolny do %d mm (nachylenie %.2f)'%(st,nazwa,th,g,d,t))
