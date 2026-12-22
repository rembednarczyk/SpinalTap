import json,struct,sys
import numpy as np
D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/poziomy/tmp/'
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
for f in ('p1.glb','p2.glb','p3.glb','p4.glb'):
    b=open(D+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(i):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); c=NC[a['type']]; t=CT[a['componentType']]
        return np.frombuffer(B,t,a['count']*c,o).reshape(-1,c)
    T={}
    for N in J['nodes']:
        if 'mesh' not in N or 'skin' not in N: continue
        js=[J['nodes'][k]['name'] for k in J['skins'][N['skin']]['joints']]
        for p in J['meshes'][N['mesh']]['primitives']:
            jo=acc(p['attributes']['JOINTS_0']); we=acc(p['attributes']['WEIGHTS_0']); ix=acc(p['indices']).ravel().astype(int).reshape(-1,3); dom=jo[np.arange(len(jo)),we.argmax(1)]
            for t in ix[:,0]:
                k=js[int(dom[t])]; k=k.replace('J_Bip_','')
                if any(x in k for x in ('Thumb','Index','Middle','Ring','Little')): k='palce'
                T[k]=T.get(k,0)+1
    print(f,sum(T.values()),dict(sorted(T.items(),key=lambda q:-q[1])))
