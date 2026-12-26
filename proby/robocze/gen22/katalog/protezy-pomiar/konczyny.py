# Wymiary kończyn i trójkąty według kości z plików VRM (tylko odczyt, bez Blendera).
import json,struct,sys
import numpy as np
P='/home/user/SpinalTap/packages/app/public/models/'
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(f):
    b=open(P+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(i):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); c=NC[a['type']]; t=CT[a['componentType']]
        s=v.get('byteStride'); 
        if s and s!=c*np.dtype(t).itemsize:
            r=np.frombuffer(B,np.uint8,(a['count']-1)*s+c*np.dtype(t).itemsize,o); return np.stack([np.frombuffer(r[k*s:k*s+c*np.dtype(t).itemsize].tobytes(),t) for k in range(a['count'])])
        return np.frombuffer(B,t,a['count']*c,o).reshape(-1,c)
    return J,acc
for f in sys.argv[1:]:
    J,acc=load(f); N=J['nodes']; par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
    def wp(i):
        p=np.zeros(3)
        while i is not None: p=p+np.array(N[i].get('translation',[0,0,0])); i=par.get(i)
        return p
    idx={n.get('name'):i for i,n in enumerate(N)}; W={k:wp(i) for k,i in idx.items() if k and k.startswith('J_')}
    d=lambda a,b: round(1000*float(np.linalg.norm(W[a]-W[b])),1)
    print('=====',f)
    for a,b in (('L_Shoulder','L_UpperArm'),('L_UpperArm','L_LowerArm'),('L_LowerArm','L_Hand'),('L_Hand','L_Middle1'),('L_Middle1','L_Middle2'),('L_Middle2','L_Middle3'),('L_Hand','L_Thumb1'),('L_Thumb1','L_Thumb2'),('L_UpperLeg','L_LowerLeg'),('L_LowerLeg','L_Foot'),('L_Foot','L_ToeBase'),('L_UpperLeg','R_UpperLeg'),('L_UpperArm','R_UpperArm')): print(a,'-',b,d('J_Bip_'+a,'J_Bip_'+b),end='; ')
    print(); print('wysokość kostki',W['J_Bip_L_Foot'][1]*1000,'palców',W['J_Bip_L_ToeBase'][1]*1000,'kolana',W['J_Bip_L_LowerLeg'][1]*1000,'biodra',W['J_Bip_L_UpperLeg'][1]*1000)
    V={};T={};tot=0;pts=[]
    for n in N:
        if 'mesh' not in n or 'skin' not in n: continue
        js=[N[k].get('name') for k in J['skins'][n['skin']]['joints']]
        for p in J['meshes'][n['mesh']]['primitives']:
            m=J['materials'][p['material']]['name']; pos=acc(p['attributes']['POSITION']); jo=acc(p['attributes']['JOINTS_0']); we=acc(p['attributes']['WEIGHTS_0']); ix=acc(p['indices']).ravel().astype(int)
            dom=jo[np.arange(len(jo)),we.argmax(1)]; tri=ix.reshape(-1,3); tot+=len(tri)
            for t in tri:
                k=(js[int(dom[t[0]])],m); T[k]=T.get(k,0)+1
            u=np.unique(ix); pts.append((m,pos[u],np.array([js[int(q)] for q in dom[u]])))
    print('trójkąty razem',tot)
    def grp(s): return sum(v for (b,m),v in T.items() if any(x in (b or '') for x in s))
    print('dłoń L',grp(['L_Hand','L_Thumb','L_Index','L_Middle','L_Ring','L_Little']),'przedramię L',grp(['L_LowerArm']),'ramię L',grp(['L_UpperArm']),'udo L',grp(['L_UpperLeg']),'podudzie L',grp(['L_LowerLeg']),'stopa L',grp(['L_Foot','L_Toe']))
    print('materiały stopy i podudzia',sorted({(m,b,v) for (b,m),v in T.items() if b and any(x in b for x in ('L_Foot','L_Toe','L_LowerLeg'))}))
    # przekroje: odległość od osi kości w plastrach, w czterech kierunkach
    def sec(a,b,own,mats,side):
        A,Bb=W['J_Bip_'+a],W['J_Bip_'+b]; L=np.linalg.norm(Bb-A); e=(Bb-A)/L
        for q in (.05,.2,.35,.5,.65,.8,.95):
            r=[]
            for m,pp,bb in pts:
                if not any(x in m for x in mats): continue
                s=(pp-A)@e; ok=(abs(s-q*L)<.012)&np.isin(bb,own); r+= [pp[ok]-A-np.outer(s[ok],e)]
            r=np.concatenate(r) if r else np.zeros((0,3))
            if len(r)==0: print('  %.2f brak'%q); continue
            o=lambda k,sg: round(1000*float((r[:,k]*sg).max()))
            if side=='noga': print('  %3.0f mm: przód %d tył %d zewn %d wewn %d'%(q*L*1000,o(2,FR),o(2,-FR),o(0,SX),o(0,-SX)))
            else: print('  %3.0f mm: góra %d dół %d przód %d tył %d'%(q*L*1000,o(1,1),o(1,-1),o(2,FR),o(2,-FR)))
    SX=np.sign(W['J_Bip_L_UpperLeg'][0]); FR=np.sign(W['J_Bip_L_ToeBase'][2]-W['J_Bip_L_Foot'][2])
    print('strona lewa x',SX,'przód z',FR)
    for a,b,own,s in (('L_UpperArm','L_LowerArm',['J_Bip_L_UpperArm','J_Bip_L_LowerArm','J_Bip_L_Shoulder'],'reka'),('L_LowerArm','L_Hand',['J_Bip_L_LowerArm','J_Bip_L_Hand','J_Bip_L_UpperArm'],'reka'),('L_UpperLeg','L_LowerLeg',['J_Bip_L_UpperLeg','J_Bip_L_LowerLeg','J_Sec_L_UpperLeg','J_Bip_C_Hips'],'noga'),('L_LowerLeg','L_Foot',['J_Bip_L_LowerLeg','J_Bip_L_Foot','J_Bip_L_UpperLeg'],'noga')):
        for M in (['SKIN'],['Bottoms','Pants'] if s=='noga' else ['Tops']):
            print(a,M); sec(a,b,own,M,s)
    for m,pp,bb in pts:
        ok=np.isin(bb,['J_Bip_L_Foot','J_Bip_L_ToeBase'])
        if ok.any(): q=pp[ok]*1000; print('stopa',m,'min',q.min(0).round(),'max',q.max(0).round())
