import json,re
R='/home/user/SpinalTap/.claude/worktrees/karp/'
K='packages/engine/src/renderer/koi-carp/'
M=[]
src={}
def rd(f):
    if f not in src: src[f]=open(R+f).read()
    return src[f]
def m(n,f,a,b):
    c=rd(f).count(a); assert c==1,(n,f,a,c); M.append(dict(nazwa=n,plik=f,tekst=a,zamiana=b,oczekiwanie='pada'))
def num(x): 
    s=('%.6g'%x); return s
def two(n,f,ctx,val,lo=.5,hi=3):
    # ctx: tekst z %s w miejscu liczby
    for k,name in ((lo,'×%g'%lo),(hi,'×%g'%hi)): m('%s %s'%(n,name),f,ctx%val,ctx%num(float(val)*k))
F=K+'carp-flight.ts'; H=K+'carp-hologram.ts'; S=K+'carp-sculpture.ts'; P=K+'carp-shape.ts'; C=K+'koi-carp.ts'; G='packages/engine/src/npr/koi-glow.ts'
for n,c,v in [('co ile lot','  every: %s,','60'),('spóźnienie','  late: %s,','15'),('fala','  wave: %s,','2.4'),('przelot','  swim: %s,','14'),('rozproszenie','  apart: %s,','4.4'),('powrót neonu','  back: %s,','3'),('wzbicie','  rise: %s,','2.8'),('prędkość','  speed: %s,','3.3'),('rozpęd','  start: %s,','2.6')]: two(n,F,c,v)
m('hologram także w dzień',F,'if (day) return null;','')
m('każda minuta tak samo',F,'roll(minute) * FLIGHT.late','0.5 * FLIGHT.late')
two('mocniejszy start',F,'1 + %s * (1 - ease(3, 4.5, f.t))','0.5')
m('mocniejszy start dłużej',F,'(1 - ease(3, 4.5, f.t))','(1 - ease(3, 9, f.t))')
two('krycie na starcie',F,'%s * (1 - ease(1.5, 3, f.t))','0.55')
m('krycie na starcie dłużej',F,'(1 - ease(1.5, 3, f.t))','(1 - ease(1.5, 6, f.t))')
two('przygaszenie neonu',F,'1 - %s * ease(-FLIGHT.wave, -FLIGHT.wave + 0.9','0.62',.5,1.5)
two('jasność fali',F,'+ %s * waveAt(f, along) : 1','1.5')
two('szerokość fali',F,'/ %s) ** 2)','0.25')
two('kołysanie ogona',F,'(0.05 + %s * q * q)','0.5')
two('okres kołysania',F,'* t) / %s - 3.4 * q)','2.9')
m('tor niżej o 2 m',F,'[319.9, 17.9, -89.6], [320.5, 17.7, -86]','[319.9, 15.9, -89.6], [320.5, 15.7, -86]')
m('tor w kolumnie patrolu i nisko',F,'[307.7, 15.5, -81.2], [305.2, 15.2, -84.4]','[307.7, 8.5, -81.2], [305.2, 8.2, -84.4]')
m('tor w ścianę kliniki',F,'[317.8, 16.9, -79.6], [314.6, 16.4, -78.3]','[317.8, 12.9, -71.6], [314.6, 12.4, -70.3]')
two('koral od',H,'const FAR = { from: %s,','46',.5,1.4)
two('koral do',H,'to: %s, coral: [1, 0.56','68',.8,1.5)
m('koral tylko na grzbiecie',H,'line: [1.25, -0.4]','line: [1.25, 0.6]')
m('koral na całej rybie',H,'line: [1.25, -0.4]','line: [1.25, -1.3]')
m('koral z bliska',H,'line: [1.25, -0.4]','line: [0.6, -0.4]')
two('granica koralu',H,'soft: %s,','0.2')
two('jaśniej w dali',H,'more: %s,','0.9')
two('brzeg w dali',H,'more: 0.9, rim: %s,','0.5')
two('oczy w dali',H,'rim: 0.5, eye: %s }','0.4')
two('limit skóry od',H,'const HELD = { from: %s,','38',.5,1.25)
m('limit skóry pełny od 68 m',H,'from: 38, to: 50,','from: 38, to: 68,')
m('limit skóry pełny od 40 m',H,'from: 38, to: 50,','from: 38, to: 40,')
m('limit koralu wyżej',H,'coral: [1, 0.68, 0.58]','coral: [2, 1.2, 1.1]')
m('limit lodu wyżej',H,'ice: [0.4, 0.8, 0.95]','ice: [1, 1.4, 1.6]')
for n,c,v in [('krycie z dołu','near: %s, wall: 0.5','0.25'),('krycie przed ścianą','wall: %s,','0.5'),('krycie w dali','far: %s, edge','0.62'),('krycie brzegu','edge: %s }','0.25')]: two(n,H,c,v)
two('głowa na wprost od',H,'const TURNED = { from: %s,','0.5',.5,1.6)
two('głowa na wprost do',H,'to: %s, skin','0.9',.7,3)
two('skóra głowy',H,'skin: %s,','0.62')
two('brzeg głowy',H,'less: %s }','0.75',.5,1.33)
two('odstęp linii',H,'const LINES = { step: %s,','0.17')
two('ciemność linii',H,'dark: %s }','0.75',.8,1.3)
m('linie na telefonie',H,'${lite ? "  a *=','${!lite ? "  a *=')
m('oczy bez własnego rodzaju',H,'side(n), [0.05, 0.02, 0.08], 2);','side(n), [0.05, 0.02, 0.08], 1);')
m('jedno oko rośnie w bok',H,'eye.z *= sign(position.z);','')
m('pysk hologramu otwarty',H,'  snout(face, m, smooth(0, 0)[0]);\n','')
two('czubek pyska',P,'export const TIP = %s;','0.178')
m('pysk rzeźby czarny',S,'seen ? PAINT.bone : PAINT.shade, null, false, seen ? 1 : 0.62);\n    }','PAINT.ink, null, false, seen ? 1 : 0.62);\n    }')
m('pysk rzeźby otwarty',S,'for (let i = 0; i < SNOUT.length; i++) {\n      const pts','for (let i = 0; i + 1 < SNOUT.length; i++) {\n      const pts')
m('bez kreski pyska na czubku',S,'ink([snoutAt(1, 208, 0.01), [-TIP - 0.01, -0.045, 0], snoutAt(1, -28, 0.01), ...','ink([...')
two('rurki',S,'const TUBE = %s;','0.0405')
two('noc na farbie',S,'night: %s,','0.62'); two('dzień na farbie',S,'day: %s }','1.5')
for n,c,v in [('zasięg reflektora','reach: %s,','3.2'),('najmniej światła','least: %s,','0.72'),('siła reflektora','more: %s,','0.62'),('najwięcej światła','most: %s }','1.12')]: two(n,S,c,v)
two('ruch ogona, s',P,'tail: %s,','7'); two('ruch płetw, s',P,'fin: %s,','5'); two('wychylenie ogona',P,'wide: %s,','0.46'); two('ruch od',P,'from: %s } as const;','0.7',.5,1.3)
two('ruch z bliska',C,'const NEAR = %s;','170'); two('dzień od',C,'const DAY = %s;','0.5')
two('sekunda świata',C,'const PER_SECOND = %s;','60')
two('siła nocą',C,'night: %s,','1'); two('poświata',C,'glow: %s,','1'); two('zmierzch od',C,'dusk: %s }','0.25',.5,1.8)
m('fala na łuskach słabsza',C,'const WAVE_LIGHT = [1.1, 0.55, 0.4]','const WAVE_LIGHT = [0.55, 0.27, 0.2]'); m('fala na łuskach mocniejsza',C,'const WAVE_LIGHT = [1.1, 0.55, 0.4]','const WAVE_LIGHT = [3.3, 1.65, 1.2]')
m('rysowany zawsze',C,'if (this.holo.isEnabled() !== on) this.holo.setEnabled(on);','this.holo.setEnabled(true);')
m('poświata zostaje po locie',C,'if (!on || !f) return this.materials.neon.koi.set(null);','if (!on || !f) return;')
m('ruch w pauzie',C,'if (this.seconds === this.drawn) return;','')
m('poświata nie gaśnie w rozproszeniu',C,' * (1 - f.apart) ** 0.8','')
m('poświata od razu cała',C,'Math.min(1, Math.max(0, f.t + 0.4) / 1.6)','1')
m('fala po łuskach w dzień',C,'if (this.daylight > DAY || (f !== null && f.t > 0.5)) return;','if (f !== null && f.t > 0.5) return;')
m('karp nie zna godziny',C,'    this.carp.setDaylight(this.daylight);\n',''); m('karp nie zna zegara',C,'    this.carp.setClock(this.seconds);\n','')
two('zasięg na ścianie',G,'wall: { reach: %s,','15'); two('siła na ścianie',G,'reach: 15, power: %s }','5'); two('zasięg na bruku',G,'street: { reach: %s,','9.5'); two('siła na bruku',G,'reach: 9.5, power: %s }','0.42')
m('program bez poświaty przy powstaniu',G,'    this.programs.add(m);\n    this.write(m);','    this.programs.add(m);')
V='packages/engine/src/renderer/prop-views.ts'
m('karp w każdym wyglądzie',V,'materials.cityLook.rooms && isKoiSign(view)) this.buildCarp','isKoiSign(view)) this.buildCarp')
m('karp przy każdym szyldzie',V,'materials.cityLook.rooms && isKoiSign(view)) this.buildCarp','materials.cityLook.rooms) this.buildCarp')
m('karp bez warstwy blasku',V,'    for (const m of carp.glowing) stage.glow.addIncludedOnlyMesh(m);\n','')
m('karp bez cienia',V,'    for (const m of carp.casters) shadow.addStaticCaster(m);\n','')
m('karp zostaje bez szyldu',V,'''    sign.root.onDisposeObservable.addOnce(() => {
      for (const m of this.koi.drop()) stage.glow.removeIncludedOnlyMesh(m);
    });
''','')
m('karp nie jest ruszany w klatce',V,'    this.koi.update(eye);\n','')
m('telefon z pełnym shaderem',V,'new KoiCarp(stage.scene, materials, stage.options.quality === "low")','new KoiCarp(stage.scene, materials, false)')
B='packages/engine/src/renderer/babylon-renderer.ts'
m('karp nie wie o dniu',B,'      this.props.koi.setDaylight(effect.daylight);\n','')
m('karp bez zegara gry','packages/app/src/game-frame.ts','  renderer.koiCarp?.setClock(session.sim.clock.seconds);\n','')
N='packages/engine/src/npr/'
m('ściany bez poświaty',N+'neon-look.ts','+ koiGlowOnWall(p);',';'); m('bruk bez poświaty',N+'neon-air.ts','color += koiGlowOnStreet(vWorldPos.xz).rgb * streetDrawn','color += 0.0 * streetDrawn')
m('poświata w programach bez karpia',N+'toon-material-factory.ts','look.neons && look.rooms && p.city ? [KOI_GLOW.define]','look.neons && p.city ? [KOI_GLOW.define]')
m('programy bez zapisu poświaty',N+'toon-neon.ts','      if (defines.includes(KOI_GLOW.define)) this.koi.apply(m);\n','')
json.dump(dict(opis='Neon Koi (ADR-0143 P4): karp z blachy i neonu nad szyldem i hologram, który z niego wypływa: rozkład lotów i tor, kształt, pysk, światło i ruch rzeźby, farba hologramu z bliska i z daleka, zegar gry, zmierzch, poświata na ścianach i bruku, podłączenia',testy=['packages/engine/test/koi-carp-flight.test.ts','packages/engine/test/koi-carp-sculpture.test.ts','packages/engine/test/koi-carp-hologram.test.ts','packages/engine/test/koi-carp.test.ts','packages/app/test/pause-still-session.test.ts'],mutacje=M),open(R+'docs/mutacje/koi-karp.json','w'),ensure_ascii=False,indent=1)
print(len(M))
