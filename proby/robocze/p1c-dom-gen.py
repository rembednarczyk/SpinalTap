import json,re,sys
R='/home/user/SpinalTap/.claude/worktrees/mokro/'
N='packages/engine/src/npr/'; M='packages/engine/src/renderer/mapcity/'; T='packages/engine/test/'
src={}
def S(p):
    if p not in src: src[p]=open(R+p).read()
    return src[p]
out=[]; names=set(); bad=[]
def add(name,p,a,b,tests,exp='pada'):
    n=S(p).count(a)
    if n!=1: bad.append((name,n,a[:90])); return
    if a==b: bad.append((name,'same',a)); return
    if name in names: bad.append((name,'dup','')); return
    names.add(name); out.append(dict(nazwa=name,plik=p,tekst=a,zamiana=b,oczekiwanie=exp,testy=[T+t+'.test.ts' if '/' not in t else t for t in tests]))
NUM=re.compile(r'(?<![\w.#])\d+(?:\.\d+)?(?![\w.])')
def fmt(x): 
    s='%.6g'%x
    return s
def nums(label,p,text,tests,skip=(),integer=False,start=0):
    """Każda liczba w `text` w dół i w górę."""
    ms=[m for m in NUM.finditer(text) if m.start()>=start]
    for i,m in enumerate(ms):
        if i in skip: continue
        v=float(m.group()); isint='.' not in m.group() and integer
        for word,k in (('w dół',0.5),('w górę',3)):
            nv=v*k
            if v==0: nv=-1 if k<1 else 1
            r=str(round(nv)) if isint else fmt(nv)
            add(f'{label} [{i+1}: {m.group()}] {word}',p,text,text[:m.start()]+r+text[m.end():],tests)
