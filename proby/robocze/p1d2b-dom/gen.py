import json,re,sys
E='packages/engine/'; N=E+'src/npr/'; R=E+'src/renderer/'
T={k:E+'test/'+v+'.test.ts' for k,v in dict(A='neon-air',F='shop-fronts',T='neon-street',C='neon-scene',W='neon-wiring',L='neon-look',S='neon-sources',V='steam-vents',D='dusk-look',P='neon-field').items()}
src={}; out=[]; bad=[]
def rd(p):
    if p not in src: src[p]=open(p).read()
    return src[p]
def m(name,p,a,b,t,exp='pada'):
    c=rd(p).count(a)
    if c!=1: bad.append((name,c,a)); return
    out.append(dict(nazwa=name,plik=p,tekst=a,zamiana=b,oczekiwanie=exp,testy=[T[x] for x in t]))
def fmt(x): return ('%g'%x)
def num(name,p,ctx,t,lo=.5,hi=3):
    # ctx z jedną liczbą w nawiasach « »
    pre,rest=ctx.split('«'); n,post=rest.split('»'); a=pre+n+post; v=float(n)
    for w,k in (('w dół',lo),('w górę',hi)): m(f'{name} {w}',p,a,pre+fmt(v*k)+post,t)
A=N+'neon-air.ts'
num('mgła: odczyty na komputerze',A,'steps: { full: «8»,','A',.5,2); num('mgła: odczyty na telefonie',A,'lite: «4» },','T',.5,2)
num('mgła: jak daleko',A,'far: «96»,\n  thin','T'); num('mgła: rozstaw odczytów',A,'thin: «1.6»,','A')
num('mgła: siła światła',A,'light: «0.0032» * 56','A'); num('mgła: od',A,'near: [«10», 50]','A'); num('mgła: w pełni od',A,'near: [10, «50»]','A')
num('mgła: najwięcej',A,'most: «0.16»,','A'); num('mgła: tłumienie przy szyldzie',A,'held: «3»,\n','A'); num('mgła: czystość barwy',A,'clear: «1.1»,\n','A'); num('mgła: wysokość',A,'high: «13»,','A'); num('mgła: część stała',A,'even: «0.25»,','A')
for n,k,v in [('jasność między światłami','dark','5.8'),('spłaszczenie plam','knee','50'),('pełna barwa od','full','0.36'),('czystość','clear','0.46'),('siła','strong','0.055'),('cyjan z zieleni','cold','0.7'),('miękkość stopni','edge','0.75'),('udział stopni','stepped','0.55'),('siła rysunku płyt','drawn','1.6'),('fugi','joint','0.1'),('plamy lamp','pools','0.85')]:
    num('bruk: '+n,A,f'{k}: «{v}», ' ,'A',.5,1.3 if k in('clear','edge','pools') else 3) if rd(A).count(f'{k}: {v}, ')==1 else num('bruk: '+n,A,{'clear':'full: 0.36, clear: «0.46», '}.get(k,f'{k}: «{v}», '),'A',.5,1.3)
