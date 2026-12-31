import subprocess,re
R='packages/engine/src/'
M=[
("deszcz nie trafia do wiatru",R+'renderer/babylon-renderer.ts','    this.materials.wind.setRain(rainShare(weather.rain));\n',''),
("gra nie rusza zegarem wiatru",R+'renderer/babylon-renderer.ts','this.materials.wind.update(figures);','void 0;'),
("wiatr takze w grze krokowanej",R+'renderer/babylon-renderer.ts','!this.stage.options.reference && !this.loading.stepped) this.materials.wind','!this.stage.options.reference) this.materials.wind'),
("tusz nie dostaje shadera wiatru",R+'npr/scene-passes.ts','  leafWindInDepth(lineArt.geometryBuffer, materials.wind);\n',''),
("program glebi nie dostaje wartosci wind",R+'npr/leaf-wind-clock.ts','effect.onBindObservable.add((e) => e.setVector3("wind", wind.value));','void 0;'),
("nowy material bez wiatru",R+'npr/toon-material.ts','      this.wind.apply(m);\n',''),
("w grze poziomy zawsze skokiem",R+'renderer/mapcity/street-props.ts','pace === "play" ? frame / 1000 : 0','0'),
("przejscie za ekranem ladowania",R+'renderer/mapcity/street-props.ts','pace === "play" ? frame / 1000 : 0','frame / 1000'),
]
T=['leaf-wind','tile-fade','clinic-trees','street-props','detail-tiles','toon-material','scene-passes']
import glob
files=sorted({f for t in T for f in glob.glob(f'packages/engine/test/{t}*.test.ts')}|set(subprocess.run("grep -ls 'StreetProps(' packages/engine/test/*.test.ts",shell=True,capture_output=True,text=True).stdout.split()))
print(files,flush=True)
def run():
    p=subprocess.run(['timeout','280','node_modules/.bin/vitest','run',*files,'--maxWorkers=2'],capture_output=True,text=True)
    o=re.sub(r'\x1b\[[0-9;]*m','',p.stdout+p.stderr)
    return p.returncode,[l.strip()[:200] for l in o.splitlines() if re.search(r'^\s*(FAIL|Tests|Test Files)',l)][:8]
print('baza',run(),flush=True)
for n,f,a,b in M:
    s=open(f).read(); assert s.count(a)==1,(n,s.count(a))
    open(f,'w').write(s.replace(a,b))
    try: print(n,'->',run(),flush=True)
    finally: open(f,'w').write(s)
print('koniec')