W=N+'wet-mirror.ts'
TR=['wet-trace']; MI=['wet-mirror']; MX=['wet-mix','wet-mirror']; GR=['wet-ground']
AL=['wet-mirror','wet-trace','wet-mix','wet-ground']
nums('marsz',W,'march: { high: { steps: 42, grow: 1.2 }, medium: { steps: 24, grow: 1.36 } }',TR+['wet-wiring'],integer=True)
nums('pierwszy krok',W,'first: 0.12',TR); nums('piksel dalekiego bruku',W,'grain: 0.8',TR); nums('połowienia',W,'halvings: 5',TR,integer=True)
nums('grubość',W,'thick: 1.1',TR)
nums('telefon',W,'lite: { pane: 0.8, streaks: { many: 37, from: [0.5, 0.95], strong: 0.55, up: 5, clear: 1.7, far: [10, 26] }, lamp: 0.6 }',GR)
nums('rozrzut',W,'jitter: 0.04',TR)
nums('błona wody',W,'film: { broad: [23, 0.72], fine: [5.3, 0.3], from: 0.49, to: 0.56, much: 1 }',MI)
nums('kamień',W,'stone: [0.05, 0.62]',MI); nums('woda',W,'water: [0.12, 0.85]',MI); nums('sam kamień trzyma',W,'held: 0.36',MI)
nums('nierówność',W,'rough: { stone: 0.04, water: 0.004, across: 0.4 }',TR); nums('rozciągnięcie',W,'drawn: { stone: 0.02, more: 0.07, water: 0.004 }',TR)
nums('pasma',W,'bands: { from: 0.42, dark: 0.74, more: 0.52 }',TR); nums('co świeci',W,'glow: [0.14, 0.5]',MI); nums('ciemne rzeczy',W,'dim: 0.08',MI); nums('szare rzeczy',W,'grey: 3.2',MI)
nums('czystość',W,'clear: 1.45',MI); nums('biel',W,'pale: { much: 0.32, from: 0.12, to: 0.42 }',MI)
nums('brzeg obrazu',W,'edge: [0.08, 0.24]',TR); nums('front ucięty górą',W,'front: [2.5, 3.3]',TR)
nums('koło latarni',W,'circle: { radius: 2.25, under: [3, 3.4], more: 0.075, inner: 0.7, color: "#ffbe72", own: 0.8 }',MX)
nums('całość odbicia',W,'gain: 1,',MX); nums('kamień pod odbiciem',W,'under: 0.45',MX); nums('biel światła',W,'white: 0.62',MI); nums('fuga',W,'joint: 0.3',MX); nums('wysokość lampionów',W,'lanterns: 6',TR)
nums('siatka wzdłuż promienia',W,'grid: { at: [1.6, 3.4, 6, 9.5, 14, 20], gain: 0.05, most: 0.3, clear: 0.9 }',MI)
add('noc odbicia: inny fiolet',W,'night: "#523a6a"','night: "#6a523a"',MI); add('koło latarni: inna barwa',W,'color: "#ffbe72"','color: "#72beff"',MX)
# znak w alfie
for a,b,t in (('stone: 248 / 255','stone: 246.5 / 255','kamień'),('rim: 244.5 / 255','rim: 242.5 / 255','brzeg kałuży'),('water: 241 / 255','water: 238 / 255','woda')): add(f'znak w alfie: {t} niżej',W,a,b,MI)
add('znak w alfie: kamień wyżej',W,'stone: 248 / 255','stone: 250 / 255',MI); add('znak w alfie: woda wyżej',W,'water: 241 / 255','water: 243.4 / 255',MI)
nums('znak w alfie: połowa kroku',W,'MARK_HALF = 1.75',MI)
# mokry grunt
G='const WET_GROUND = `(vWater.y > ${f(WATER_NEVER / 2)} || code < 5.5) && n.y > 0.6 && wetness > 0.02`;'
for n,a,b in (('trawnik jak bruk','code < 5.5','code < 6.5'),('zebra i goła ziemia bez odbić','code < 5.5','code < 0.5'),('stok jak bruk','n.y > 0.6','n.y > 0.3'),('tylko zupełnie płasko','n.y > 0.6','n.y > 0.9'),('sucha ulica odbija','wetness > 0.02','wetness > -1.0'),('mokro dopiero od 0,06','wetness > 0.02','wetness > 0.06'),('odbicie od 0,01','wetness > 0.02','wetness > 0.01'),('bez miejsc na wodę','vWater.y > ${f(WATER_NEVER / 2)}','false')): add('grunt: '+n,W,G,G.replace(a,b),GR)
add('znak: woda od brzegu kałuży',W,'standing > 0.75 ?','standing > 0.35 ?',GR); add('znak: brzeg jak kamień',W,': standing > 0.25 ?',': standing > 0.6 ?',GR)
add('znak: także na telefonie',W,'#if defined(WET_MIRROR) && defined(WATER_MASK) && !defined(WET_MIRROR_LITE)','#if defined(WET_MIRROR) && defined(WATER_MASK)',GR)
add('sonda dzielnicy zostaje',W,'    env = vec3(0.0);\n','',GR); add('malowane smugi latarń zostają',W,'#if defined(WATER_MASK) && !defined(WET_MIRROR)\n#ifdef DUSK','#if defined(WATER_MASK)\n#ifdef DUSK',GR)
# marsz
L=lambda n,a,b,t=TR: add(n,W,a,b,t)
L('źródło przesunięte o 2 m w bok','vec2 u = onPicture(a);','vec2 u = onPicture(a + vec3(2.0, 0.0, 0.0));')
L('zła strona ulicy','  vec3 rv = mat3(view) * r;','  r.x = -r.x;\n  vec3 rv = mat3(view) * r;')
L('odbicie w suchej ulicy (marsz)','float water = wet.x > 0.02 ? wetMark','float water = wet.x > -1.0 ? wetMark'); L('marsz dopiero od 0,06','float water = wet.x > 0.02 ? wetMark','float water = wet.x > 0.06 ? wetMark')
L('odbicie w suchej ulicy (nałożenie)','if (d <= 0.0 || wet.x <= 0.02)','if (d <= 0.0)',MX); L('nałożenie dopiero od 0,06','if (d <= 0.0 || wet.x <= 0.02)','if (d <= 0.0 || wet.x <= 0.06)',MX)
L('brak kół latarni','on = max(on, lamps[i].w * wetCircle','on = max(on, 0.0 * lamps[i].w * wetCircle',MX)
L('koło w innym miejscu','distance(p.xz, lamps[i].xz)','distance(p.xz, lamps[i].xz + 2.0)',MX)
L('własny kamień w odbiciu','if (past > grain &&','if (past > 0.0 &&'); L('piksel bruku bez głębi','float t = (${f(L.first)} + grain)','float t = (${f(L.first)})')
L('grubość bez kroku','+ (t - before) * 1.6 + there * 0.01','+ there * 0.01'); L('grubość bez dali','+ (t - before) * 1.6 + there * 0.01','+ (t - before) * 1.6'); L('grubość: krok ×2','(t - before) * 1.6','(t - before) * 4.8')
L('nierówność nie słabnie w dali','water) / (1.0 + away * 0.035);\n  vec2 leans','water);\n  vec2 leans'); L('promień w dół','  r.y = max(r.y, 0.01);\n  r = normalize(r);\n  vec3 rv','  r = normalize(r);\n  vec3 rv')
L('promień najmniej 0,05 w górę','  r.y = max(r.y, 0.01);\n  r = normalize(r);\n  vec3 rv','  r.y = max(r.y, 0.05);\n  r = normalize(r);\n  vec3 rv')
L('front ucięty górą kadru gubi szyby','if (on > 0.0 && on * r.y <','if (on > 1000.0 && on * r.y <'); L('niebo nad ulicą zasłonięte domem','held = depthAt(uv) > 0.0 ? 0.0 : 1.0;','held = 1.0;'); L('nic nie wisi nad ulicą','held = depthAt(uv) > 0.0 ? 0.0 : 1.0;','held = 0.0;')
L('siatka w dzień','wetGrid(p, r) * sky.a','wetGrid(p, r)'); L('bez siatki poza kadrem',' + wetGrid(p, r) * sky.a','')
L('ostro w kałuży','water > 0.25 ? mix(soft','water > 1.5 ? mix(soft'); L('ostrość kałuży słabsza','0.7 * water','0.35 * water'); L('ostrość kałuży mocniejsza','0.7 * water','1.0 * water')
L('smuga krótsza','for (int i = -6; i <= 6; i++)','for (int i = -3; i <= 3; i++)'); L('smuga: krok ×0,5','* 0.28 * drawn','* 0.14 * drawn'); L('smuga: krok ×3','* 0.28 * drawn','* 0.84 * drawn'); L('smuga: waga ×0,5','float(i * i) * 0.045','float(i * i) * 0.0225'); L('smuga: waga ×3','float(i * i) * 0.045','float(i * i) * 0.135')
L('w dzień jak w nocy (marsz)','mix(its, wetGlow(its), sky.a)','wetGlow(its)'); L('w nocy jak w dzień (marsz)','mix(its, wetGlow(its), sky.a)','its')
L('niebo w dzień jak w nocy','mix(sky.rgb, wetGlow(sky.rgb), sky.a)','wetGlow(sky.rgb)')
# nałożenie
L('odbicie nie słabnie we mgle','float clear = exp(-pow(away * wet.y, 2.0));','float clear = 1.0;',MX); L('mokro bez wpływu','-ray.y / away) * wet.x * clear','-ray.y / away) * clear',MX)
L('wygładzenie na kamieniu ×0,5','mix(1.7, 1.0, water)','mix(0.85, 1.0, water)',MX); L('wygładzenie na kamieniu ×3','mix(1.7, 1.0, water)','mix(5.1, 1.0, water)',MX); L('wygładzenie w wodzie ×0,5','mix(1.7, 1.0, water)','mix(1.7, 0.5, water)',MX); L('wygładzenie w wodzie ×3','mix(1.7, 1.0, water)','mix(1.7, 3.0, water)',MX)
L('wygładzenie: waga bliskich','0.15 * texture2D','0.3 * texture2D',MX); L('wygładzenie: waga dalszych','0.1 * texture2D','0.3 * texture2D',MX); L('wygładzenie: dalsze bliżej','* 1.4 * o)','* 0.7 * o)',MX); L('wygładzenie: dalsze dalej','* 1.4 * o)','* 4.2 * o)',MX)
L('znak zostaje w obrazie','if (d <= 0.0 || wet.x <= 0.02) { gl_FragColor = vec4(base.rgb, 1.0)','if (d <= 0.0 || wet.x <= 0.02) { gl_FragColor = vec4(base.rgb, base.a)',MX)
L('koła na suchym','on * clear * min(1.5 * wet.x, 1.0)','on * clear',MX); L('koła: wilgoć ×0,5','min(1.5 * wet.x, 1.0)','min(0.75 * wet.x, 1.0)',MX); L('koła: wilgoć ×3','min(1.5 * wet.x, 1.0)','min(4.5 * wet.x, 1.0)',MX)
L('brzeg koła na płask bez granicy','max(-ray.y / away, 0.05)','max(-ray.y / away, 0.15)',MX)
# funkcje
for n,a,b in (('światło: kolano niżej','if (top > 0.6) c *= (0.6 + 0.4 * (1.0 - exp((0.6 - top) / 0.4))) / top;','if (top > 0.3) c *= (0.3 + 0.7 * (1.0 - exp((0.3 - top) / 0.7))) / top;'),('światło: bez kolana','if (top > 0.6) c *= (0.6 + 0.4 * (1.0 - exp((0.6 - top) / 0.4))) / top;',''),('stromość: potęga niżej','clamp(down, 0.0, 1.0), 3.0)','clamp(down, 0.0, 1.0), 1.5)'),('stromość: potęga wyżej','clamp(down, 0.0, 1.0), 3.0)','clamp(down, 0.0, 1.0), 9.0)'),
 ('pasma: wielkość ×0,5','away * away * 0.022','away * away * 0.011'),('pasma: wielkość ×3','away * away * 0.022','away * away * 0.066'),('pasma: najmniejsze ×0,5','0.06, 8.0)','0.03, 8.0)'),('pasma: najmniejsze ×3','0.06, 8.0)','0.18, 8.0)'),('pasma: największe ×0,5','0.06, 8.0)','0.06, 4.0)'),('pasma: największe ×3','0.06, 8.0)','0.06, 24.0)'),('pasma: oko nisko ×0,5','max(high, 0.3)','max(high, 0.15)'),('pasma: oko nisko ×3','max(high, 0.3)','max(high, 0.9)'),
 ('koło: jasny środek ×0,5','{f(L.circle.radius * 0.55)} - e','{f(L.circle.radius * 0.275)} - e'),('koło: brzeg ×0,5','0.03 + min(soft, 0.3)','0.015 + min(soft, 0.3)'),('koło: brzeg ×3','0.03 + min(soft, 0.3)','0.09 + min(soft, 0.3)'),('koło: miękkość ×0,5','0.03 + min(soft, 0.3)','0.03 + min(soft, 0.15)'),('koło: miękkość ×3','0.03 + min(soft, 0.3)','0.03 + min(soft, 0.9)'),
 ('koło: barwa ×0,5','min(on * 1.3, 1.0)','min(on * 0.65, 1.0)'),('koło: barwa ×3','min(on * 1.3, 1.0)','min(on * 3.9, 1.0)'),('koło: na jasnym niżej','smoothstep(0.2, 0.5, its)','smoothstep(0.1, 0.25, its)'),('koło: na jasnym wyżej','smoothstep(0.2, 0.5, its)','smoothstep(0.6, 1.5, its)'),
 ('siatka: nasycenie ×0,5','l.a / (0.4 + l.a)','l.a / (0.2 + l.a)'),('siatka: nasycenie ×3','l.a / (0.4 + l.a)','l.a / (1.2 + l.a)')): L('funkcja: '+n,a,b,MX)
