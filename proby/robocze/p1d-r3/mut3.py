import json,re
P='docs/mutacje/adr0143-p1d-farba.json'
d=json.load(open(P)); T='packages/engine/test/'; N='packages/engine/src/npr/'
keep=[];drop=[]
for m in d['mutacje']: (keep if open(m['plik']).read().count(m['tekst'])==1 else drop).append(m)
new=[]
def add(n,f,a,b,t): new.append(dict(nazwa=n,plik=f if '/' in f else N+f,tekst=a,zamiana=b,oczekiwanie='pada',testy=[T+x+'.test.ts' for x in t.split()]))
def num(n,f,ctx,val,t):
    for name,k in (('w dół',.5),('w górę',3)): add(f'{n} {name}',f,ctx.replace('@',val),ctx.replace('@',f'{float(val)*k:.6g}'),t)
W='wall-paint'; WP='wall-paint.ts'
for n,c,v in [('dzień plamy','day: { patch: @,','1.7'),('dzień zacieki','streak: @ },\n  /** What','0.6'),
 ('oddana jasność nocą','even: [@, 1.035]','1.088'),('oddana jasność w dzień','even: [1.088, @]','1.035'),
 ('pociągnięcia duże w barwie','dab: { broad: @,','0.34'),('pociągnięcia małe w barwie','fine: @, power','0.16'),('pociągnięcia na płaskim','fine: 0.16, power: @','0.7'),
 ('cień ściany od','from: @, to: 0.36','0.12'),('cień ściany do','to: @, power: 1.3','0.36'),('malunek w cieniu','power: @, deep','1.3'),('malunek w czerni','deep: @, black','2'),
 ('czerń od','black: [@, 0.11]','0.05'),('czerń do','black: [0.05, @]','0.11'),
 ('ciało pociągnięcia od','body: { from: @,','0.74'),('ciało pociągnięcia zakres','more: @, even: 0.945','0.52'),('ciało pociągnięcia średnia','even: @ },\n    /** Patches','0.945'),
 ('plamy cienia','size: [@, 5], plum','9'),('plamy rdzy','size: [9, @], plum','5'),
 ('w granat od','toNavy: [@, 0.65]','0.35'),('w granat do','toNavy: [0.35, @]','0.65'),('w rdzę od','toRust: [@, 0.8]','0.55'),('w rdzę do','toRust: [0.55, @]','0.8'),('udział rdzy','rustShare: @, hue','0.8'),
 ('barwa cienia ściany','hue: @,\n','0.3'),('własna barwa domu','own: @,\n','0.4'),('dno ściany','floor: [@, 0.08],\n  },','0.04'),('dno ściany do','floor: [0.04, @],\n  },','0.08'),
 ('tablica niżej','board: { under: @','0.45'),('tablica wysokość','half: @, edge: 0.05','0.65'),('tablica brzeg','edge: @ }','0.05'),
 ('wyraźny z daleka','wide: [@, 3]','6'),('okruch z daleka','wide: [6, @]','3'),('okruch grubiej','soft: @ },\n  /** A line','3'),('linia do końca','least: @,','0.03'),('bruk od','setts: [@, 1.8]','0.5'),('bruk do','setts: [0.5, @]','1.8'),
 ('rzędy odstęp','every: @,','0.96'),('rzędy szerokość','half: @, dark','0.03'),('rzędy siła','dark: @, seen','0.16'),('rzędy od','seen: [@, 6]','2'),('rzędy do','seen: [2, @]','6'),('rzędy kreska','dash: @,','1.1'),('rzędy udział','on: @ }','0.6'),
 ('fuga nie cieńsza od piksela','courseHalf = max(${f(W.course.half)}, @ * px.y)','0.5'),
 ('ściana od dachu normalną','if (abs(n.y) > @ || mod','0.5'),('styl dachu','${MONUMENT_MARK}.0) > @)','15.5'),
 ('listwa bez piętra','storey < @ ?','0.05'),
 ('długość pociągnięcia','Math.abs(along) - @','1.25'),('udział drobnych','(fine.shade[i]! - x) * @','0.35')]: num(n,WP,c,v,W)