num('bruk: odblaski lamp',A,'glints: «0.85» }','A',.5,1.17)
m('bruk: fiolet między światłami',A,'night: "#523a6a"','night: "#3a526a"','A')
num('szyba: udział',A,'share: «0.3», most','A'); num('szyba: najwięcej',A,'most: «0.0016», clear','A'); num('szyba: barwa ściany',A,'0.0016, clear: «0.55», bars','A',.5,1.8); num('szyba: szprosy od',A,'bars: [«0.008», 0.03]','A'); num('szyba: szprosy do',A,'bars: [0.008, «0.03»]','A')
num('para: światło',A,'light: «0.62», held','T'); num('para: tłumienie',A,'held: «0.35», own','T'); num('para: własny fiolet',A,'least: «0.22»','T'); num('para: krycie',A,'over: «0.4» }','T')
m('para: barwa własna',A,'own: "#6a5c90"','own: "#5c6a90"','T')
m('mgła: wygaszenie u góry okna w dół',A,'F.tall - F.under - F.rise - 8)}','F.tall - F.under - F.rise - 14)}','A'); m('mgła: wygaszenie u góry okna w górę',A,'F.tall - F.under - F.rise - 8)}','F.tall - F.under - F.rise - 5)}','A')
m('mgła: koniec okna w dół',A,'F.tall - F.under - F.rise - 2)}','F.tall - F.under - F.rise - 5)}','A'); m('mgła: koniec okna w górę',A,'F.tall - F.under - F.rise - 2)}','F.tall - F.under - F.rise + 6)}','A')
m('mgła: nocą',A,'* neonAir.z;',';','A'); m('mgła: tylko dokąd znana',A,'min(dist, neonAir.w)','dist','A'); m('mgła: pod okiem ulicy',A,'max(high, 0.0) /','high /','A')
m('bruk: rysunek z ciemnych płyt w dół',A,'max(streetDrawn, 0.2)','max(streetDrawn, 0.05)','A'); m('bruk: rysunek z ciemnych płyt w górę',A,'max(streetDrawn, 0.2)','max(streetDrawn, 0.6)','A')
m('bruk: rysunek nad światłem',A,'to * seen * streetDrawn','to * seen','A'); m('bruk: dokąd znane',A,'* seen * streetDrawn, known)','* seen * streetDrawn, 1.0)','A')
m('bruk: własna jasność w świetle',A,'pow(pow(seen, ','pow(0.0 * pow(seen, ','A')
m('bruk: kostka jak narysowana od',A,'code > 3.5 &&','code > 2.5 &&','A') if False else None
m('bruk: kostka od w górę',A,'code > 3.5 && code < 4.5','code > 3.8 && code < 4.5','A'); m('bruk: kostka od w dół',A,'code > 3.5 && code < 4.5','code > 3.3 && code < 4.5','A'); m('bruk: kostka do w górę',A,'code > 3.5 && code < 4.5','code > 3.5 && code < 4.7','A'); m('bruk: kostka do w dół',A,'code > 3.5 && code < 4.5','code > 3.5 && code < 4.2','A')
m('bruk: blada barwa mniej czysta',A,'smoothstep(0.0, 0.5, clear)','1.0','A'); m('bruk: blada barwa do w dół',A,'smoothstep(0.0, 0.5, clear)','smoothstep(0.0, 0.25, clear)','A'); m('bruk: blada barwa do w górę',A,'smoothstep(0.0, 0.5, clear)','smoothstep(0.0, 1.5, clear)','A')
m('plamy lamp nocą',A,'neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);\n#endif`;','neonKnown(vWorldPos);\n#endif`;','A')
m('bruk tylko nocą',A,'neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));','neonKnown(vWorldPos));','A')
m('mgła przed ciemną szybą',A,'glass.a * (1.0 - facadeGlow)','0.0','A'); m('mgła w świetle liniowym',A,'vec3(${f(FILM.gamma)})) + haze','vec3(1.0)) + haze','A')
# siatka
G=N+'neon-field.ts'
m('siatka mgły: komórka w dół',G,'  mist: 4,','  mist: 2,','TC'); m('siatka mgły: komórka w górę',G,'  mist: 4,','  mist: 8,','TC')
for k,(st,ai,te) in dict(neon=('2.2','1.8','3'),own=('1.02','0.7','100'),venue=('3.2','1.4','1'),shop=('0.2','1','1'),lamp=('0.2','0.4','1'),rod=('2','3.2','3')).items():
    num(f'udział {k}: bruk',G,f'{k}: {{ street: «{st}», air: {ai}, tell: {te} }}','T'); num(f'udział {k}: mgła',G,f'{k}: {{ street: {st}, air: «{ai}», tell: {te} }}','T'); num(f'udział {k}: barwa',G,f'{k}: {{ street: {st}, air: {ai}, tell: «{te}» }}','T')
