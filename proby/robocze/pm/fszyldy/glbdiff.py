import json,struct,sys
def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]), b[20+n+8:]
(a,ab),(c,cb)=load(sys.argv[1]),load(sys.argv[2])
print('json równy:',a==c,'długość bin',len(ab),len(cb))
diff=[i for i in range(min(len(ab),len(cb))) if ab[i]!=cb[i]]
print('różnych bajtów',len(diff))
hit={}
for k,v in enumerate(a['bufferViews']):
    o=v.get('byteOffset',0); n=sum(o<=i<o+v['byteLength'] for i in diff)
    if n: hit[k]=n
acc={i:x for i,x in enumerate(a['accessors'])}
for mi,m in enumerate(a['meshes']):
    for p in m['primitives']:
        for s,i in p['attributes'].items():
            if acc[i]['bufferView'] in hit: print(m.get('name'),s,hit[acc[i]['bufferView']])
