import json,struct,sys,os,numpy as np,hashlib
R='/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/packages/app/public/models/'
CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(f):
    b=open(R+f,'rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);bn=b[20+l+8:]
    return j,bn
def acc(j,bn,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);n=N[a['type']];d=np.dtype('<'+CT[a['componentType']])
    st=v.get('byteStride',0) or n*d.itemsize
    if st==n*d.itemsize: return np.frombuffer(bn,d,a['count']*n,o).reshape(-1,n)
    return np.stack([np.frombuffer(bn,d,n,o+k*st) for k in range(a['count'])])
def imsize(b):
    if b[:4]==b'\x89PNG': return struct.unpack('>II',b[16:24])
    i=2
    while i<len(b):
        m=b[i+1];L=struct.unpack('>H',b[i+2:i+4])[0]
        if 0xC0<=m<=0xCF and m not in(0xC4,0xC8,0xCC): return struct.unpack('>HH',b[i+5:i+9])[::-1]
        i+=2+L
if __name__=='__main__':
    faces={}
    for f in sorted(x for x in os.listdir(R) if x.endswith('.vrm')):
        j,bn=load(f);tri=0;bym={};mem=0
        used=set()
        for m in j['meshes']:
            for p in m['primitives']:
                t=j['accessors'][p['indices']]['count']//3;tri+=t
                mt=j['materials'][p['material']];nm=mt['name'];bym[nm]=bym.get(nm,0)+t
                x=mt.get('pbrMetallicRoughness',{}).get('baseColorTexture')
                if x: used.add(j['textures'][x['index']]['source'])
        for i in used:
            im=j['images'][i];v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);w,h=imsize(bn[o:o+v['byteLength']]);mem+=w*h*4*4/3
        print(f,os.path.getsize(R+f),'tri',tri,'mat',len(j['materials']),'nodes',len(j['nodes']),'texMiB %.1f'%(mem/2**20))
        for k,v in bym.items(): print('    ',k,v)
        for m in j['meshes']:
            if 'ace' in m['name']:
                p=m['primitives'][0];P=acc(j,bn,p['attributes']['POSITION']);U=acc(j,bn,p['attributes']['TEXCOORD_0'])
                faces[f]=(P,U);print('   face',m['name'],P.shape,hashlib.sha1(P.tobytes()).hexdigest()[:8], P.min(0),P.max(0))
    ks=list(faces)
    for a in ks:
        for b in ks:
            if a<b and faces[a][0].shape==faces[b][0].shape:
                d=np.linalg.norm((faces[a][0]-faces[a][0].mean(0))-(faces[b][0]-faces[b][0].mean(0)),axis=1)*1000
                print(a,b,'faceverts diff mm mean %.2f max %.2f'%(d.mean(),d.max()))
