import re,json,math
E='packages/engine/src/'; S='packages/sim/src/content/lublin/'; T='packages/engine/test/'
W=E+'npr/wall-town.ts'; src=open(W).read()
tw=[T+'wall-town.test.ts']; M=[]
def add(n,p,a,b,t,o='pada'):
    s=open(p).read(); assert s.count(a)==1,(p,s.count(a),a[:90]); assert a!=b
    M.append(dict(nazwa=n,plik=p,tekst=a,zamiana=b,oczekiwanie=o,testy=t))
blk=src[src.index('export const TOWN_WEAR'):src.index('} as const;')]
fmt=lambda x: ('%g'%x)
for line in blk.split('\n')[1:]:
    if line.strip().startswith('/**') or not line.strip(): continue
    key=line.strip().split(':')[0]
    clean=re.sub(r'"[^"]*"',lambda m:' '*len(m[0]),line)
    for i,m in enumerate(re.finditer(r'(?<![\w#.])-?\d+(?:\.\d+)?',clean)):
        v=float(m[0]); pre=re.findall(r'(\w+): \[?[^:]*$',clean[:m.start()]); name=f"TOWN_WEAR.{key}{'.'+pre[-1] if pre and pre[-1]!=key else ''} #{i+1} ({m[0]})"
        for lab,k in (('×0.5',.5),('×3',3)):
            nv=v*k
            if v==int(v) and '.' not in m[0] and k==.5 and key in('patch',) and v==2: nv=1
            add(f'{name} {lab}',W,line,line[:m.start()]+fmt(nv)+line[m.end():],tw)
for a,b in (('joint: "#a57c62"','joint: "#a8978c"'),('rust: "#7a4436"','rust: "#443a7a"')): add('TOWN_WEAR '+a,W,a,b,tw)
g=[
 ('łata bez progu stanu','if (aged && !slab && windows','if (!slab && windows'),
 ('łata także na płycie','if (aged && !slab && windows','if (aged && windows'),
 ('łata na ślepej ścianie','if (aged && !slab && windows && floors > 0.5)','if (aged && !slab && floors > 0.5)'),
 ('łata bez pięter','windows && floors > 0.5)','windows)'),
 ('brak łaty','inside = max(inside, ${f(W.kept.rise)} * (townPatch(','inside = min(inside, ${f(W.kept.rise)} * (townPatch('),
 ('odprysk cokołu bez progu stanu','if (aged && !slab && plinth)','if (!slab && plinth)'),
 ('odprysk cokołu na płycie','if (aged && !slab && plinth)','if (aged && plinth)'),
 ('brak odprysku cokołu','inside = max(inside, ${f(W.kept.rise)} * (townChip(','inside = min(inside, ${f(W.kept.rise)} * (townChip('),
 ('łaty bez końca ściany','(bays > 0.5 && chosen > bays - 0.5)','false'),
 ('łaty nie liczą długości ściany','float share = bays > 0.5 ?','float share = bays > 99.0 ?'),
 ('jasny brzeg płyty także w dzień','slab ? mix(${f(T.rim)}, ${f(T.slab.rim)}, night)','slab ? ${f(T.slab.rim)}'),
 ('jasny odprysk płyty także w dzień','* s2.r, ${f(W.night)}), ${f(T.slab.bright[0])} + ${f(T.slab.bright[1])} * s2.r, night)','* s2.r, ${f(W.night)}), ${f(T.slab.bright[0])} + ${f(T.slab.bright[1])} * s2.r, 1.0)'),
 ('parapet bez wzmocnienia','0.7 * (aged ? ${f(T.aged.runs)} : 1.0) * smoothstep(0.0, 0.1, under)','0.7 * smoothstep(0.0, 0.1, under)'),
 ('zacieki bez wzmocnienia','${f(T.runs.much)} * (aged ? ${f(T.aged.runs)} : 1.0) * drip','${f(T.runs.much)} * drip'),
 ('dachy zużyte','|| abs(n.y) > 0.5) return albedo;',') return albedo;'),
]
for n,a,b in g: add(n,W,a,b,tw)
px=[T+'wall-worn-pixel.test.ts']; tt=[T+'town-walls.test.ts']; ins=[T+'facade2077-inserts.test.ts']; st=['packages/sim/test/lublin-wall-state.test.ts']
ww=E+'npr/wall-wear.ts'
add('NEON: ściana miasta jak front',ww,'neonHue, dist, neonDim) : wallWear','neonHue, 999.0, neonDim) : wallWear',px)
add('bez neonów: ściana miasta jak front',ww,'albedo, dist, wornDim) : wallWear','albedo, 999.0, wornDim) : wallWear',px)
add('opaski okien ściany miasta znikają',E+'npr/neon-look.ts',' && !${TOWN_WALL}) framed',') framed',px)
add('ściana miasta bez własnego malunku',E+'npr/toon-city.ts',' && !${TOWN_WALL}) return albedo * k;',') return albedo * k;',px)
cp=E+'renderer/mapcity/cell-plan.ts'
add('bryła daleka bez znaków',cp,'    if (facades && !designOf(f)) townWalls(far, from, far.vertexCount, f);\n','',ins)
add('znaki daleko bez elewacji',cp,'if (facades && !designOf(f)) townWalls','if (!designOf(f)) townWalls',ins)
add('znaki daleko na frontach',cp,'if (facades && !designOf(f)) townWalls','if (facades) townWalls',ins)
add('bryła bliska bez znaków',cp,'    if (fronts && !front) townWalls(sink, from, sink.vertexCount, f, lite ? [] : drainpipes(f));\n','',ins)
add('znaki blisko bez elewacji',cp,'if (fronts && !front) townWalls','if (!front) townWalls',ins)
add('rynny na telefonie',cp,'lite ? [] : drainpipes(f)','drainpipes(f)',ins)
tm=E+'npr/town-mark.ts'
for a,b in (('from: 0.999,','from: 0.99,'),('steps: 131072','steps: 65536'),('states: 32','states: 16'),('floors: 15','floors: 7'),('state: 8,','state: 4,'),('floors: 15','floors: 45')): add(f'TOWN_CODE {a} -> {b}',tm,a,b,tt)
w=E+'renderer/mapcity/town-walls.ts'
for n,a in (('TURN','0.25'),('NEAR_REMEMBRANCE','3'),('TENEMENT_LEVELS','6')):
    for lab,k in (('×0.5',.5),('×3',3)): add(f'{n} {lab}',w,f'const {n} = {a};',f'const {n} = {fmt(float(a)*k)};',tt)
