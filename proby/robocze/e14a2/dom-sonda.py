"""Ciało wypchnięte o ile mm z tyłu na pośladkach: czy test kroju to widzi."""
import json,os,shutil,struct,subprocess,sys
import numpy as np
W='/home/user/SpinalTap/.claude/worktrees/rysunek'; mm=float(sys.argv[1]); at=f'/dev/shm/e14a2-sonda-{sys.argv[1]}'
shutil.rmtree(at,ignore_errors=True); os.makedirs(at+'/packages/app/public/models'); os.makedirs(at+'/tools/blender')
for d in ('characters','garments'): shutil.copytree(f'{W}/tools/blender/{d}',f'{at}/tools/blender/{d}',ignore=shutil.ignore_patterns('__pycache__'))
M=W+'/packages/app/public/models/'
for f in os.listdir(M):
    if f!='seki.vrm': os.symlink(M+f,at+'/packages/app/public/models/'+f)
b=bytearray(open(M+'seki.vrm','rb').read()); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(bytes(b[20:20+n]))
moved=0
for q in next(m for m in j['meshes'] if m['name']=='Cialo.baked')['primitives']:
    a=j['accessors'][q['attributes']['POSITION']]; v=j['bufferViews'][a['bufferView']]
    p=np.frombuffer(b,'<f4',a['count']*3,28+n+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3); p.flags.writeable or None
    k=(p[:,2]>.03)&(p[:,1]>.72)&(p[:,1]<.90)&(np.abs(p[:,0])<.16); moved+=k.sum(); w=np.sin((p[:,1]-.72)/.18*np.pi).clip(0,1)
    q2=p.copy(); q2[k,2]+=mm/1000*w[k]; off=28+n+v.get('byteOffset',0)+a.get('byteOffset',0); b[off:off+q2.nbytes]=q2.astype('<f4').tobytes()
open(at+'/packages/app/public/models/seki.vrm','wb').write(b)
r=subprocess.run(['python3','-I',at+'/tools/blender/characters/test/test_wardrobe.py','Trousers'],capture_output=True,text=True)
print(mm,'punkty',moved,'kod',r.returncode,[l for l in r.stderr.splitlines() if l.startswith(('FAIL','ERROR','Assert','Ran'))]); shutil.rmtree(at)
