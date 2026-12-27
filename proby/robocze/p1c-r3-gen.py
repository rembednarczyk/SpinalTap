import json
P='docs/mutacje/adr0143-p1c.json'
N='packages/engine/src/npr/'; C='packages/engine/src/renderer/mapcity/'
W=['packages/engine/test/wet-wiring.test.ts']; M=['packages/engine/test/wet-mirror.test.ts']
SP=N+'scene-passes.ts'; WP=N+'wet-mirror-pass.ts'; WM=N+'wet-mirror.ts'
small='0.25 * (lightAt(vec2(-1.0, -1.0)) + lightAt(vec2(1.0, -1.0)) + lightAt(vec2(-1.0, 1.0)) + lightAt(vec2(1.0, 1.0)))'
corner='lightAt(vec2(1.0, -1.0))'
mixS='samplers: ["sceneSampler", "depthSampler", "smallSampler"]'
trS='samplers: ["sceneSampler", "depthSampler", ...(grid ? [NEON_SAMPLER] : [])]'
place='const place = ["lens", "toWorld", "wet"];'
trU='uniforms: [...place, "size", "view", "sky"]'; mixU='uniforms: [...place, "texel", "lamps"]'
aim='this.panes?.aim(eye, f ? { x: f.x, z: f.z } : null);'
scrap='paveScrap(ground, from, entries.grounds.get(id));'
new=[
('przebiegi bez głębi',SP,'quality, depth: () => lineArt?.geometryBuffer ?? null','quality, depth: () => null',W),
('normalne zamiast głębi',WP,'GeometryBufferRenderer.DEPTH_TEXTURE_TYPE','GeometryBufferRenderer.NORMAL_TEXTURE_TYPE',W),
('głębia zawsze pusta',WP,'buffer.getTextureIndex(GeometryBufferRenderer.DEPTH_TEXTURE_TYPE)] ?? null','99] ?? null',W),
('głębia niepodana',WP,'effect.setTexture("depthSampler", ','((..._: unknown[]) => {})("depthSampler", ',W),
('siatka neonów pusta',WP,'effect.setTexture(NEON_SAMPLER, materials.neon.grid)','effect.setTexture(NEON_SAMPLER, null)',W),
('nałożenie nie zna głębi',WP,mixS,'samplers: ["sceneSampler", "smallSampler"]',W),
('nałożenie nie zna sceny',WP,mixS,'samplers: ["depthSampler", "smallSampler"]',W),
('nałożenie nie zna pomniejszonego obrazu',WP,mixS,'samplers: ["sceneSampler", "depthSampler"]',W),
('marsz nie zna głębi',WP,trS,'samplers: ["sceneSampler", ...(grid ? [NEON_SAMPLER] : [])]',W),
('marsz nie zna sceny',WP,trS,'samplers: ["depthSampler", ...(grid ? [NEON_SAMPLER] : [])]',W),
('marsz nie zna siatki',WP,trS,'samplers: ["sceneSampler", "depthSampler"]',W),
('przebiegi nie znają obiektywu',WP,place,'const place = ["toWorld", "wet"];',W),
('przebiegi nie znają kamery',WP,place,'const place = ["lens", "wet"];',W),
('przebiegi nie znają wilgoci',WP,place,'const place = ["lens", "toWorld"];',W),
('marsz nie zna rozmiaru',WP,trU,'uniforms: [...place, "view", "sky"]',W),
('marsz nie zna widoku',WP,trU,'uniforms: [...place, "size", "sky"]',W),
('marsz nie zna nieba',WP,trU,'uniforms: [...place, "size", "view"]',W),
('nałożenie nie zna piksela',WP,mixU,'uniforms: [...place, "lamps"]',W),
('nałożenie nie zna latarń',WP,mixU,'uniforms: [...place, "texel"]',W),
('pomniejszony obraz nie zna piksela',WP,'uniforms: ["texel"]','uniforms: []',W),
('nałożenie rysuje marsz',WP,'"wet-mix", "sekiWetMix"','"wet-mix", "sekiWetTrace"',W),
('pomniejszony obraz rysuje nałożenie',WP,'"wet-small", "sekiWetSmall"','"wet-small", "sekiWetMix"',W),
('nałożenie czyta złą miniaturę',WP,'"smallSampler", trace','"smallSampler", small',W),
('marsz bez siatki w tekście',WP,'"high" : "medium", grid)','"high" : "medium", false)',W),
('miniatura światło ×0.5',WM,small,small.replace('0.25','0.125',1),M),
('miniatura światło ×2',WM,small,small.replace('0.25','0.5',1),M),
('miniatura światło ×3',WM,small,small.replace('0.25','0.75',1),M),
('miniatura z jednego rogu',WM,small,'lightAt(vec2(1.0, 1.0))',M),
('miniatura bez jednego rogu',WM,small,small.replace(corner,'lightAt(vec2(-1.0, -1.0))',1),M),
('miniatura rogi ×0.5',WM,'vUV + o * texel).rgb','vUV + 0.5 * o * texel).rgb',M),
('miniatura rogi ×3',WM,'vUV + o * texel).rgb','vUV + 3.0 * o * texel).rgb',M),
('elewacje 2077 na odwrót',C+'cell-neon.ts','designOf(f) !== null','designOf(f) === null',W),
('elewacje 2077 także bez nich',C+'cell-neon.ts','cityLook.facades && designOf(f) !== null','designOf(f) !== null',W),
('elewacje 2077 w każdym domu',C+'cell-neon.ts','cityLook.facades && designOf(f) !== null','cityLook.facades',W),
('szyby przez otwór drzwi',C+'cell-neon.ts','shopPanes(cell.frames, countsOn)','shopPanes(cell.frames, null)',W),
('skrawek brukuje wcześniejsze trawniki',C+'cell-builder.ts',scrap,'paveScrap(ground, 0, entries.grounds.get(id));',W),
('skrawek liczony po sobie',C+'cell-builder.ts',scrap,'paveScrap(ground, ground.vertexCount, entries.grounds.get(id));',W),
('telefon dobiera szyby za plecami',C+'lamp-halos.ts',aim,'this.panes?.aim(eye, null);',W),
('telefon patrzy w tył',C+'lamp-halos.ts',aim,'this.panes?.aim(eye, f ? { x: -f.x, z: -f.z } : null);',W),
('telefon patrzy w bok',C+'lamp-halos.ts',aim,'this.panes?.aim(eye, f ? { x: f.z, z: f.x } : null);',W),
]
d=json.load(open(P)); pre='łącze: '
d['mutacje']=[m for m in d['mutacje'] if not m['nazwa'].startswith(pre)]
import collections
for n,p,a,b,t in new:
    s=open(p).read(); assert s.count(a)==1,(n,s.count(a)); assert ',' not in n
    d['mutacje'].append(dict(nazwa=pre+n,plik=p,tekst=a,zamiana=b,oczekiwanie='pada',testy=t))
names=[m['nazwa'] for m in d['mutacje']]; assert len(set(names))==len(names)
json.dump(d,open(P,'w'),ensure_ascii=False,indent=1)
files={SP,WP,C+'cell-neon.ts',C+'cell-builder.ts',C+'lamp-halos.ts'}
sel=[m['nazwa'] for m in d['mutacje'] if m['plik'] in files or m['nazwa'].startswith(pre)]
bad=[x for x in sel if ',' in x]; print(len(names),len(new),len(sel),bad)
json.dump(sel,open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/p1c-r3-sel.json','w'),ensure_ascii=False)
