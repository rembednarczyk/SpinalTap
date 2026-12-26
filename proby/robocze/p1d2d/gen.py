import json,sys
R='/home/user/SpinalTap/.claude/worktrees/swiatlo/'
E='packages/engine/src/'; N=E+'npr/'; M=E+'renderer/mapcity/'
T=lambda *a:[f'packages/engine/test/{x}.test.ts' for x in a]
LOOK=T('neon-look'); FIELD=T('neon-field'); SRC=T('neon-sources'); WIRE=T('neon-wiring'); DUSK=T('dusk-look'); LAMP=T('lantern-light')
muts=[]; texts={}
def text(p):
    if p not in texts: texts[p]=open(R+p).read()
    return texts[p]
def add(name,plik,tekst,zam,testy,ocz='pada'):
    c=text(plik).count(tekst)
    if c!=1: sys.exit(f'{name}: {c}x {tekst!r}')
    if tekst==zam: sys.exit(name)
    muts.append(dict(nazwa=name,plik=plik,tekst=tekst,zamiana=zam,oczekiwanie=ocz,testy=testy))
def num(x):
    s=('%.6f'%x).rstrip('0').rstrip('.'); return s if s not in('-0','') else '0'
def both(name,plik,pre,val,post,testy,down=.5,up=3):
    """pre+val+post is the unique text; the number goes down and up"""
    v=float(val)
    for tag,k in (('w dół',down),('w górę',up)): add(f'{name} {tag}',plik,pre+val+post,pre+num(v*k)+post,testy)
L=N+'neon-look.ts'; F=N+'neon-field.ts'; S=M+'neon-sources.ts'
# --- look
both('odczyt przed ścianą',L,'off: ','0.42',',',LOOK)
both('padanie światła',L,'fall: ','0.75',',',LOOK)
both('stopień 1 próg',L,'steps: [[','0.18',', 0.06]',LOOK); both('stopień 1 siła',L,'[[0.18, ','0.06',']',LOOK)
both('stopień 2 próg',L,'[','0.46',', 0.24]',LOOK); both('stopień 2 siła',L,'[0.46, ','0.24',']',LOOK)
both('stopień 3 próg',L,'[','1.18',', 0.46]',LOOK); both('stopień 3 siła',L,'[1.18, ','0.46',']',LOOK)
both('stopień 4 próg',L,'[','3.4',', 0.8]',LOOK); both('stopień 4 siła',L,'[3.4, ','0.8',']]',LOOK)
both('brzeg bez farby',L,'bare: ','0.22',',',LOOK); both('brzeg z farbą',L,'painted: ','0.08',' }',LOOK)
both('brzeg w pikselach',L,'soft: ','2.5',',',LOOK)
both('udział stopni',L,'stepped: ','0.84',',',LOOK,up=1.19); both('równa część',L,'even: ','0.55',',',LOOK)
both('całe światło',L,'  gain: ','1.15',',',LOOK)
both('blada barwa',L,'pale: ','0.1',',',LOOK); both('własny kolor ściany',L,'  own: ','0.45',',',LOOK)
add('blada barwa inna',L,'white: [0.8, 0.74, 0.78]','white: [0.74, 0.74, 0.78]',LOOK)
both('zimna szarość',L,'  cold: ','0.25',',',LOOK)
for n,h in (('slate','2f2e52'),('violet','2c2559'),('wine','502033'),('berry','501f40'),('plum','582f3e'),('brushed','0d3a4e')):
    add(f'kolor domu {n}',L,f'{n}: "#{h}"',f'{n}: "#404040"',LOOK)