# telefon w wet-mirror
for n,a,b in (('smugi: grupy','0.6 * wetNoise(vec2(turn * 3.1','0.2 * wetNoise(vec2(turn * 3.1'),('smugi: nasycenie ×0,5','(0.6 + l.a)','(0.3 + l.a)'),('smugi: nasycenie ×3','(0.6 + l.a)','(1.8 + l.a)'),('latarnia: szerokość ×0,5','0.12 + 0.02 * dist + 0.1 * roll','0.06 + 0.01 * dist + 0.05 * roll'),('latarnia: szerokość ×3','0.12 + 0.02 * dist + 0.1 * roll','0.36 + 0.06 * dist + 0.3 * roll'),('latarnia: wysokość ×0,5','/ 0.22;','/ 0.11;'),('latarnia: wysokość ×3','/ 0.22;','/ 0.66;'),
 ('latarnia za plecami','if (dot(a.xz, r.xz) > 0.0) {','if (true) {'),('brak kół latarni','sum.a = max(sum.a, wetCircle(','sum.a = max(sum.a, 0.0 * wetCircle('),('koło bliżej','${f(L.circle.radius + 0.4)}','${f(L.circle.radius - 0.4)}'),('koło słabej latarni ×0,5','streakColor[i].r * 4.0','streakColor[i].r * 2.0'),('koło słabej latarni ×3','streakColor[i].r * 4.0','streakColor[i].r * 12.0'),('miękkość koła ×3','dist * dist * 0.0006','dist * dist * 0.0018'),('miękkość koła ×0,5','dist * dist * 0.0006','dist * dist * 0.0003'),
 ('odbicie bez wilgoci','wetShare(standing, v.y) * wetness * known','wetShare(standing, v.y) * known'),('odbicie, gdzie światła nie znamy','wetShare(standing, v.y) * wetness * known','wetShare(standing, v.y) * wetness'),('koła na suchym','gleams.a * known * min(wetness * 1.5, 1.0)','gleams.a * known'),('koła: wilgoć ×0,5','min(wetness * 1.5, 1.0)','min(wetness * 0.75, 1.0)'),('pasma: brzeg ×3','bands.from - 0.12','bands.from - 0.36'),('zła strona ulicy','r.y = max(r.y, 0.01);\n  r = normalize(r);\n  float share','r.x = -r.x;\n  r.y = max(r.y, 0.01);\n  r = normalize(r);\n  float share'),
 ('odbicie w dzień','neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));\n#endif','neonKnown(vWorldPos));\n#endif')): L('telefon: '+n,a,b,GR)
