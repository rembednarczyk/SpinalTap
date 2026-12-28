import subprocess, sys, os, json, time
from concurrent.futures import ThreadPoolExecutor
from queue import Queue
SP='/tmp/claude-0/s/999399459739/scratchpad'
G='tools/blender/garments/'; C='tools/blender/characters/'
M=[
('dlonie nie podlaczone w budowie',G+'garmentbuild.py',"own_hands = hands.fitted(glb, body) if entire else None","own_hands = {}"),
('pierscien skory pod pasem usuniety',G+'garmentbuild.py',"        left[0] = np.unique(np.concatenate([left[0], body.t[near]]), axis=0)","        pass"),
('buty z kolumnami obrazka ubrania',G+'garmentbuild.py',"own_columns if k == 'Shoes' else columns","columns if k != 'Shoes' else {**own_columns, **{r: 0 for r in own_columns}}"),
('buty z obrazkiem ubrania',G+'garmentbuild.py',"leather if name == 'Shoes' else png","png"),
('odmowa limitu niepodlaczona',G+'garmentbuild.py',"        if wrong:\n            raise","        if False:\n            raise"),
('szyja nie zapisana w glowie',G+'garmentbuild.py',"        finish.head(blob, glb, seam)\n","        pass\n"),
('plik nieskompaktowany',G+'garmentbuild.py',"return pack(*finish.compacted(tree, bytes(blob))), said","return pack(tree, bytes(blob) + b'\\0' * (-len(blob) % 4)), said"),
('tkanina szyi bez przodu i plecow',G+'garmentbuild.py',"if n in ('karczek', 'przod', 'plecy')","if n in ('karczek',)"),
('normalne petli skory stare',G+'finish.py',"        n[own] = normal","        pass"),
('uv pasa zero',G+'finish.py',"(uv, place[:top])","(uv, place[:top] * 0)"),
('tekstury VRM nieprzenumerowane',G+'finish.py',"    slots += [(m['textureProperties'], k) for m in vrm['materialProperties'] for k in m['textureProperties']]\n",""),
('uv pasa z przodu',C+'neckseam.py',"+ 9 * (body.points","- 9 * (body.points"),
('petla barkow niewygladzona',C+'neckseam.py',"rounds=3","rounds=0"),
('wagi rzedow szyi bez przejscia',C+'neckseam.py',"carry[low_rows] = carry[low_rows] * (1 - e) + around(a, hole_a, body_w[own]) * e","pass"),
('lewy but wywrocony',G+'shoes.py',"        if side == 'L':\n","        if False:\n"),
('przyszwa bez szwu noska',G+'shoes.py',"if kind == 'przyszwa' else []","if False else []"),
('kolor skory buta bialy',G+'garments/buty.json','"#484a52"','"#ffffff"'),
('kolory podeszwy i gumki zamienione',G+'garments/buty.json','"guma_podeszwy": "#6e675f"','"guma_podeszwy": "#5c5f69"'),
]
q=Queue(); [q.put(f'{SP}/{w}') for w in ('v-e4','v-e4-m2')]
def go(m):
    name,f,a,b=m; w=q.get(); p=f'{w}/{f}'; s=open(p).read(); t=time.time()
    try:
        assert s.count(a)==1,(name,s.count(a))
        open(p,'w').write(s.replace(a,b))
        env={**os.environ,'SEKI_GLOWA':f'{SP}/v-e4-out/glowa.vrm','OMP_NUM_THREADS':'1'}
        r=subprocess.run([sys.executable,'-I',G+'test/test_whole.py','Numbers','Steps','Files'],cwd=w,env=env,capture_output=True,text=True)
        r2=subprocess.run([sys.executable,'-I',G+'test/test_gcard.py'],cwd=w,env=env,capture_output=True,text=True)
        bad=[l for l in (r.stderr+r2.stderr).splitlines() if l.startswith(('FAIL:','ERROR:'))]
        out=('PADA' if bad or r.returncode or r2.returncode else 'PRZECHODZI')+f' {name}: {[x.split(" (")[0] for x in bad][:5]} {r.stderr.strip().splitlines()[-1]} {time.time()-t:.0f}s'
    finally:
        open(p,'w').write(s); q.put(w)
    print(out,flush=True)
sel=M if len(sys.argv)<2 else [M[int(i)] for i in sys.argv[1].split(',')]
with ThreadPoolExecutor(2) as ex: list(ex.map(go,sel))
print('KONIEC')