add('WORN_PLINTH ×0.5',w,'const WORN_PLINTH = 1;','const WORN_PLINTH = 0.5;',tt); add('WORN_PLINTH ×3',w,'const WORN_PLINTH = 1;','const WORN_PLINTH = 3;',tt)
add('zabytek zużyty',w,' || b.mapped?.kept) return 0;',') return 0;',tt)
add('kościół zużyty',w,'b.use === "church" || ','',tt)
add('zachowane bez danych mapy',E+'renderer/mapcity/map-building.ts','? { kept: true as const } : {}','? {} : {}',tt)
ws=S+'wall-state.ts'
for d,v in (('"shinsekai-7"',.5),('niecala',.5),('chopina',.5),('kanal',.5),('podwale',1),('targ',1.3),('czechowka',1.5),('doki',1.75)):
    for lab,k in (('×0.5',.5),('×3',3)): add(f'WALL_STATE {d} {lab}',ws,f'  {d}: {fmt(v)},',f'  {d}: {fmt(v*k)},',st)
for lab,v in (('×0.5','15'),('×3','90')): add('STATE_EASE '+lab,ws,'STATE_EASE = 30;',f'STATE_EASE = {v};',st)
add('rejestr nie liczy się',ws,' || LISTED_WALLS.has(b.id)','',st)
add('znacznik zabytku nie liczy się',ws,' || b.heritage === true','',st)
add('punkty orientacyjne nie liczą się',ws,'isLandmark(b) || b.heritage','b.heritage',st)
for i in ('r18246399','w66293636'): add('bez '+i,ws,f'["{i}"',f'["x{i}"',st+tt)
json.dump(dict(opis="ADR-0143 P3a-3, ściany mniej zadbanych dzielnic: progi shadera i stanu z obu stron, podłączenia, zabytki",testy=tw+px+tt+ins+st,mutacje=M),open('docs/mutacje/adr0143-p3a3w.json','w'),ensure_ascii=False,indent=1); print(len(M))
