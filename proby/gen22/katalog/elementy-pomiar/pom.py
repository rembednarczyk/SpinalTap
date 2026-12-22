# Wymiary glowy, szyi i tulowia oraz strefy ruchu mimiki z plikow VRM (tylko odczyt).
import json,struct,sys,numpy as np,re
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
for f in sys.argv[1:]:
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[20+n+8:]
    def acc(i):
        a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']] if 'bufferView' in a else None
        k=NC[a['type']];t=CT[a['componentType']]
        if bv is None: out=np.zeros((a['count'],k),t)
        else:
            o=bv.get('byteOffset',0)+a.get('byteOffset',0);s=bv.get('byteStride',0) or k*t().itemsize
            out=np.ndarray((a['count'],k),t,B,o,(s,t().itemsize)).copy()
        if 'sparse' in a:
            sp=a['sparse'];c=sp['count'];bi=j['bufferViews'][sp['indices']['bufferView']];bvv=j['bufferViews'][sp['values']['bufferView']]
            it=CT[sp['indices']['componentType']]
            ii=np.frombuffer(B,it,c,bi.get('byteOffset',0)+sp['indices'].get('byteOffset',0))
            vv=np.frombuffer(B,t,c*k,bvv.get('byteOffset',0)+sp['values'].get('byteOffset',0)).reshape(c,k);out[ii]=vv
        return out
    N=j['nodes'];P=[None]*len(N)
    def walk(i,p):
        t=np.array(N[i].get('translation',[0,0,0]));P[i]=p+t
        for c in N[i].get('children',[]):walk(c,P[i])
    for r in j['scenes'][0]['nodes']:walk(r,np.zeros(3))
    pos={x.get('name'):P[i] for i,x in enumerate(N)}
    print('=====',f.split('/')[-1])
    for k in ['J_Bip_C_Hips','J_Bip_C_Spine','J_Bip_C_Chest','J_Bip_C_UpperChest','J_Bip_C_Neck','J_Bip_C_Head','J_Adj_L_FaceEye','J_Bip_L_Shoulder','J_Bip_L_UpperArm']:
        if k in pos: print(k,np.round(pos[k]*1000).astype(int))
    skin=[];hair=[];top=[];face=[]
    for m in j['meshes']:
        for p in m['primitives']:
            nm=j['materials'][p['material']]['name'];v=acc(p['attributes']['POSITION']);idx=np.unique(acc(p['indices']))
            if re.search('_SKIN',nm): skin.append(v[idx])
            if re.search('HAIR',nm): hair.append(v[idx])
            if re.search('Tops|Onepi|Accessory',nm,re.I): top.append(v[idx])
    skin=np.vstack(skin);hair=np.vstack(hair) if hair else np.zeros((0,3));top=np.vstack(top) if top else np.zeros((0,3))
    H=pos['J_Bip_C_Head'];Nk=pos['J_Bip_C_Neck'];E=pos['J_Adj_L_FaceEye']
    fz=np.sign(E[2]-H[2])  # przod
    def sl(name,y,h=.008,xm=.14):
        out=[name,'y=%d'%round(y*1000)]
        for lab,A in(('skora',skin),('wlosy',hair),('gora',top)):
            s=A[(abs(A[:,1]-y)<h)&(abs(A[:,0])<xm)] if len(A) else A
            if len(s): out.append('%s szer %d przod %d tyl %d'%(lab,round((s[:,0].max()-s[:,0].min())*1000),round((s[:,2]*fz).max()*1000-H[2]*fz*1000),round((s[:,2]*fz).min()*1000-H[2]*fz*1000)))
        print(' | '.join(out))
    ey=E[1]
    sl('oczy',ey);sl('nad okiem +40',ey+.04);sl('usta -55',ey-.055)
    sl('szyja srodek',(H[1]+Nk[1])/2);sl('szyja dol',Nk[1]);sl('obojczyk',Nk[1]-.03,xm=.2)
    U=pos['J_Bip_C_UpperChest'];C=pos['J_Bip_C_Chest'];S=pos['J_Bip_C_Spine']
    sl('gorna klatka',U[1],xm=.16);sl('klatka',C[1],xm=.17);sl('talia',S[1],xm=.17)
    fs=skin[skin[:,1]>H[1]]; print('czubek skory',round(fs[:,1].max()*1000),'czubek wlosow',round(hair[:,1].max()*1000) if len(hair) else '-')
    # mimika
    bs=j['extensions'].get('VRM',{}).get('blendShapeMaster',{}).get('blendShapeGroups',[])
    for g in bs:
        if g.get('presetName') not in('blink','a','i','u','e','o'):continue
        D={}
        for bd in g['binds']:
            for p in j['meshes'][bd['mesh']]['primitives']:
                nm=j['materials'][p['material']]['name']
                if '_Face_00_SKIN' not in nm and '_Face' not in nm: continue
                if not re.search('SKIN',nm): continue
                T=p['targets'][bd['index']];d=acc(T['POSITION'])*bd['weight']/100;v=acc(p['attributes']['POSITION'])
                idx=np.unique(acc(p['indices']));L=np.linalg.norm(d[idx],axis=1);q=v[idx][L>.0005]
                if len(q): print('mim',g['presetName'],'max mm %.1f'%(L.max()*1000),'x do %d'%round(abs(q[:,0]).max()*1000),'y wzgl oka %d..%d'%(round((q[:,1].min()-ey)*1000),round((q[:,1].max()-ey)*1000)),'z min %d'%round(((q[:,2]*fz).min()-H[2]*fz)*1000))
