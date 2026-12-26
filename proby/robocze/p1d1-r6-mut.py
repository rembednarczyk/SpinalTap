import json
P='docs/mutacje/adr0143-p1d-farba.json'
raw=open(P).read(); d=json.loads(raw); M=d['mutacje']; by={m['nazwa']:m for m in M}
W='packages/engine/src/npr/wall-paint.ts'; R='packages/engine/src/renderer/mapcity/'; T='packages/engine/test/'
def fix(n,t,z): by[n]['tekst'],by[n]['zamiana']=t,z
TR='float trim = code < 0.5 && fract(fract(meta.y) * 256.0) < 0.65 ? 1.0 : 0.0;'
fix('listwa każda ściana',TR,TR.replace('code < 0.5','code < 1.5'))
fix('listwa żadna',TR,TR.replace('code < 0.5','code < -0.5'))
new=[]
def add(n,t,z,plik=W,testy=('wall-calm',),pakiet=T):
    assert n not in by and n not in [x['nazwa'] for x in new],n
    new.append(dict(nazwa=n,plik=plik,tekst=t,zamiana=z,oczekiwanie='pada',testy=[pakiet+x+'.test.ts' for x in testy]))
add('listwa od ściany bez okien w dół','< 0.65 ?','< 0.325 ?',testy=('wall-marks',)); add('listwa od ściany bez okien w górę','< 0.65 ?','< 1.95 ?',testy=('wall-marks',))
add('listwa od ściany bez okien tuż niżej','< 0.65 ?','< 0.6 ?',testy=('wall-marks',)); add('listwa od ściany bez okien tuż wyżej','< 0.65 ?','< 0.7 ?',testy=('wall-marks',))
add('ściana bez okien nieodróżniona',TR,'float trim = 1.0 - step(0.5, code);',testy=('wall-marks',))
add('zabytek bez listew','float code = mod(floor(meta.y + 0.0005), ${MONUMENT_MARK}.0);','float code = floor(meta.y + 0.0005);')
add('wierzch gzymsu zabytku jak dach','else if (mod(floor(vUV2.y + 0.0005), ${MONUMENT_MARK}.0) > 0.5)','else if (floor(vUV2.y + 0.0005) > 0.5)')
RS='color = roofShade(color, vWorldPos);'
add('plamy dachu za kamerą',RS,RS.replace('vWorldPos','vWorldPos - cameraPosition')); add('plamy dachu z normalnej',RS,RS.replace('vWorldPos','n'))
WP='wallPaint(albedo, vUV, vUV2, n, vWorldPos, '
add('malunek ściany za kamerą',WP,WP.replace('vWorldPos','vWorldPos - cameraPosition')); add('malunek ściany z normalnej',WP,WP.replace('vWorldPos','n'))
add('listwa jasność tylko nocą','mix(1.0, ${f(W.trim.even)}, trim)','mix(1.0, ${f(W.trim.even)}, trim * night)')
add('listwa plamy tylko nocą','calm * mix(1.0, ${f(W.trim.patch)}, trim)','calm * mix(1.0, ${f(W.trim.patch)}, trim * night)')
add('ciemność dachu z czerwieni','smoothstep(${f(W.shade.from)}, ${f(W.shade.to)}, dot(color, ${EYE}));','smoothstep(${f(W.shade.from)}, ${f(W.shade.to)}, color.r);')
add('odcień cienia od jaśniejszego światła','${f(W.shade.to)}, bare);','${f(W.shade.to)}, bare + 0.04);')
k=dict(testy=('wall-marks',))
F=R+'facade-frame.ts'
add('znak ściany bez okien w dół','PLAIN_WALL = 0.8;','PLAIN_WALL = 0.4;',plik=F,**k); add('znak ściany bez okien w górę','PLAIN_WALL = 0.8;','PLAIN_WALL = 2.4;',plik=F,**k)
add('ściana domu bez okien jak listwa','w.bay > 0 ? y : y + (PLAIN_WALL - 0.5) / 256','y',plik=F,**k)
add('ściana z oknami ze znakiem','w.bay > 0 ? y : y + (PLAIN_WALL - 0.5) / 256','y + (PLAIN_WALL - 0.5) / 256',plik=F,**k)
def site(n,plik,t,z=None): add(n,t,z or t.replace('plainMeta','trimMeta'),plik=R+plik,**k)
site('attyka jak listwa','facade-plan.ts','f.eave, f.top, f.b.base, color, plainMeta(f.style.seed)')
site('attyka od dachu jak listwa','facade-plan.ts','f.top, f.b.base, colors.wall, plainMeta(f.style.seed)')
site('szczyt jak listwa','roof-shapes.ts','const meta = plainMeta(f.style.seed);')
site('ściana przejścia jak listwa','passage-plan.ts','const len = t1 - t0;\n  const quad','' ) if False else None
site('sklepienie przejścia jak listwa','passage-plan.ts','plainMeta(0.61)')
site('łuk przejścia jak ściana','passage-plan.ts','c.trim, UNIT, trimMeta(0.37)','c.trim, UNIT, plainMeta(0.37)')
site('boki przejścia jak listwa','passage-plan.ts','+ 0.7;\n  const meta = plainMeta(0.37);')
site('nad łukiem przejścia jak listwa','passage-plan.ts','ARCH_TRIM);\n  const meta = plainMeta(0.37);')
site('wieżyczka zamku jak listwa','landmarks/castle.ts','const plain = plainMeta(f.style.seed);')
site('attyka zamku jak listwa','landmarks/castle.ts','const meta = plainMeta(f.style.seed);')
site('sterczyna zamku jak listwa','landmarks/castle.ts','= plainMeta(0)[1];')
site('blanki jak listwa','landmarks/elevation.ts','uv2: plainMeta(0)')
site('mur blank jak listwa','landmarks/elevation.ts','0, color, plainMeta(f.style.seed)')
site('górna strefa wieży jak listwa','landmarks/landmark-plan.ts','plainMeta(f.style.seed)')
site('iglica jak listwa','landmarks/spire.ts','Math.PI / 8, copper, plainMeta(f.style.seed)')
site('szczyt wieży jak listwa','landmarks/spire.ts','0.6, trim, copper, plainMeta(f.style.seed)')
site('kopuła kaplicy jak listwa','landmarks/church-roof.ts','trim, copper, plainMeta(f.style.seed), meta')
site('sygnaturka jak listwa','landmarks/church-roof.ts','Math.PI / 8, wall, plainMeta(f.style.seed)')
site('hełm sygnaturki jak listwa','landmarks/church-roof.ts','Math.PI / 8, copper, plainMeta(f.style.seed)')
site('hełm wieży jak listwa','landmarks/kit.ts','p.shell[p.shell.length - 1] as [number, number]], 8, base.phase, color, plainMeta(f.style.seed)')
site('cebula wieży jak listwa','landmarks/kit.ts','p.onion[5] as [number, number]], 8, base.phase, color, plainMeta(f.style.seed)')
S='superstructure/frame.ts'
site('płyty nadbudowy jak listwa',S,'[0.5, plainMeta(seed)[1]]')
site('bryły nadbudowy jak listwa',S,'BODIES.has(this.piece) ? plainMeta(seed) : trimMeta(seed)','trimMeta(seed)')
site('listwy nadbudowy jak ściana',S,'BODIES.has(this.piece) ? plainMeta(seed) : trimMeta(seed)','plainMeta(seed)')
site('klucz arkady jak ściana','superstructure/types/arkada.ts',', { meta: fr.trim }','')
site('bok kapsuł jak spoina','superstructure/types/kapsuly.ts','fr.part("flank").box(','fr.box(')
add('farba w pełnym wyglądzie','paint: parts.includes("farba")','paint: on("farba")',plik='packages/app/src/boot-params.ts',testy=('boot-params',),pakiet='packages/app/test/')
add('farba nigdy','paint: parts.includes("farba")','paint: false',plik='packages/app/src/boot-params.ts',testy=('boot-params',),pakiet='packages/app/test/')
M.extend(new)
for m in M:
    c=open(m['plik']).read().count(m['tekst'])
    if c!=1: print('LICZBA',c,m['nazwa'])
tail='\n' if raw.endswith('\n') else ''
import re
ind=re.match(r'\{\n( +)',raw)
print('format',repr(raw[:200])); print(len(M),len(new))
json.dump(d,open('/tmp/claude-0/s/999399459739/scratchpad/p1d1-r6-mut.json','w'),ensure_ascii=False,indent=2)