add('malunek pod literami',WP,', abs(q0.y - storey * 1.25 + ${f(W.board.under)}));',', 9.0);',W)
add('cień bez pociągnięć',WP,'pow(brushLight, more * ${GAMMA}) * mix(1.0, brushBody, dark) *','',W)
add('farba ściany w wartościach ekranu',WP,'* pow(k, vec3(${GAMMA}));','* k;',W)
add('dno po malunku',WP,'float bare = max(l / coatLight, 0.001);','float bare = max(l, 0.001);',W)
add('dach bez pociągnięć',WP,'return albedo * dabAt(p.xz);','return albedo;',W)
add('ziemia bez pociągnięć','toon-city.ts','  k *= dabAt(w);\n','',W)
add('bruk urywa się','toon-city.ts','    line = step(${WALL_PAINT.least}, fine);\n','',W)
add('bruk bez rzędów','toon-city.ts','    k -= ${COURSE.dark} * course;\n','',W)
add('rzędy bez znaku','toon-city.ts','    line = max(line, step(${WALL_PAINT.least}, course));\n','',W)
add('mokra fuga bez kamieni','water-mask.ts','  joint *= settsSeen;\n','',W)
add('witryny bez stopni','toon-shader.ts','shopSpill(lightAt, vUV2)','shopSpill(vUV, vUV2)',W)
add('ściana bez farby','toon-shader.ts','  albedo = wallPaint(albedo, vUV, vUV2, n, vWorldPos, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));\n','',W)
add('dzień jak noc','toon-shader.ts','vWorldPos, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0)','vWorldPos, 1.0',W)
add('ściana w cieniu bez farby','toon-shader.ts','${WALL_SHADE_GLSL}','',W)
add('cień farby na dachu',WP,'  if (abs(n.y) < 0.5) color = mix(','  color = mix(',W)
add('cień farby na szybie',WP,'color = mix(wallShade(color), color, glass.a);','color = wallShade(color);',W)
add('roleta bez pociągnięć','toon-city.ts','    if (shutter > 0.5) col *= wallDab;\n','',W)
add('dwie tekstury wzorów','toon-material.ts','(this.patterns ??= paintTexture(this.scene))','paintTexture(this.scene)',W)
add('malunek bez wzorów','toon-material.ts','this.cityLook.paint && city ? [[','this.cityLook.paint && p.city === "facade" ? [[',W)
add('meble przed człowiekiem','packages/engine/src/renderer/mapcity/figure-models.ts','let i = 4 * from + 3;','let i = 3;','paint-pass')
for m in keep[:]:
    if m['nazwa'].startswith('ziarno ściany'): keep.remove(m)
add('okruch bez miary zacieku',WP,'farSoft(${f(W.streak.size[0] / CELLS.noise)}, px)','${f(W.soft)}',W)
add('okruch bez miary pociągnięcia',WP,'farSoft(${f(W.brush.size[0] / CELLS.broad)}, px)','${f(W.soft)}',W)
add('okruch bez miary rdzy',WP,'farSoft(${f(W.shade.size[1] / CELLS.noise)}, px)','${f(W.soft)}',W)
for n,v in (('noise','14'),('broad','9'),('fine','21')): num('komórki '+n,WP,n+': @'+(' }' if n=='fine' else ','),v,W)
K='paint-look.ts';L='paint-look'
num('w ciemni od',K,'dim: [@, 0.2]','0.03',L); num('w ciemni do',K,'dim: [0.03, @]','0.2',L)
num('okruch od',K,'speck: [@, 0.94]','0.88',L); num('okruch do',K,'speck: [0.88, @]','0.94',L)
add('okruch zostaje',K,'  kept *= 1.0 - smoothstep(${PAINT.speck.map(f).join(", ")}','  kept *= 1.0 - 0.0 * smoothstep(${PAINT.speck.map(f).join(", ")}',L)
add('okruch dwóch pikseli zostaje',K,'vec4 on = 0.5 * (line + max(','vec4 on = 0.5 * (line + line + 0.0 * max(',L)
add('linia tylko w dwóch kierunkach',K,'float most = max(max(line.x, line.y), max(line.z, line.w));','float most = max(line.x, line.y);',L)
add('okruch na low bez linii',K,'${quality === "low" ? "" :','${false ? "" :',L)
have={m['nazwa'] for m in new}; key={(m['plik'],m['tekst'],m['zamiana']) for m in new}
d['mutacje']=[m for m in keep if m['nazwa'] not in have and (m['plik'],m['tekst'],m['zamiana']) not in key]+new
for m in d['mutacje']:
    c=open(m['plik']).read().count(m['tekst'])
    if c!=1: print('ZŁE',c,m['nazwa'],'|',m['tekst'])
d['testy']=sorted({t for m in d['mutacje'] for t in m.get('testy',[])}|set(d['testy']))
json.dump(d,open(P,'w'),ensure_ascii=False,indent=1); open(P,'a').write('\n')
print(len(d['mutacje']),len(new)); print('usunięte',[(m['nazwa'],m['tekst'][:40]) for m in drop if m['nazwa'] not in have])
