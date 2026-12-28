import sys,json,struct,numpy as np
def czyt(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bn=b[28+n:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]
        dt=np.dtype({5126:'<f4',5123:'<u2',5121:'u1',5120:'i1'}[a['componentType']]); k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        s=v.get('byteStride') or dt.itemsize*k; o=v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(np.frombuffer(bn,np.uint8)[o+np.arange(a['count'])[:,None]*s+np.arange(dt.itemsize*k)].tobytes(),dt).reshape(-1,k).astype(float)
    return j,acc
def siatki(f):
    j,acc=czyt(f); o={}
    for n in j['nodes']:
        if 'mesh' in n:
            m=j['meshes'][n['mesh']]; p=m['primitives'][0]; a=p['attributes']; sk=j['skins'][n['skin']]; ibm=acc(sk['inverseBindMatrices']).reshape(-1,4,4)
            kos=[j['nodes'][i]['name'] for i in sk['joints']]; poz=np.array([j['nodes'][i]['translation'] for i in sk['joints']])
            P=acc(a['POSITION']); s=ibm[0,0,0]; P=(P/65535*s if s!=1 else P)+ibm[0,3,:3]+poz[0]
            o[m['name']]=dict(P=P,N=acc(a['NORMAL'])/127,U=acc(a['TEXCOORD_0'])/65535,J=acc(a['JOINTS_0']).astype(int),W=acc(a['WEIGHTS_0'])/255,T=acc(p['indices']).astype(int).reshape(-1,3),kosci=kos,poz=poz)
    return o
if __name__=='__main__':
    S='/tmp/claude-0/s/999399459739/scratchpad/pm/plecak/'
    n=siatki(sys.argv[1])
    for c,r in (('child','dziecko-civilian'),('civilian','dorosly-wlosy-civilian'),('ganger','dorosly-ganger'),('kaito','dorosly-kaito')):
        for L in range(4):
            a,b=n[f'{c}-L{L}'],siatki(S+f'ref/plecak-2-{r}-L{L}.glb')['modyfikacja']
            wa,wb=[np.zeros((len(x['P']),400)) for x in (a,b)]; al=sorted(set(a['kosci'])|set(b['kosci']))
            for x,w in ((a,wa),(b,wb)):
                for i in range(4): np.add.at(w,(np.arange(len(w)),np.array([al.index(k) for k in x['kosci']])[x['J'][:,i]]),x['W'][:,i])
            print(c,L,(a['T']==b['T']).all(),*(round(float(np.abs(a[k]-b[k]).max()),6) for k in 'PNU'),np.abs(wa-wb).max())
