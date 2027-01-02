import json,struct,sys,hashlib
def load(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bn=b[28+n:]
    return j,bn
def acc(j,b,i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; sz={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',sz)
    return hashlib.md5(b''.join(b[o+k*st:o+k*st+sz] for k in range(a['count']))).hexdigest()+str((a['componentType'],a['type'],a['count'],a.get('normalized')))
def view(j,b,i): v=j['bufferViews'][i]; o=v.get('byteOffset',0); return hashlib.md5(b[o:o+v['byteLength']]).hexdigest()
d=sys.argv[1]
for f in ('seki.vrm','ktx2_seki.vrm'):
    (a,ab),(c,cb)=load(f'{d}/main-{f}'),load(f'{d}/pr-{f}')
    print('==',f,len(open(f'{d}/main-{f}','rb').read()),len(open(f'{d}/pr-{f}','rb').read()))
    for k in sorted(set(a)|set(c)):
        if k in('accessors','bufferViews','buffers','meshes','images'): print(k,len(a.get(k,[])),len(c.get(k,[]))); continue
        print(k,'ROWNE' if a.get(k)==c.get(k) else 'ROZNE')
    print('images', [ (x.get('name'),x.get('mimeType')) for x in a['images']]==[(x.get('name'),x.get('mimeType')) for x in c['images']], [view(a,ab,x['bufferView']) for x in a['images']]==[view(c,cb,x['bufferView']) for x in c['images']])
    used=lambda j:{n['mesh'] for n in j['nodes'] if 'mesh' in n}
    def sig(j,b,m):
        return json.dumps([{**{k:v for k,v in p.items() if k not in('attributes','indices','targets')},'attributes':{k:acc(j,b,v) for k,v in p['attributes'].items()},'indices':acc(j,b,p['indices']),'targets':[{k:acc(j,b,v) for k,v in t.items()} for t in p.get('targets',[])]} for p in m['primitives']],sort_keys=True)
    print('used',used(a),used(c))
    for i in sorted(used(a)|used(c)): print(i,a['meshes'][i]['name'],c['meshes'][i]['name'],'rowne' if sig(a,ab,a['meshes'][i])==sig(c,cb,c['meshes'][i]) else 'ROZNE')
    for j,b,n in((a,ab,'main'),(c,cb,'pr')):
        print(n,[(m['name'],len(m['primitives']),sum(j['accessors'][p['indices']]['count']//3 for p in m['primitives'])) for i,m in enumerate(j['meshes']) if i not in used(j)])
