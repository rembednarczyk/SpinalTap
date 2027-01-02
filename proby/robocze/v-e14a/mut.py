import json,struct,subprocess,os,sys,time
W=os.path.dirname(os.path.abspath(__file__))+'/wt'; M=W+'/packages/app/public/models/'
def rd(f):
    b=open(M+f,'rb').read(); n=struct.unpack_from('<I',b,12)[0]; return json.loads(b[20:20+n]),bytearray(b[20+n:])
def wr(f,j,rest):
    t=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode(); t+=b' '*(-len(t)%4)
    open(M+f,'wb').write(struct.pack('<4sIIII',b'glTF',2,20+len(t)+len(rest),len(t),0x4E4F534A)+t+bytes(rest))
def node(f):
    def g():
        j,r=rd(f); next(n for n in j['nodes'] if 'mesh' not in n and 'children' not in n)['mesh']=len(j['meshes'])-1; wr(f,j,r)
    return g
def zone(d,which):
    def g():
        j,r=rd('seki.vrm'); z=j['meshes'][-1]['primitives'][which]['extras']['strefy']; k=list(z)[1]; z[k][1]+=d; wr('seki.vrm',j,r)
    return g
def order():
    j,r=rd('seki.vrm'); j['meshes'][-1]['primitives'][1]['extras']['warstwa']=1; wr('seki.vrm',j,r)
def other():
    j,r=rd('mori.vrm'); j['meshes'].append({'name':'Cialo.baked','primitives':[j['meshes'][0]['primitives'][0]]}); wr('mori.vrm',j,r)
def off(j,i):
    a=j['accessors'][i]; return 8+j['bufferViews'][a['bufferView']].get('byteOffset',0)+a.get('byteOffset',0)
def weight():
    j,r=rd('seki.vrm'); q=j['meshes'][-1]['primitives'][1]; o=off(j,q['attributes']['WEIGHTS_0']); ps=off(j,q['attributes']['POSITION'])
    n=j['accessors'][q['attributes']['WEIGHTS_0']]['count']
    for i in range(n): struct.pack_into('<4f',r,o+16*i,1,0,0,0)
    wr('seki.vrm',j,r)
def hole():
    j,r=rd('seki.vrm'); q=j['meshes'][-1]['primitives'][0]; j['accessors'][q['indices']]['count']-=3; z=q['extras']['strefy']; z[list(z)[-1]][1]-=1; wr('seki.vrm',j,r)
def text(f,a,b):
    def g():
        p=W+'/'+f; s=open(p).read(); assert s.count(a)==1,(a,s.count(a)); open(p,'w').write(s.replace(a,b))
    return g
wb='tools/blender/characters/seki/wholebody.py'
E='packages/engine/test/base-layer.test.ts'; P='tools/blender/test/base-layer.test.ts'
L=[('siatka ciala na wezle (seki.vrm)',E,node('seki.vrm')),('siatka ciala na wezle (ktx2)',E,node('ktx2/seki.vrm')),('strefa o trojkat dluzsza',E,zone(1,0)),('strefa warstwy o trojkat krotsza',E,zone(-1,1)),('warstwa 1 zamiast 0',E,order),('warstwa w mori.vrm',E,other),('warstwa na innych kosciach',E,weight),('dziura w skorze',E,hole),
('wagi nowego punktu zamienione',P,text(wb,'((e[0], 1 - k), (e[1], k))','((e[0], k), (e[1], 1 - k))')),('uv nowego punktu zamienione',P,text(wb,'* k)\n        if len(names) == 3','* (1 - k))\n        if len(names) == 3'))]
for n,t,g in L:
    subprocess.run(['git','checkout','-q','--','packages/app/public/models','tools/blender'],cwd=W,check=True); g(); s=time.time()
    r=subprocess.run(['pnpm','exec','vitest','run',t,'--no-fsModuleCache'],cwd=W,capture_output=True,text=True,env={**os.environ,'VITEST_MAX_WORKERS':'2','NO_COLOR':'1'})
    f=[l.strip() for l in (r.stdout+r.stderr).splitlines() if l.strip().startswith(('×','FAIL'))]
    print(n,'| PADA' if r.returncode else '| PRZEZYWA',round(time.time()-s),'s |',' ; '.join(f[:2])[:260],flush=True)
subprocess.run(['git','checkout','-q','--','packages/app/public/models','tools/blender'],cwd=W,check=True)
