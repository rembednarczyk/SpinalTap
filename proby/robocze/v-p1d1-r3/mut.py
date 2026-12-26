# Lokalne mutacje na własnej kopii, z wyłączonymi porównaniami tabel stałych (toEqual całego obiektu), żeby pilnowało zachowanie.
import subprocess,json,sys,os,time
R='/tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r3/po/'; N='packages/engine/src/npr/'; T='packages/engine/test/'
W,F,P=N+'wall-paint.ts',N+'film-curve.ts',N+'paint-look.ts'; TW,TF,TP=[T+x+'.test.ts' for x in('wall-paint','film-curve','paint-look')]
FM='packages/engine/src/renderer/mapcity/figure-models.ts'; PP=T+'paint-pass.test.ts'; TS=N+'toon-shader.ts'
A=[
('W1 cień ściany n.y 0.5 -> 0.25',W,'if (abs(n.y) < 0.5) color = mix(wallShade','if (abs(n.y) < 0.25) color = mix(wallShade',[TW]),
('W2 cień ściany n.y 0.5 -> 1.5',W,'if (abs(n.y) < 0.5) color = mix(wallShade','if (abs(n.y) < 1.5) color = mix(wallShade',[TW]),
('W3 settsClear tylko px.x',W,'0.12 / max(px.x, px.y)','0.12 / px.x',[TW]),
('W4 rzędy także pod widoczną kostką',W,'/ px.y) * (1.0 - settsSeen);','/ px.y);',[TW]),
('W5 dno: lift zamiast kwadratu',W,'* lift * lift / bare','* lift / bare',[TW]),
('W6 świt jak noc (selfLit bez skali) malunek',W,'clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));\n#endif\n`;\n\n/** Before the sun','clamp(selfLit, 0.0, 1.0));\n#endif\n`;\n\n/** Before the sun',[TW]),
('W7 szerokość pociągnięcia 0.52 -> 0.26',W,'(Math.abs(across) - 0.52)','(Math.abs(across) - 0.26)',[TW]),
('W8 szerokość pociągnięcia 0.52 -> 1.56',W,'(Math.abs(across) - 0.52)','(Math.abs(across) - 1.56)',[TW]),
('W9 kontrast szumu x0,5',W,'(x - 0.22) * 1.75','(x - 0.22) * 0.875',[TW]),
('W10 kontrast szumu x3',W,'(x - 0.22) * 1.75','(x - 0.22) * 5.25',[TW]),
('W11 tablica: parter x1,25 -> x1',W,'q0.y - storey * 1.25 +','q0.y - storey +',[TW]),
('S1 dno ściany 0.04 -> 0.02',W,'floor: [0.04, 0.08]','floor: [0.02, 0.08]',[TW]),
('S2 dno ściany do 0.08 -> 0.24',W,'floor: [0.04, 0.08]','floor: [0.04, 0.24]',[TW]),
('S3 deep 2 -> 1',W,'deep: 2, black','deep: 1, black',[TW]),
('S4 power 1.3 -> 0.65',W,'power: 1.3, deep','power: 0.65, deep',[TW]),
('S5 even noc 1.088 -> 1.0',W,'even: [1.088, 1.035]','even: [1.0, 1.035]',[TW]),
('S6 even dzień 1.035 -> 1.1',W,'even: [1.088, 1.035]','even: [1.088, 1.1]',[TW]),
('S7 kostka od 0.5 -> 0.25',W,'setts: [0.5, 1.8]','setts: [0.25, 1.8]',[TW]),
('S8 kostka do 1.8 -> 5.4',W,'setts: [0.5, 1.8]','setts: [0.5, 5.4]',[TW]),
('S9 listwa bez piętra 2 -> 1',W,'edge: 0.05, least: 2 }','edge: 0.05, least: 1 }',[TW]),
('S10 udział pędzla 0.8 -> 0.4',W,'share: 0.8 },\n  /** The light','share: 0.4 },\n  /** The light',[TW]),
('S11 własna barwa 0.4 -> 0.2',W,'own: 0.4,','own: 0.2,',[TW]),
('S12 udział rdzy 0.8 -> 0.4',W,'rustShare: 0.8, hue','rustShare: 0.4, hue',[TW]),
('S13 dzień zacieki 0.6 -> 1.0',W,'day: { patch: 1.7, streak: 0.6 }','day: { patch: 1.7, streak: 1.0 }',[TW]),
('F1 róż świateł zdjęty',F,'tint: [1.04, 0.985, 1]','tint: [1, 1, 1]',[TF]),
('F2 róż świateł x3 siły',F,'tint: [1.04, 0.985, 1]','tint: [1.12, 0.955, 1]',[TF]),
('F3 winieta pion i poziom zamienione',F,'out: [1.2, 1.32]','out: [1.32, 1.2]',[TF]),
('F4 dno filmu 0.028 -> 0.014',F,'floor: [0.028, 0.06]','floor: [0.014, 0.06]',[TF]),
('F5 deep od 0.01 -> 0.03',F,'deep: [0.01, 0.05]','deep: [0.03, 0.05]',[TF]),
('F6 warm do 0.15 -> 0.45',F,'warm: [-0.1, 0.15]','warm: [-0.1, 0.45]',[TF]),
('P1 dim od 0.03 -> 0.09',P,'dim: [0.03, 0.2]','dim: [0.09, 0.2]',[TP]),
('P2 dim do 0.2 -> 0.1',P,'dim: [0.03, 0.2]','dim: [0.03, 0.1]',[TP]),
('P3 speck od 0.88 -> 0.44',P,'speck: [0.88, 0.94]','speck: [0.44, 0.94]',[TP]),
('P4 speck do 0.94 -> 2.82',P,'speck: [0.88, 0.94]','speck: [0.88, 2.82]',[TP]),
('P5 edge 660 -> 1980',P,'edge: 660,','edge: 1980,',[TP]),
('P6 edge 660 -> 330',P,'edge: 660,','edge: 330,',[TP]),
('G1 żar i szkło też osobą',FM,'if (sink.colors[i] === DRESS_FLAG.solid) sink.colors[i]','sink.colors[i]',[PP]),
('G2 mgła kreski w odcieniu bieli',N+'line-art.ts','filmedHex(rig.fogColor, rig.ambient)','filmedHex(rig.fogColor, "#ffffff")',[PP]),
('G3 kolejność: malunek przed szybą zdjęty z szyb',TS,'brushEdge = strokes;\n#endif','brushEdge = strokes;\n#endif\n  // x',[PP]),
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