P=N+'wet-panes.ts'
nums('szyby telefonu: miękkość',P,'{ across: [0.3, 0.035], up: [0.45, 0.09] }',GR); nums('szyby telefonu: góra',P,'const TOP = 0.3;',GR); nums('szyby telefonu: ile',P,'MAX_WET_PANES = 16',GR,integer=True)
for n,a,b,t in (('przesunięte o 2 m','[p.x, p.z, p.nx, p.nz]','[p.x, p.z + 2, p.nx, p.nz]',['wet-wiring']),('bez wagi','p.color.map((c) => c * weight)','p.color.map((c) => c)',['wet-wiring']),('za ścianą','to < 0.02 || off < 0.0','to < 0.02',GR),('wzdłuż ściany','to < 0.02 || off < 0.0','to < 0.005 || off < 0.0',GR),('wzdłuż ściany szerzej','to < 0.02 || off < 0.0','to < 0.06 || off < 0.0',GR),('nad szybą: skrót za wcześnie','paneUp[i].y + 3.0','paneUp[i].y + 1.5',GR),('listwa słabsza','(1.0 - 0.6 * (1.0','(1.0 - 0.3 * (1.0',GR),('listwa szersza','0.1 + 0.02 * t','0.3 + 0.06 * t',GR),('listwa węższa','0.1 + 0.02 * t','0.05 + 0.01 * t',GR),('nadmiar w tablicy','if (float(i) >= paneCount) break;','',GR),('liczba nie dochodzi','m.setFloat("paneCount", picked.length);','m.setFloat("paneCount", 0);',['wet-wiring'])): add('szyby telefonu: '+n,P,a,b,t)
add('szyby telefonu: skrót nad szybą dalej (tylko koszt)',P,'paneUp[i].y + 3.0','paneUp[i].y + 9.0',GR,'przechodzi') if False else None
F=N+'neon-field.ts'; LI=['wet-light']
nums('bruk: udział',F,'street: { neon: 2.2, own: 1.3, venue: 2.4, shop: 2.4, lamp: 0.2, rod: 1.2 }',LI); nums('bruk: waga barwy',F,'tell: { neon: 3, own: 400, venue: 1, shop: 3, lamp: 1, rod: 3 }',LI); nums('bruk: ciepła witryna',F,'warm: { street: 0.9, tell: 0.3 }',LI); nums('bruk: jak daleko od witryny',F,'near: [2.2, 4.4]',LI); nums('bruk: jak daleko od szyldu',F,'board: [1.4, 3.2]',LI); nums('mgła: bursztyn w róż',F,'rose: 0.85',LI); nums('mgła: róż',F,'blush: [0.95, 0.4, 0.44]',LI)
for n,a,b in (('mokro bez własnego światła bruku','if (this.wet) return this.onWetStreet(job, s, o, dx, dz, flat);',''),('mokro zawsze','if (this.wet) return this.onWetStreet','return this.onWetStreet'),('szyldy bez potęgi','if (by === "neon" || by === "rod") f **= F.low;',''),('pręt bez potęgi','if (by === "neon" || by === "rod") f **= F.low;','if (by === "neon") f **= F.low;'),('lampion gaśnie jak szyld','(by === "neon" && s.n)','by === "neon"'),('szyld mapy bez granicy',' || (by === "neon" && s.n)',''),('gaśnięcie liniowe','(near[1] - near[0]))) ** 2','(near[1] - near[0])))'),('witryna blednie jak latarnia','const pale = by === "lamp" ?','const pale = by !== "own" ?'),('latarnia nie blednie','const pale = by === "lamp" ? F.pale : 0;','const pale = 0;'),('każda witryna ciepła','isAmber(s) && by === "shop"','by === "shop"'),('barwa bez sześcianu','const tell = f ** 3','const tell = f'),('róż w mgle bez mokro','this.wet && isAmber(s)','isAmber(s)'),('róż w mgle ze wszystkiego','this.wet && isAmber(s)','this.wet'),('bursztyn każdego światła','(by === "shop" || by === "lamp") && r >= g','r >= g')): add('siatka: '+n,F,a,b,LI+['neon-street'])
A=N+'neon-air.ts'
nums('kamień pod światłem',A,'dark: 2.9, full: 0.3, clear: 0.74, strong: 0.026, pools: 1, glints: 1',LI); nums('kłęby mgły',A,'puffs: { least: 0.76, more: 3.4, most: 0.26 }',LI); nums('mgła na telefonie',A,'phone: { much: 0.36, tint: [1, 0.84, 1.2] }',LI)
add('kamień pod światłem: dawny fiolet',A,'wet: { night: "#48286e"','wet: { night: "#523a6a"',LI); add('mgła: telefon jak komputer',A,'if (neonAir.y < ${f(A.steps.full - 0.5)}) {','if (false) {',LI); add('mgła: komputer jak telefon',A,'if (neonAir.y < ${f(A.steps.full - 0.5)}) {','if (true) {',LI)
O=M+'neon-sources.ts'; SO=['wet-sources']
for n,a,b in (('okno od 45 cm: niżej','y: f.b.base + 0.45, top','y: f.b.base + 0.225, top'),('okno od 45 cm: wyżej','y: f.b.base + 0.45, top','y: f.b.base + 1.35, top'),('góra okna niżej','f.ground - 0.85','f.ground - 2.55'),('góra okna wyżej','f.ground - 0.85','f.ground - 0.425'),('szerokość ×0,5','const half = 0.45 *','const half = 0.225 *'),('szerokość ×3','const half = 0.45 *','const half = 1.35 *'),('najwęższa ×0,5','half < 0.3 ||','half < 0.15 ||'),('najwęższa ×3','half < 0.3 ||','half < 0.9 ||'),('niski parter ×0,5','f.ground < 1.6','f.ground < 0.8'),('niski parter ×3','f.ground < 1.6','f.ground < 4.8'),
 ('światło w drzwiach','if (o.u0 > u) out.push([u, o.u0]);','if (o.u0 > u) out.push([u, o.u1]);'),('po drzwiach nic','if (u < w.length) out.push([u, w.length]);',''),('za drzwiami od początku ściany','!countsOn || countsOn(f) ? 0 : start','0'),('za drzwiami zawsze od nowa','!countsOn || countsOn(f) ? 0 : start','start'),('roleta świeci','return light ? [{ f, w,','return true ? [{ f, w, ...{ light: light ?? [1, 1, 1] },'),('bez mokro też przy drzwiach','(countsOn ? besideDoorways(f, w) : [[0, w.length] as const])','besideDoorways(f, w)'),
 ('szyld: deska ×0,5','half: Math.max(size.x, size.z) / 2','half: Math.max(size.x, size.z) / 4'),('szyld: patrzy w ścianę','nx: ox / len, nz: oz / len, color, seed: 0','nx: -ox / len, nz: -oz / len, color, seed: 0'),('szyld: także lampa','view.kind !== "neon" || !view.size) return null','!view.size) return null')): 
    if n=='roleta świeci': continue
    add('źródła: '+n,O,a,b,SO+(['wet-wiring'] if 'mokro' in n else []))
