import subprocess, sys, os, time
from concurrent.futures import ThreadPoolExecutor
from queue import Queue
SP='/tmp/claude-0/s/999399459739/scratchpad'
G='tools/blender/garments/'; C='tools/blender/characters/'
M=[
('widoki danych rzadkich nieprzenumerowane',G+'finish.py',"    views += [(x['sparse'][k], 'bufferView') for x in tree['accessors'] if 'sparse' in x for k in ('indices', 'values')]\n",""),
('tekstury cienia nieprzenumerowane',G+'finish.py',"for k in ('occlusionTexture', 'normalTexture', 'emissiveTexture') if m.get(k)","for k in () if m.get(k)"),
('pas szyi odwrocony',C+'neckseam.py',"    if face_n[:, 1].sum() < 0:","    if face_n[:, 1].sum() > 0:"),
('normalne rzedow szyi stare',C+'neckseam.py',"np.where(low_rows, 1, 0)","np.where(low_rows, 0, 0)"),
('szyja nie pod tkanina',C+'neckseam.py',"out[low_rows] = under(moved, cloth)","out[low_rows] = moved"),
('skora przy krawedzi buta wycieta',G+'garmentbuild.py',"- SHAFT).any(1)] for t in left]","- SHAFT).all(1)] for t in left]"),
('stara skora zostaje obok zszytej',G+'garmentbuild.py',"if not any(x is y for y in skins)]\n        q['attributes']","if x is not q]\n        q['attributes']"),
('glowa z bufora sprzed zmian',G+'garmentbuild.py',"        glb.bin = bytes(blob)\n        finish.head","        finish.head"),
('spod obcasa odwrocony',G+'shoes.py',"[:, 1].sum() > 0:\n        floor","[:, 1].sum() < 0:\n        floor"),
('podeszwa bez cieni szwow',G+'shoes.py',"np.repeat([0, .0012, .010, .0030, .004], m)","np.repeat([.02, .02, .02, .02, .02], m)"),
('granice polozen dloni stare',C+'hands.py',"    glb.limit(body.at['POSITION'])\n",""),
('normalne nadgarstka stare',C+'hands.py',"p[own], n[own] = q[own], m[own]","p[own] = q[own]"),
('pierscien skory szerszy niz pas',G+'garmentbuild.py',"< neckseam.WIDE).all(1)","< neckseam.WIDE).any(1)"),
('kosci dloni nie przesuniete',C+'hands.py',"    bodybuild.move_bones(blob, glb, Joints({names[i]: joints[i] for i in hands}), None)\n",""),
]
q=Queue(); [q.put(f'{SP}/{w}') for w in ('v-e4k','v-e4k-m2')]
T=G+'test/'
def go(m):
    name,f,a,b=m; w=q.get(); p=f'{w}/{f}'; s=open(p).read(); t=time.time()
    try:
        assert s.count(a)==1,(name,s.count(a))
        open(p,'w').write(s.replace(a,b))
        env={**os.environ,'SEKI_GLOWA':f'{SP}/v-e4k-out/glowa.vrm','OMP_NUM_THREADS':'1'}
        rs=[subprocess.run([sys.executable,'-I',T+x[0],*x[1:]],cwd=w,env=env,capture_output=True,text=True) for x in (('test_whole.py','Numbers','Steps','Files'),('test_built.py',))]
        bad=[l.split(' (')[0] for r in rs for l in r.stderr.splitlines() if l.startswith(('FAIL:','ERROR:'))]
        out=('PADA' if any(r.returncode for r in rs) else 'PRZECHODZI')+f' {name}: {list(dict.fromkeys(bad))[:4]} {time.time()-t:.0f}s'
    except AssertionError as e: out=f'BLAD {e}'
    finally:
        open(p,'w').write(s); q.put(w)
    print(out,flush=True)
with ThreadPoolExecutor(2) as ex: list(ex.map(go,M))
print('KONIEC')