both('cień pod pędzlem od',L,'shade: [','0.14',',',LOOK,up=2); both('cień pod pędzlem do',L,'shade: [0.14, ','0.36',']',LOOK)
both('co drugi zimny dom',L,'seed: ','0.5',', red',LOOK)
both('czerwień od',L,'red: [','1.085',',',LOOK,down=.95,up=1.02); both('czerwień do',L,'red: [1.085, ','1.13',']',LOOK,down=.98,up=3)
both('błękit od',L,'blue: [','0.8',',',LOOK,up=1.08); both('błękit do',L,'blue: [0.8, ','0.88',']',LOOK,down=.95)
both('czysta farba od',L,'clear: [','0.35',', 0.5], dark',LOOK,up=1.3); both('czysta farba do',L,'clear: [0.35, ','0.5','], dark',LOOK,down=.8)
both('udział koloru w cieniu',L,'dark: ','0.88',',',LOOK,up=1.13); both('udział koloru w świetle',L,'lit: ','0.5',', lamped',LOOK)
both('udział koloru bordo w świetle',L,'lamped: ','0.72',',',LOOK); both('cień domu od',L,', from: ','0.1',', to: 0.34',LOOK); both('cień domu do',L,'from: 0.1, to: ','0.34',' }',LOOK)
both('przy szyldzie od',L,'glow: { from: ','0.18',',',LOOK); both('przy szyldzie do',L,'from: 0.18, to: ','0.95',',',LOOK)
both('przy szyldzie jaśniej',L,'gain: [','0.5',', 0.4]',LOOK); both('przy szyldzie bordo jaśniej',L,'gain: [0.5, ','0.4',']',LOOK)
both('barwa szyldu',L,'hue: [','0.42',',',LOOK); both('barwa szyldu na bordo',L,'hue: [0.42, ','0.66',']',LOOK)
both('barwa neonu szeroko',L,'wide: [','0.08',',',LOOK); both('barwa neonu szeroko na bordo',L,'wide: [0.08, ','0.22',']',LOOK)
both('neon od czystości',L,'clear: [','0.7',', 0.95]',LOOK,up=1.2); both('neon do czystości',L,'clear: [0.7, ','0.95',']',LOOK,down=.8)
add('liliowe tablice',L,'lilac: "#e29cff"','lilac: "#ffffff"',LOOK)
both('kolano',L,'knee: { from: ','0.13',',',LOOK); both('miejsce nad kolanem',L,'room: ','0.25',',',LOOK); both('kolano bordo',L,'wine: ','0.55',', bright',LOOK)
both('jasność fioletu',L,'violet: ','1.18',',',LOOK); both('jasność bordo',L,'wine: ','0.88',', ochre',LOOK); both('jasność ochry',L,'ochre: ','1.15',',',LOOK)
both('ochra od',L,'clear: [','0.44',',',LOOK,up=1.1); both('ochra do',L,'clear: [0.44, ','0.5',']',LOOK,down=.9)
both('dachówka od',L,'tiles: [','1.4',',',LOOK,up=1.1); both('dachówka do',L,'tiles: [1.4, ','1.6',']',LOOK,down=.9)
both('niebo na ścianie',L,'light: ','0.3',',',LOOK); add('barwa nieba na ścianie',L,'tint: "#443c66"','tint: "#666666"',LOOK)
both('zimna farba od',L,'cold: [','1',', 1.08]',LOOK,up=1.05); both('zimna farba do',L,'cold: [1, ','1.08',']',LOOK,down=.95)
both('więcej nieba na zimnej',L,'more: ','4',' }',LOOK)
both('pastel',L,'pastel: ','0.7',',',LOOK)
both('stiuk w cieniu',L,'trim: [','1.45',',',LOOK); both('stiuk w świetle',L,'trim: [1.45, ','1.4',']',LOOK); both('opaska okna',L,'frame: ','0.13',',',LOOK)
both('światło witryny w górę',L,'reach: ','9',', gain',LOOK); both('siła światła witryny',L,'gain: ','1.8',' }',LOOK)
both('spadek światła witryny',L,', 0.0, 1.0), ','2','.0)`;',LOOK)
add('światło witryny od',L,'ground + 0.6)','ground + 1.8)',LOOK); add('światło witryny od, niżej',L,'ground + 0.6)','ground + 0.0)',LOOK)
add('siatka od środka w pionie, niżej',L,'F.tall / 2 - 5','F.tall / 2 - 10',LOOK); add('siatka od środka w pionie, wyżej',L,'F.tall / 2 - 5','F.tall / 2 - 2',LOOK)
add('siatka do brzegu w pionie, niżej',L,'F.tall / 2 - 1)','F.tall / 2 - 3)',LOOK); add('siatka do brzegu w pionie, wyżej',L,'F.tall / 2 - 1)','F.tall / 2 + 9)',LOOK)
add('listwa a ściana bez okien, niżej',L,'* 256.0) < 0.65','* 256.0) < 0.33',LOOK); add('listwa a ściana bez okien, wyżej',L,'* 256.0) < 0.65','* 256.0) < 1.95',LOOK)
add('opaska z daleka od, bliżej',L,'smoothstep(50.0, 130.0, dist)','smoothstep(25.0, 130.0, dist)',LOOK); add('opaska z daleka od, dalej',L,'smoothstep(50.0, 130.0, dist)','smoothstep(110.0, 130.0, dist)',LOOK)
add('opaska z daleka do, bliżej',L,'smoothstep(50.0, 130.0, dist)','smoothstep(50.0, 65.0, dist)',LOOK); add('opaska z daleka do, dalej',L,'smoothstep(50.0, 130.0, dist)','smoothstep(50.0, 390.0, dist)',LOOK)
add('opaska na kościele',L,'style > 3.5 || ','',LOOK); add('opaska na parterze',L,'q.y < storey * 1.25 || ','',LOOK); add('stiuk na dachu',L,'if (abs(n.y) > 0.5) return 0.0;','',LOOK)
add('brzeg do połowy światła',L,'0.5 * light);','5.0 * light);',LOOK)
both('pędzel na świetle',L,'light *= 1.0 + ','0.8',' * brushEdge',LOOK)
add('jasność z szyldem dalej w kolorze domu',L,'share = mix(share, ','share = mix(share, 0.0 * ',LOOK)
both('neon od słabego światła, próg dolny',L,'* smoothstep(','0.02',', 0.2, near)',LOOK,down=-3,up=5); both('neon od słabego światła, próg górny',L,'smoothstep(0.02, ','0.2',', near)',LOOK)
add('noc a dzień',L,'* seen, night);','* seen, 1.0);',LOOK); add('światło w dzień',L,'neonKnown(vWorldPos) * neonNight','neonKnown(vWorldPos)',LOOK)
add('światło na dachu',L,'if (abs(n.y) < 0.5) {','if (true) {',LOOK) if False else None
# --- field
both('bok siatki',F,'size: ','256',',',FIELD+LOOK); both('wysokość siatki',F,'tall: ','40',',',FIELD+LOOK,down=.5)
both('blok siatki',F,'block: ','16',',',FIELD,up=2)
both('krok na komputerze',F,'full: ','1',',',FIELD,down=2,up=4); both('krok na telefonie',F,'lite: ','2',' }',FIELD,up=2)
both('spód pod ulicą',F,'under: ','8',',',FIELD); both('stopnie spodu',F,'rise: ','8',',',FIELD); both('najwięcej światła',F,'most: ','12',',',FIELD+LOOK)
both('najdalszy zasięg',F,'reach: ','14',',',FIELD); both('gaśnięcie od',F,'fade: [','96',',',LOOK,up=1.15); both('gaśnięcie do',F,'fade: [96, ','112',']',LOOK+FIELD,down=.9)
both('skok oka',F,'jump: ','48',',',FIELD)
both('spadek światła, potęga',F,'/ reach) ** ','3',';',FIELD); both('spadek światła, kwadrat',F,'d * d * ','0.55',' +',FIELD); both('spadek światła, środek',F,'0.55 + ','0.6',')',FIELD)
add('metr przy ścianie',F,'const CORNERS = [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]','const CORNERS = [[-0.225, -0.225], [0.225, -0.225], [-0.225, 0.225], [0.225, 0.225]]',FIELD)
add('metr przy ścianie, za szeroki',F,'const CORNERS = [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]','const CORNERS = [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]',FIELD)
add('zapas pół stopnia, mniej',F,'1.5 * F.rise','1.0 * F.rise',FIELD); add('zapas pół stopnia, więcej',F,'1.5 * F.rise','3 * F.rise',FIELD)
both('za tablicą',F,'Math.max(','0.12',',',FIELD); add('przed tablicą, połowa',F,'0.5 - (0.5 *','0.5 - (0.0 *',FIELD); add('przed tablicą, w tył',F,'0.5 - (0.5 *','0.5 + (0.5 *',FIELD)
add('dom na drodze światła',F,'if (shut) continue;','',FIELD+WIRE); add('dach niżej niż droga',F,'shut = y + dy * way[q]! < way[q + 1]!','shut = true',FIELD)
add('kolejność bloków',F,'(a, b) => a.d - b.d','(a, b) => b.d - a.d',FIELD); add('blok od nowa po zmianie',F,'if (this.job?.slot === s) this.job = null;','',FIELD)
add('zapamiętane dachy',F,'      this.solidTops.delete(blockKey(bx, bz));\n','',FIELD); add('sąsiednie bloki',F,'Math.abs(s.bx - bx) > 1','Math.abs(s.bx - bx) > 0',FIELD)
add('znak źródła bez siły',F,'${s.power.toFixed(3)}','',FIELD); add('znak źródła bez wysokości',F,'${s.y.toFixed(2)}','',FIELD); add('znak źródła bez barwy',F,'${s.color.map((c) => c.toFixed(3)).join()}','',FIELD)
add('źródło gaśnie',F,'      by.delete(owner);\n      this.touchBlock(key);','',FIELD+WIRE)
# --- sources
both('rozmiar tablicy',S,'size: ','1.7',',',SRC); both('siła tablicy',S,'gain: ','0.42',',',SRC); both('najmniej tablicy',S,'least: ','0.5',',',SRC); both('na metr tablicy',S,'more: ','0.35',',',SRC); both('najwięcej tablicy',S,'most: ','1.5',',',SRC)
both('zasięg tablicy',S,'reach: ','7',', out',SRC); both('przed ścianą tablica',S,'reach: 7, out: ','0.75',' }',SRC)
both('siła szyldu gry',S,'own: { gain: ','5.4',',',SRC); both('zasięg szyldu gry',S,'gain: 5.4, reach: ','11',' }',SRC)
both('przy tablicy siła',S,'close: { gain: ','3.3',',',SRC); both('przy szyldzie gry siła',S,'own: ','1.8',',',SRC); both('przy tablicy zasięg',S,'own: 1.8, reach: ','3.2',' }',SRC)
both('hologram',S,'holo: ','0.45',',',SRC)
both('rurka co ile',S,'tube: { every: ','2',',',SRC); both('rurka siła',S,'power: ','0.26',',',SRC); both('rurka zasięg',S,'reach: ','4.4',',',SRC); both('rurka przed ścianą',S,'reach: 4.4, out: ','0.7',' }',SRC)
add('rurka niżej, bliżej',S,'at(1) - 0.3','at(1) - 0.15',SRC); add('rurka niżej, dalej',S,'at(1) - 0.3','at(1) - 0.9',SRC)
both('pręt siła',S,'rod: { power: ','0.183',',',SRC); both('pręt zasięg',S,'0.183, reach: ','6',' }',SRC)
both('lampion siła',S,'lantern: { power: ','0.1',',',SRC); both('lampion zasięg',S,'0.1, reach: ','3.8',' }',SRC)
both('witryna co ile',S,'shop: { every: ','4',',',SRC); both('witryna siła',S,'power: ','0.25',',',SRC); both('witryna zasięg',S,'0.25, reach: ','8',',',SRC); both('witryna przed ścianą',S,'reach: 8, out: ','0.5',',',SRC)
add('witryna barwa',S,'light: [0.84, 0.72, 0.5]','light: [0.5, 0.72, 0.84]',SRC)
both('latarnia siła',S,'lamp: { power: ','0.9',',',SRC); both('latarnia zasięg',S,'0.9, reach: ','14',' }',SRC+FIELD)
both('najkrótsza ściana witryny',S,'w.length < ','3',' ||',SRC)
add('światło od smug i szkła',S,'if (DARK_KINDS.has(kind)) continue;','',SRC); add('światło od poświaty lampy',S,'if (is(LAMP_SEED)) continue;','',SRC)
add('tylko z bliska',S,'near >= NEAR_ONLY.kind ? near - NEAR_ONLY.kind : near','near',SRC); add('witryna podniesionego domu',S,' || f.b.lifted','',SRC); add('witryna zasłoniętej ściany',S,' || hiddenWall(f, w)','',SRC)
# --- wiring
X=N+'toon-neon.ts'
both('wejście światła',X,'const RISE = ','0.4',';',WIRE)
add('od nowa po skoku',X,'at.w = 0;',';',WIRE); add('wiersz tekstury',X,'gl.pixelStorei(gl.UNPACK_ROW_LENGTH, field.cells);','',WIRE); add('warstwa tekstury',X,'gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, field.high);','',WIRE); add('miejsce bloku w tekstach',X,'4 * (cz * high * cells + cx)','4 * (cz * high * cells)',WIRE); add('ustawienia karty po bloku',X,'gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);','',WIRE)
C=M+'map-city.ts'; CN=M+'city-neon.ts'
both('ms na klatkę',CN,'const NEON_SLICE = ','3',';',WIRE)
add('domy nie zasłaniają',C,'deps.materials.neon.solids = (...box) => this.entries.solidsIn(...box);','',WIRE)
add('nowy dom bez odświeżenia',C,'if (view.kind === "building") this.deps.materials.neon.touch(bounds);','',WIRE)
add('dom znika bez odświeżenia',C,'if (b) this.deps.materials.neon.touch(b.bounds);','',WIRE)
add('światło przed komórkami',C,'if (this.queue.pending <= this.queue.later) lightCity','lightCity',WIRE); add('gracz czeka na światło',C,'this.queue.later - this.deps.materials.neon.waiting;','this.queue.later;',WIRE); add('miasto gotowe bez światła',C,' + this.deps.materials.neon.waiting;',';',WIRE)
add('siatka bez wysokości ulicy',CN,'entries.heightAt(eye.x, eye.z) ?? 0, whole','0, whole',WIRE); add('całość przy krokach',CN,'whole ? Infinity : NEON_SLICE','NEON_SLICE',WIRE)
B=M+'cell-builder.ts'
add('komórka bez świateł',B,'    this.giveNeon(cell, signs);\n','',WIRE); add('daleka bryła bez okien nad wejściem',B,'cell.frames, facades, neons);','cell.frames, facades);',WIRE); add('bliska bryła bez okien nad wejściem',B,'cell.fronts?.built, neons);','cell.fronts?.built);',WIRE)
add('pusta komórka świeci dalej',M+'cell-queue.ts','    this.deps.builder.forgetNeon(key);\n','',WIRE)
Q=M+'map-entries.ts'
both('dom o ile wyżej',Q,'b.view.height + ','0.6',' }',WIRE); add('dom na słupach zasłania',Q,'b && b.view.soffit === undefined ?','b ?',WIRE)
P=E+'renderer/prop-views.ts'
add('szyld gry nie świeci',P,'if (prop.light && !buried) materials.neon.field?.give(name, propSources(view, prop.light, at));','',WIRE); add('szyld pod ulicą świeci',P,'if (prop.light && !buried)','if (prop.light)',WIRE); add('szyld pod ulicą świeci po terenie',P,'      if (buried) materials.neon.field?.give(u.name, []);\n','',WIRE); add('szyld gaśnie po terenie',P,'if (buried) materials.neon.field?.give(u.name, []);','materials.neon.field?.give(u.name, []);',WIRE); add('zabrany szyld świeci',P,'    if (e.lightKey) materials.neon.field?.give(e.lightKey, []);\n','',WIRE)
H=M+'lamp-halos.ts'
add('latarnie nie świecą',H,'    this.materials.neon.field?.give("lamps", lampSources(lamps));\n','',WIRE); add('poświata latarni po staremu',H,'materials.cityLook.neons)','false)',WIRE)
both('poświata latarni',M+'prop-halo.ts','soft: ','0.53',',',WIRE); both('rdzeń latarni',M+'prop-halo.ts','core: ','0.7',' }',WIRE)
Z=M+'facade-plan.ts'
add('okna nad wejściem od nowa',Z,'(runOn === "upper" && y0 >= split) ? u0 : 0','false ? u0 : 0',WIRE); add('okna parteru dalej za wejściem',Z,'(runOn === "upper" && y0 >= split)','runOn === "upper"',WIRE); add('ściana niedzielona nad parterem',Z,'if (runOn === "upper" && u0 > 0 && y0 < split && y1 > split) {','if (false) {',WIRE)
D=N+'toon-material-factory.ts'
CW=WIRE+T('city-look-wiring')
add('neony na bruku',D,'...(look.neons && p.city === "facade" ? [NEON] : [])','...(look.neons ? [NEON] : [])',CW); add('neony bez parametru',D,'...(look.neons && p.city === "facade" ? [NEON] : [])','...(p.city === "facade" ? [NEON] : [])',CW); add('bez próbnika',D,'...(look.neons && p.city === "facade" ? [NEON_SAMPLER] : [])','',CW)
add('gęsta siatka na telefonie',N+'toon-material.ts','this.cityLook.neons, !lineArt)','this.cityLook.neons, false)',WIRE)
U=N+'dusk-look.ts'
both('śliwka czerwień',U,'plum: [','0.055',',',DUSK); both('śliwka zieleń',U,'plum: [0.055, ','0.03',',',DUSK); both('śliwka błękit',U,'0.03, ','0.053',']',DUSK)
both('dachy od',U,'high: [','12',',',DUSK,up=1.8); both('dachy do',U,'high: [12, ','24',']',DUSK,down=.6); both('dachy ile',U,'more: ','1.5',' }',DUSK)
add('śliwka w dzień',U,'* duskNow * mix(1.0, ','* mix(1.0, ',DUSK)
both('lampion z daleka',M+'lantern-shader.ts','even: ','0.92',',',LAMP)
A='packages/app/src/boot-params.ts'
add('neony poza full',A,'neons: on("neony")','neons: parts.includes("neony")',['packages/app/test/boot-params.test.ts']); add('sam parametr neony',A,'|| look.neons ? look','? look',['packages/app/test/boot-params.test.ts'])
for k in ('-50','-297'): add(f'znak braku dachu {k}, bez różnicy',F,'const NO_SOLID = -99;',f'const NO_SOLID = {k};',FIELD,'przechodzi')
names=[m['nazwa'] for m in muts]; dup={n for n in names if names.count(n)>1}
if dup: sys.exit(dup)
json.dump(dict(opis='ADR-0143 P1d-2, porcja a: światło neonów na ścianach (liczby z obu stron, siatka, źródła, podłączenie)',testy=LOOK+FIELD+SRC+WIRE,mutacje=muts),open(R+'docs/mutacje/adr0143-p1d2a.json','w'),ensure_ascii=False,indent=1)
open(R+'docs/mutacje/adr0143-p1d2a.json','a').write('\n')
print(len(muts))
