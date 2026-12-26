# Lokalne mutacje na własnej kopii, z wyłączonymi porównaniami tabel stałych (toEqual całego obiektu), żeby pilnowało zachowanie.
import subprocess,json,sys,os,time
R='/tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r3/po/'; N='packages/engine/src/npr/'; T='packages/engine/test/'
W,F,P=N+'wall-paint.ts',N+'film-curve.ts',N+'paint-look.ts'; TW,TF,TP=[T+x+'.test.ts' for x in('wall-paint','film-curve','paint-look')]
FM='packages/engine/src/renderer/mapcity/figure-models.ts'; PP=T+'paint-pass.test.ts'; TS=N+'toon-shader.ts'
A=[
('C1 rzędy: sama kostka nie zdejmuje, próg od końca',W,'(1.0 - settsSeen);','1.0;',[T+x for x in('dusk-pixel.test.ts','paint-pass.test.ts','city-look-wiring.test.ts')]),
('C2 settsClear tylko px.y',W,'0.12 / max(px.x, px.y)','0.12 / px.y',[TW]),
('C3 brzeg światła wzdłuż w drugą stronę',W,'q.x + brushEdge *','q.x - brushEdge *',[TW]),
('C4 broń: tryb bez współczynników',N+'light-mark.ts','if (to === SOLID_MODE) factors(...SOLID_BLEND, target);','',[PP,T+'light-mark.test.ts']),
('C5 szyldy bez znaku przy samej farbie','packages/engine/src/renderer/mapcity/map-look.ts','marksScene(deps.materials.cityLook)','deps.materials.cityLook.ink',[T+x for x in('city-look-wiring.test.ts','light-mark.test.ts','dusk-pixel.test.ts','map-signs.test.ts','dusk-neon.test.ts','neon-curtain.test.ts') if os.path.exists(R+T+x)]),
('C6 neony sceny bez znaku przy samej farbie','packages/engine/src/renderer/prop-views.ts','marksScene(materials.cityLook)','materials.cityLook.ink',[PP,T+'light-mark.test.ts',T+'city-look-wiring.test.ts']),
('C7 bonie bez znaku fugi',N+'toon-city.ts','      drawnLine = line;\n','',[TW]),
('C8 fuga płyt bez znaku',N+'toon-city.ts','    line = max(gridLine(q.x, 1.0, 0.018), gridLine(q.y, 1.0, 0.018)) * near;\n    k -= 0.24 * line;','    k -= 0.24 * max(gridLine(q.x, 1.0, 0.018), gridLine(q.y, 1.0, 0.018)) * near;',[TW]),
('C9 parametr farba nic nie włącza','packages/app/src/boot-params.ts','paint: on("farba")','paint: false',['packages/app/test/boot-params.test.ts']),
('C10 krzywa: głębia nie podana do farby',N+'scene-passes.ts','depth: tier.lineArt ? () => lineArt?.geometryBuffer ?? null : null','depth: null',[PP]),
('C11 wieże: znak pełny zamiast cienkiego','packages/engine/src/renderer/mapcity/skyline-shader.ts','PAINT_MARK.thin.toFixed(5)','PAINT_MARK.clean.toFixed(5)',[PP]),
('C12 dzień: lampy w dzień bez pędzla (selfLit bez skali)',W,'  brushEdge *= clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);','  brushEdge *= clamp(selfLit, 0.0, 1.0);',[TW]),
('C13 farba w malunku ściany przed mrokiem',TS,'${WALL_COAT_GLSL}${PANES_PAINT_GLSL}','${PANES_PAINT_GLSL}${WALL_COAT_GLSL}',[T+x for x in('superstructure-panes.test.ts','superstructure-light.test.ts','city-look-wiring.test.ts')]),
('C14 okno: cień farby odwrotnie',W,'mix(wallShade(color), color, glass.a)','mix(color, wallShade(color), glass.a)',[TW]),
('C15 dno ziemi jak ściany (film 0.04)',F,'floor: [0.028, 0.06]','floor: [0.04, 0.06]',[TF]),
('C16 kabel: znak mocnej kreski nie rusza',N+'paint-flags.ts','near: 0.0105','near: 0.009',[PP]),
]
LIT=[(TW,'expect(WALL_PAINT).toEqual({'),(TF,'expect(FILM).toEqual({'),(TP,'expect(PAINT).toEqual({')]
def rd(f): return open(R+f).read()
def wr(f,s): open(R+f,'w').write(s)
for f,a in LIT:
    s=rd(f); assert a in s; wr(f,s.replace(a,'expect(0).toBe(0); void ({'))
only=sys.argv[1:]
for n,f,a,b,t in ([('baza',W,'','',[TW,TF,TP,PP])] if not only else [])+[m for m in A if not only or m[0].split()[0] in only]:
    s=rd(f)
    if a: 
        if s.count(a)!=1: print(n,'WZORZEC x%d'%s.count(a),flush=True); continue
        wr(f,s.replace(a,b))
    t0=time.time(); (os.path.exists(R+'.vitest/json/output.json') and os.remove(R+'.vitest/json/output.json'))
    try:
        r=subprocess.run(['npx','vitest','run','--reporter=json','--bail','1',*t],cwd=R,capture_output=True,text=True,timeout=400,env={**os.environ,'VITEST_MAX_WORKERS':'1'})
        try:
            j=json.load(open(R+'.vitest/json/output.json')); bad=[x['title'] for q in j['testResults'] for x in q['assertionResults'] if x['status']=='failed']; msg=(f"pada: {bad[0][:70]}" if bad else ('PRZECHODZI' if j['success'] else 'błąd'))
        except Exception as e: msg='brak raportu '+(r.stderr[-200:])
    except subprocess.TimeoutExpired: msg='limit'
    wr(f,s); print(f'{n} | {msg} | {time.time()-t0:.0f}s',flush=True)