E=M+'wet-pane-feed.ts'
nums('dobór szyb: ruch oka',E,'far: 0.1',SO); add('dobór szyb: obrót ciaśniej',E,'turn: 0.9995','turn: 0.99999',SO); add('dobór szyb: obrót luźniej',E,'turn: 0.9995','turn: 0.998',SO); nums('dobór szyb: zasięg',E,'REACH = 45',SO,integer=True); nums('dobór szyb: gaśnięcie',E,'FADE = 5',SO,integer=True); nums('dobór szyb: kąt',E,'const SEEN = 0.5',SO)
for n,a,b in (('ściana tyłem',' || dx * pane.nx + dz * pane.nz >= 0',''),('bez szerokości szyby','dz * way.z + pane.half <','dz * way.z <'),('nowych szyb nie widać','at.of === wet.panesGiven && ',''),('kolejność wejścia',' || a.pane.x - b.pane.x || a.pane.z - b.pane.z','')): add('dobór szyb: '+n,E,a,b,SO)
C=M+'wet-scraps.ts'
nums('skrawek trawnika',C,'SCRAP = 40',SO,integer=True)
for n,a,b in (('kierunek obrysu','Math.abs(signedArea(g.ring))','signedArea(g.ring)'),('każda nawierzchnia','g?.surface !== "grass" || ','!g || '),('krawężnik też','if (Math.round(ground.uvs2[2 * v] ?? 0) !== SURFACE_CODE.grass) continue;',''),('od początku siatki','let v = from;','let v = 0;'),('stara barwa','SURFACE_COLOR.square.forEach((c, i) => (ground.colors[4 * v + i] = c));','')): add('skrawek trawnika: '+n,C,a,b,SO)
# podłączenie
WI=['wet-wiring']; Q=N+'wet-mirror-pass.ts'
for n,p,a,b,t in (
 ('mokro bez kreski',N+'city-look.ts','look.wet && look.ink && look.dusk && look.neons','look.wet && look.dusk && look.neons',WI),('mokro bez mroku',N+'city-look.ts','look.wet && look.ink && look.dusk && look.neons','look.wet && look.ink && look.neons',WI),('mokro bez neonów',N+'city-look.ts','look.wet && look.ink && look.dusk && look.neons','look.wet && look.ink && look.dusk',WI),
 ('przebiegi także na telefonie',N+'scene-passes.ts','if (materials.cityLook.wet && tier.lineArt) new','if (materials.cityLook.wet) new',WI),('przebiegi bez mokro',N+'scene-passes.ts','if (materials.cityLook.wet && tier.lineArt) new','if (tier.lineArt) new',WI),
 ('grunt telefonu nie odbija',N+'toon-material-factory.ts','look.wet && mirrorsItself && p.water === true','false',WI),('każdy materiał telefonu odbija',N+'toon-material-factory.ts','look.wet && mirrorsItself && p.water === true','look.wet && mirrorsItself',WI),('grunt komputera odbija sam',N+'toon-material-factory.ts','look.wet && mirrorsItself && p.water === true','look.wet && p.water === true',WI),('programy bez mokro',N+'toon-material-factory.ts','...(look.wet ? [WET_MIRROR,','...(look.rooms ? [WET_MIRROR,',WI),('uniformy szyb',N+'toon-material-factory.ts','  ...WET_PANE_UNIFORMS,\n','',WI),
 ('kto odbija sam',N+'toon-material.ts','this.mirrorsItself = !lineArt;','this.mirrorsItself = lineArt;',WI),('siatka bez mokro',N+'toon-material.ts','!lineArt, this.cityLook.wet)','!lineArt)',WI),
 ('siatka przebiegu bez karty',N+'toon-neon.ts','return field && this.gl ?','return field ?',WI),
 ('koło latarni ×0,5',N+'toon-wet-ground.ts','Math.min(1, 4 * (col[i - 3] ?? 0))','Math.min(1, 2 * (col[i - 3] ?? 0))',WI),('koło latarni ×3',N+'toon-wet-ground.ts','Math.min(1, 4 * (col[i - 3] ?? 0))','Math.min(1, 12 * (col[i - 3] ?? 0))',WI),('koło bez granicy',N+'toon-wet-ground.ts','Math.min(1, 4 * (col[i - 3] ?? 0))','4 * (col[i - 3] ?? 0)',WI),
 ('szyby zostają po domu',N+'toon-wet-ground.ts','else if (!this.given.delete(owner)) return;','else return;',WI),('zmiana szyb bez znaku',N+'toon-wet-ground.ts','    this.panesGiven++;\n','',WI),('nowy materiał bez szyb',N+'toon-wet-ground.ts','if (m.options.defines.includes(WET_MIRROR_LITE)) applyWetPanes(m, this.shown);','',WI),
 ('szyby domu zostają',M+'cell-builder.ts','    this.deps.materials.wet.givePanes(key, []);\n','',WI),('trawnik zawsze brukiem',M+'cell-builder.ts','if (this.deps.materials.cityLook.wet) paveScrap','paveScrap',WI),('trawnik zostaje',M+'cell-builder.ts','if (this.deps.materials.cityLook.wet) paveScrap(ground, from, entries.grounds.get(id));','',WI),
 ('komórka bez szyb',M+'cell-neon.ts','if (cityLook.wet) wet.givePanes','if (false) wet.givePanes',WI),('szyby bez mokro',M+'cell-neon.ts','if (cityLook.wet) wet.givePanes','wet.givePanes',WI),('drzwi po staremu',M+'cell-neon.ts','cityLook.wet ? countsOn : null','null',WI),('drzwi po nowemu bez mokro',M+'cell-neon.ts','cityLook.wet ? countsOn : null','countsOn',WI),
 ('telefon bez doboru szyb',M+'lamp-halos.ts','    this.panes?.aim(eye, f ? { x: f.x, z: f.z } : null);\n','',WI),('komputer dobiera szyby',M+'lamp-halos.ts','materials.cityLook.wet && materials.mirrorsItself ?','materials.cityLook.wet ?',WI),
 ('smugi szyldów zostają',M+'map-look.ts',', deps.materials.cityLook.dusk, deps.materials.cityLook.wet)',', deps.materials.cityLook.dusk)',WI),('smugi szyldów: inny rodzaj',M+'map-signs.ts','if (uv2.y > ${MAP_SIGN_KIND.reflection - 0.5} && uv2.y < ${MAP_SIGN_KIND.reflection + 0.5}) gl_Position','if (uv2.y > ${MAP_SIGN_KIND.reflection - 0.5}) gl_Position',WI),
 ('szyld gry bez deski','packages/engine/src/renderer/prop-views.ts','if (pane) wet.givePanes(name, [pane]);','',WI),('szyld gry w każdym wyglądzie','packages/engine/src/renderer/prop-views.ts','const pane = cityLook.wet ? signPane(','const pane = true ? signPane(',WI),('szyld gry zostaje w bruku','packages/engine/src/renderer/prop-views.ts','    this.deps.materials.wet.givePanes(name, []);\n','',WI),('malowane odbicie lampy','packages/engine/src/renderer/prop-views.ts','      if (this.deps.materials.cityLook.wet) return { meshes: [cone], flicker: null };\n','',WI),('malowane odbicie szyldu','packages/engine/src/renderer/prop-views.ts','street === null || this.deps.materials.cityLook.wet ? []','street === null ? []',WI),
 ('mokro poza full','packages/app/src/boot-params.ts','wet: on("mokro")','wet: parts.includes("mokro")',['packages/app/test/boot-params.test.ts']),('samo mokro nieczytane','packages/app/src/boot-params.ts',' || look.neons || look.wet ?',' || look.neons ?',['packages/app/test/boot-params.test.ts']),
 ('przebieg: obraz ćwiartki ×2',Q,'size: 0.25, camera','size: 0.5, camera',WI),('przebieg: marsz w pełnej',Q,'size: 0.5, camera','size: 1, camera',WI),('przebieg: jakość',Q,'quality === "high" ? "high" : "medium"','quality === "high" ? "medium" : "high"',WI),('przebieg: światło nieba ×0,5',Q,'0.6 * (parseInt','0.3 * (parseInt',WI),('przebieg: światło nieba ×3',Q,'0.6 * (parseInt','1.8 * (parseInt',WI),('przebieg: noc zawsze',Q,'const light = materials.neon.night;','const light = 1;',WI),('przebieg: mgła nieznana',Q,'materials.currentRig.fogDensity, 0, 0','0, 0, 0',WI),('przebieg: zły obraz sceny',Q,'effect.setTextureFromPostProcess("sceneSampler", small);','',WI),('przebieg: bez latarń',Q,'      effect.setArray4("lamps", materials.wet.lampCircles());\n','',WI),('przebieg: bez siatki',Q,'if (grid) effect.setTexture(NEON_SAMPLER','if (false) effect.setTexture(NEON_SAMPLER',WI),('przebieg: przesunięcie obiektywu',Q,'lens[8]!, lens[9]!','0, 0',WI)):
    add('podłączenie: '+n,p,a,b,t)
if bad:
    print('BŁĘDY'); [print(b) for b in bad]
json.dump(dict(opis='ADR-0143 P1c: mokra ulica z odbiciami, progi z obu stron i miejsca podłączenia',testy=[T+x+'.test.ts' for x in ('wet-mirror','wet-trace','wet-mix','wet-ground','wet-light','wet-sources','wet-wiring')],mutacje=out),open(R+'docs/mutacje/adr0143-p1c.json','w'),ensure_ascii=False,indent=1)
print(len(out))