num('bursztyn: blady fiolet',G,'pale: «0.75»,','T',.5,1.33); num('bursztyn: siła',G,'amber: «0.6»,','T')
for i,(a,b) in enumerate([('white: [«0.5», 0.38, 0.95]','R'),('white: [0.5, «0.38», 0.95]','G'),('white: [0.5, 0.38, «0.95»]','B')]): num('bursztyn: biel '+b,G,a,'T')
num('szyld mapy: potęga na bruku',G,'low: «0.7»,','T',.5,1.43); num('światło nad brukiem',G,'over: «0.42»,','T')
m('barwę daje najmocniejsze: potęga w dół',G,'* f ** 3 *','* f ** 2 *','T'); m('barwę daje najmocniejsze: potęga w górę',G,'* f ** 3 *','* f ** 5 *','T')
for n,a,k in [('ławice 33 m','smoothNoise(x / «33», z / 33)',0),('ławice 10 m','smoothNoise(x / «10», z / 10)',0),('ławice: udział dużych','(«0.7» * smoothNoise',0),('ławice: udział małych','+ «0.5» * smoothNoise',0),('ławice: od','z / 10) - «0.4»)',0),('ławice: do','/ «0.32»));',0),('ławice: najrzadsza','return «0.25» + 1.3',0),('ławice: najgęstsza','0.25 + «1.3» * t',0)]: num('mgła, '+n,G,a,'T')
m('metr nad 12 w średniej mgły',G,'Math.min(F.most, f * air)','f * air','T'); m('prześwit: za domem',G,' < way[q + 1]!) return 0;',' < -1e9) return 0;','TP')
m('bursztyn tylko witryn i latarń',G,'(s.by === "shop" || s.by === "lamp") && r >= g','r >= g','T'); m('bursztyn: czerwień nad zielenią',G,'r >= g && g >= b','g >= b','T'); m('bursztyn: zieleń nad błękitem',G,'r >= g && g >= b','r >= g','T'); m('bursztyn: zieleń równa czerwieni',G,'r >= g && g >= b','r > g && g >= b','T'); m('bursztyn: błękit równy zieleni',G,'r >= g && g >= b','r >= g && g > b','T')
m('pręt jak szyld mapy na bruku',G,'s.by && s.by !== "rod" ? its','s.by ? its','T'); m('bruk: barwa do najjaśniejszego kanału',G,'(c < 3 ? most : 1)','1','T')
m('znane: rogi po prostej',G,'straight ? Math.hypot(off(x, bx), off(z, bz))','straight ? Math.max(off(x, bx), off(z, bz))','T'); m('znane: osie',G,': Math.max(off(x, bx), off(z, bz)));',': Math.hypot(off(x, bx), off(z, bz)));','T'); m('znane: przed startem',G,'    if (!this.eye) return 0;\n    const { x, z } = this.eye;\n    const [x0','    if (!this.eye) return 9;\n    const { x, z } = this.eye;\n    const [x0','T') if rd(G).count('    if (!this.eye) return 0;\n    const { x, z } = this.eye;\n    const [x0')==1 else None
m('znane: najwyżej do końca zaniku',G,'let far: number = F.fade[1];','let far: number = 999;','T')
m('ulica: wysokość z mapy',G,'this.heightAt(bx * F.block','(() => null as number | null)(','T') if False else None
m('ulica: bez wysokości',G,'?? this.floor + F.under) + F.over','?? this.floor) + F.over','T'); m('średnia mgły razy gęstość',G,'(thick * sumAir','(sumAir','T'); m('mgła: rząd w świecie',G,'mod(foot + j, up)','j','T')
m('światło w miejscu: poza oknem w górę',G,'y >= slot.floor + F.tall','y >= slot.floor + 2 * F.tall','T'); m('światło w miejscu: poza oknem w dół',G,'y >= slot.floor + F.tall','y >= slot.floor + F.tall / 2','T'); m('światło w miejscu: pod oknem',G,' || y < slot.floor ||',' ||','T'); m('światło w miejscu: cudzy blok',G,'if (slot.bx !== bx || slot.bz !== bz || y','if (y','T')
# tekstury i uniformy
O=N+'toon-neon.ts'
num('ulica pod okiem',O,'const SETTLE = «1.5»;','T'); num('światło po skoku',O,'const RISE = «0.4»;','TW'); num('pośpiech po skoku',O,'const HURRY = «2.5»;','W')
m('mgła: noc w uniformie',O,'    air.z = this.night;\n','    air.z = 1;\n','T'); m('mgła: noc z miasta',R+'mapcity/map-city.ts','neon.night = 1 - Math.max(0, Math.min(1, daylight))','neon.night = 1 - 0 * Math.max(0, Math.min(1, daylight))','C'); m('mgła: noc obcięta',R+'mapcity/map-city.ts','1 - Math.max(0, Math.min(1, daylight))','1 - daylight','C')
m('wysokość bruku z mapy',R+'mapcity/map-city.ts','    deps.materials.neon.heightAt = (x, z) => this.entries.heightAt(x, z);\n','','C')
m('światło tylko dokąd zapisane',O,'at.w = Math.min(written,','at.w = Math.min(1,','W'); m('mgła tylko dokąd zapisana',O,'Math.min(NEON_AIR_LOOK.far, field.written(true))','NEON_AIR_LOOK.far','T'); m('mgła od nowa po skoku',O,'(jumped ? 0 : air.w)','air.w','T'); m('ulica od razu po skoku',O,'(jumped || !Number.isFinite(slice) ? 1','(!Number.isFinite(slice) ? 1','T'); m('ulica od razu w grze krokowej',O,'(jumped || !Number.isFinite(slice) ? 1','(jumped ? 1','T')
m('pośpiech tylko do skutku',O,'(at.w < 1 ? HURRY : 1)','HURRY','W'); m('para: w dzień własna',O,'if (!l || share <= 0) return tint;','if (!l) return tint;','T'); m('para: najwyżej biel',O,'return Math.min(1, ((l[i]','return Math.min(9, ((l[i]','T')
m('tekstura bruku: blok',O,'    this.sendFlat(this.street, field.street, field.cells, field.side, cx, cz);\n','','T'); m('tekstura mgły: blok',O,'cx / per, cz / per);','cx, cz);','T'); m('tekstura bruku: zawijanie',O,'t.wrapU = t.wrapV = Constants','t.wrapU = Constants','C'); m('ustawienia karty po bloku',O,'    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);\n','','T')
m('próbnik bruku',O,'includes(NEON_STREET_SAMPLER)) m.setTexture(NEON_STREET_SAMPLER','includes(NEON_STREET_SAMPLER)) m.setTexture("x"','C'); m('próbnik mgły',O,'if (gl) m.setTexture(NEON_AIR_SAMPLER','if (gl) m.setTexture("x"','C')
m('światło w każdym materiale',N+'toon-material.ts','      this.neon.apply(m);\n','','CW')
K=N+'toon-material-factory.ts'
m('mgła nie na postaciach',K,'look.neons && !p.fill && !p.held && !p.emissive','look.neons && !p.held && !p.emissive','W'); m('mgła nie na trzymanym',K,'!p.fill && !p.held &&','!p.fill &&','W'); m('mgła nie na świecącym',K,'!p.held && !p.emissive','!p.held','W'); m('mgła tylko z neonami',K,'=> look.neons && !p.fill','=> !p.fill','WC')
m('neony tylko w swoim składniku',K,'...(look.neons && p.city ? [NEON] : [])','...(p.city ? [NEON] : [])','WC'); m('neony na bruku',K,'...(look.neons && p.city ? [NEON] : [])','...(look.neons && p.city === "facade" ? [NEON] : [])','W'); m('próbnik według powierzchni',K,'[p.city === "facade" ? NEON_SAMPLER : NEON_STREET_SAMPLER]','[NEON_SAMPLER]','W')
# witryny
H=N+'shop-fronts.ts'
for i,(a,n) in enumerate([('light: [«40», 2, 32, 107]','ziarno'),('light: [40, «2», 32, 107]','numer'),('light: [40, 2, «32», 107]','przesunięcie'),('light: [40, 2, 32, «107»]','części')]): num('los światła: '+n,H,a,'F',.5 if n!='numer' else 2)
for a,n in [('shutter: [«2», 37, 14, 101]','ziarno'),('shutter: [2, «37», 14, 101]','numer'),('shutter: [2, 37, «14», 101]','przesunięcie'),('shutter: [2, 37, 14, «101»]','części')]: num('los rolety: '+n,H,a,'F')
num('rolety od',H,'shut: «0.8»,','F',.5,1.25); num('róż od',H,'pink: [«0.66», 0.82]','F',.5,1.24); num('róż do',H,'pink: [0.66, «0.82»]','F',.8,1.2); num('wieczorem od',H,'from: [«0.35», 0.65]','F',.5,1.8); num('wieczorem do',H,'from: [0.35, «0.65»]','F',.6,1.5)
for a,n in [('[«0.82», [0.35','cyjan'),('[«0.66», [1, 0.42','róż'),('[«0.5», [0.75','zieleń')]: num('światło witryny od: '+n,H,a,'F',.5 if n=='zieleń' else .85,1.2)
m('co drugi róż w shaderze',H,'&& mod(c, 2.0) > 0.5 ?','&& mod(c, 2.0) > 1.5 ?','F'); m('co drugi róż w siatce',H,'&& c % 2 === 1 ? 0','&& c % 2 === 2 ? 0','F'); m('szerokość witryny',H,'% 1 > 0.5 ? 1 : 2','% 1 > 0.8 ? 1 : 2','F'); m('szerokość witryny w dół',H,'% 1 > 0.5 ? 1 : 2','% 1 > 0.2 ? 1 : 2','F'); m('bez neonów stary los',H,'#else\n${line}\n#endif','#else\n${line} \n#endif','F')
def call(p,line,n,t): m('witryny: '+n,p,'${shopLine("'+line+'")}' if p==N+'dusk-look.ts' else '${shopLine("'+line+'", "night")}',line,t)
call(N+'toon-city.ts','    float h = hash(vec2(c, seed * 53.0));','światło szyby','F'); call(N+'toon-city.ts','    float shutter = step(0.8, hash(vec2(c, seed * 7.0))) * night;','roleta szyby','F')
call(N+'dusk-look.ts','    float h = hash(vec2(c, seed * 53.0));','światło na ścianie','F'); call(N+'dusk-look.ts','    float open = 1.0 - step(0.8, hash(vec2(c, seed * 7.0)));','roleta na ścianie','F')
call(N+'toon-rooms.ts','    float h = hash(vec2(c, seed * 53.0));','światło wnętrza','F'); call(N+'toon-rooms.ts','  bool closed = gate || (front && step(0.8, hash(vec2(c, seed * 7.0))) * night > 0.5);','roleta wnętrza','F')
# źródła
Q=R+'mapcity/neon-sources.ts'
num('witryna: co ile metrów',Q,'shop: { every: «3»,','S',.5,2); num('witryna: siła',Q,'every: 3, power: «2.2»','S'); num('witryna: zasięg',Q,'power: 2.2, reach: «8», out','S',.5,1.5); num('witryna: przed ścianą',Q,'out: «1.3», up','S'); num('witryna: wysokość',Q,'out: 1.3, up: «1.3» }','S')
m('witryna lokalu',Q,'light[2] > light[1] && light[1] > light[0] ? { by: "venue" as const }','light[2] < 0 ? { by: "venue" as const }','S'); m('witryna: różowa to nie lokal',Q,'light[2] > light[1] && light[1] > light[0]','light[2] > light[1]','S'); m('witryna: roleta bez światła',Q,'if (!light) return [];','if (!light) return [{ x: 0, y: 0, z: 0, color: [1, 1, 1], power: 1, reach: 8, by: "shop" }];','S')
m('witryna: ucięta słabsza',Q,'Math.min((c + 1) * wide, w.length)]','(c + 1) * wide]','S'); m('witryna: resztka ściany w górę',Q,'w.length / wide - 0.01','w.length / wide - 0.6','S')
m('pręt to pręt',Q,', by: "rod" }]',' }]','S'); m('szyld gry to szyld gry',Q,'reach: P.own.reach, n, by: "own" }','reach: P.own.reach, n }','S'); m('latarnia to latarnia',Q,'reach: P.lamp.reach, by: "lamp" }','reach: P.lamp.reach }','S')
# poświaty i para
Z=R+'mapcity/prop-halo.ts'
num('poświata latarni',Z,'soft: «0.3»,','W'); num('plama latarni: siła',Z,'left: «0.45»,','C'); num('plama latarni: fiolet',Z,'pale: «0.75» }','C',.5,1.3)
for a,n in [('vec3(«0.62», 0.54, 0.86)','R'),('vec3(0.62, «0.54», 0.86)','G'),('vec3(0.62, 0.54, «0.86»)','B')]: num('plama latarni: barwa '+n,Z,a,'C')
m('plama bez neonów jak dotąd',Z,'* ${POOL.left}` : "vColor")','* ${POOL.left}` : "vColor * 0.9")','C')
Y=R+'steam-vents.ts'
num('para: dolna wysokość',Y,'at.y + «1.5»','V'); num('para: górna wysokość',Y,'at.y + «5»','V'); num('para: krycie górą',Y,'tint.a * «0.8»','V'); m('para: tylko gdy leci',Y,'if (v.on && neon?.field)','if (neon?.field)','V'); m('para: tylko z neonami',Y,'if (v.on && neon?.field)','if (v.on && neon)','V')
m('para: światło z renderera',R+'screen-fx.ts','camera.camera.position, this.deps.materials.neon)','camera.camera.position)','C')
# niebo
U=N+'dusk-look.ts'
num('niebo mroku nad dachami',U,'more: «1.5»,','D'); 
for a,n in [('plum: [«0.1025», 0.072, 0.117]','R'),('plum: [0.1025, «0.072», 0.117]','G'),('plum: [0.1025, 0.072, «0.117»]','B')]: num('niebo z neonami nad dachami '+n,U,a,'D')
m('niebo: neony tylko ze składnikiem',R+'atmosphere.ts','...(this.neons ? [NEON] : [])','NEON','C'); m('niebo: neony z renderera',R+'babylon-renderer.ts','this.materials.cityLook.dusk, this.materials.cityLook.neons)','this.materials.cityLook.dusk)','C')
# ściany
X=N+'neon-look.ts'
num('przy szyldzie od',X,'glow: { from: «0.12»,','L'); num('przy szyldzie do',X,'to: «0.8», gain','L',.5,1.5); num('przy szyldzie: ciemniej',X,'gain: [«-0.14», 0.7]','L'); num('przy szyldzie: jaśniej bordo',X,'gain: [-0.14, «0.7»]','L'); num('przy szyldzie: barwa',X,'hue: [«0.55», 0.66]','L',.5,1.5); num('ciepłe mniej',X,'warm: «0.75»,','L',.5,1.3); num('neon na zimnym domu od',X,'cold: [«0.35», 0.7] },\n','L',.5,1.5); num('neon na zimnym domu do',X,'cold: [0.35, «0.7»] },\n','L',.7,1.3)
num('fioletowy dom',X,'violet: «1.28»,','L'); num('śliwkowy dom',X,'plum: «1.4»,','L'); num('światło nieba',X,'light: «0.25», tint','L'); m('kolor śliwki',X,'plum: "#542a52"','plum: "#582f3e"','L')
m('bursztyn: zieleń od w dół',X,'smoothstep(1.0, 2.0, l.g','smoothstep(0.5, 2.0, l.g','L'); m('bursztyn: zieleń od w górę',X,'smoothstep(1.0, 2.0, l.g','smoothstep(1.4, 2.0, l.g','L'); m('bursztyn: zieleń do w dół',X,'smoothstep(1.0, 2.0, l.g','smoothstep(1.0, 1.6, l.g','L'); m('bursztyn: zieleń do w górę',X,'smoothstep(1.0, 2.0, l.g','smoothstep(1.0, 4.0, l.g','L')
m('bursztyn: czerwień od w dół',X,'smoothstep(0.9, 1.3, l.r','smoothstep(0.45, 1.3, l.r','L'); m('bursztyn: czerwień od w górę',X,'smoothstep(0.9, 1.3, l.r','smoothstep(1.05, 1.3, l.r','L'); m('bursztyn: czerwień do w dół',X,'smoothstep(0.9, 1.3, l.r','smoothstep(0.9, 1.15, l.r','L'); m('bursztyn: czerwień do w górę',X,'smoothstep(0.9, 1.3, l.r','smoothstep(0.9, 2.6, l.r','L'); m('bursztyn: bordo jak było',X,'max(l.g, 0.0001)) * (1.0 - wine)','max(l.g, 0.0001))','L')
m('światło wschodzi od oka',X,'* neonAt.w;\n  return (1.0','* 1.0;\n  return (1.0','L'); m('za szybą barwa domu',X,'    neonBehind = house;\n','','A')
# wpięcia w shader
M=N+'toon-shader.ts'
for n,a in [('plamy lamp','${NEON_STREET_LAMP_GLSL}\n'),('bruk','${NEON_STREET_GLSL}  float fog'),('mgła','${NEON_MIST_GLSL}#if'),('odblaski','${NEON_GLINT_GLSL}#ifdef')]:
    c=a[a.index('}')+1:]; m('shader: '+n,M,a,c,'A')
m('shader: rysunek płyt',N+'toon-city.ts','${NEON_DRAWN_GLSL}#ifdef PAINTED','#ifdef PAINTED','A')
if bad: print('ZŁE',*bad,sep='\n')
names=[o['nazwa'] for o in out]; assert len(set(names))==len(names),[n for n in names if names.count(n)>1]
json.dump(dict(opis='ADR-0143 P1d-2b: światło neonów na bruku i w barwnej mgle, progi z obu stron i miejsca podłączenia',testy=sorted(T.values()),mutacje=out),open('docs/mutacje/adr0143-p1d2b.json','w'),ensure_ascii=False,indent=1); open('docs/mutacje/adr0143-p1d2b.json','a').write('\n'); print(len(out))
