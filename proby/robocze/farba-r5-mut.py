import json
P='docs/mutacje/adr0143-p1d-farba.json'
d=json.load(open(P)); M=d['mutacje']
by={m['nazwa']:m for m in M}
W='packages/engine/src/npr/wall-paint.ts'; T='packages/engine/test/'
def fix(n,t,z): by[n]['tekst'],by[n]['zamiana']=t,z
fix('tablica brzeg w dół','edge: 0.05, least','edge: 0.025, least'); fix('tablica brzeg w górę','edge: 0.05, least','edge: 0.15, least')
fix('listwa bez piętra w dół','least: 2, calm','least: 1, calm'); fix('listwa bez piętra w górę','least: 2, calm','least: 6, calm')
e='${f(W.board.half + W.board.edge)}, '
fix('malunek pod literami',e+'abs(q0.y - storey * 1.25 + ${f(W.board.under)}));',e+'9.0);')
fix('cień farby na dachu','  if (abs(n.y) < 0.5) color = mix(','  if (abs(n.y) < 9.0) color = mix(')
new=[]
def add(n,t,z,plik=W,testy=('wall-calm',)):
    assert n not in by,n
    new.append(dict(nazwa=n,plik=plik,tekst=t,zamiana=z,oczekiwanie='pada',testy=[T+x+'.test.ts' for x in testy]))
def num(x): return str(int(x)) if float(x).is_integer() else str(round(x,6))
def both(n,pre,v,post,**k):
    for w,q in (('dół',.5),('górę',3)): add(f'{n} w {w}',pre+num(v)+post,pre+num(v*q)+post,**k)
add('szyldy na low bez znaku','marksScene(deps.materials.cityLook)','deps.materials.cityLook.ink',plik='packages/engine/src/renderer/mapcity/map-look.ts',testy=('city-look-wiring',))
add('cień ściany normalną w dół','  if (abs(n.y) < 0.5) color = mix(','  if (abs(n.y) < 0.25) color = mix(')
add('cień ściany normalną w górę','  if (abs(n.y) < 0.5) color = mix(','  if (abs(n.y) < 0.75) color = mix(')
add('bruk tylko w x','0.12 / max(px.x, px.y)','0.12 / px.x'); add('bruk tylko w z','0.12 / max(px.x, px.y)','0.12 / px.y')
add('rzędy na wyraźnej kostce',' * (1.0 - settsSeen);',';')
add('dzień w połowie nocny','vWorldPos, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0)','vWorldPos, clamp(selfLit, 0.0, 1.0)')
both('jeden kolor domu od','warm: [',1.03,', 1.09]'); both('jeden kolor domu do','warm: [1.03, ',1.09,']')
for n,a,b in (('od tuż wyżej',1.05,1.09),('od tuż niżej',1.01,1.09),('do tuż wyżej',1.03,1.11),('do tuż niżej',1.03,1.07)): add('jeden kolor domu '+n,'warm: [1.03, 1.09]',f'warm: [{a}, {b}]')
both('plamy jasności domu','tone: ',2.4,','); both('plamy jasności reszta','- 0.5), ',0.05,'), warm)')
add('plamy jasności z jednego szumu','(0.5 * (hue + rust) - 0.5)','(hue - 0.5)')
add('odcień cienia od pociągnięcia','vec3(hued * ${f(W.shade.hue)})','vec3(dark * ${f(W.shade.hue)})')
add('własna barwa od pociągnięcia','vec3(hued * ${f(W.shade.own)})','vec3(dark * ${f(W.shade.own)})')
both('spokój przy tablicy','calm: ',0.35,' }')
both('tablica tylko w sklepie','code < ',7.5,' ||'); add('tablica pod niskim piętrem','code < 7.5 || storey < ${f(W.board.least)}','code < 7.5')
add('plamy pod tablicą','patch1 = mix(0.5, patch1, calm * ','patch1 = mix(0.5, patch1, ')
add('odcień pod tablicą','warm), calm * (1.0 - trim));','warm), 1.0 - trim);')
both('listwa plamy','trim: { patch: ',0.4,','); both('listwa zacieki','streak: ',0.8,', even: 1.05'); both('listwa jasność','streak: 0.8, even: ',1.05,' }')
add('listwa każda ściana','step(0.5, code)','step(1.5, code)'); add('listwa żadna','step(0.5, code)','step(-0.5, code)')
add('listwa z pociągnięciami','float laidOn = open * (1.0 - trim);','float laidOn = open;')
add('listwa z pędzlem w świetle','* ${f(W.brush.reach[1])}) * (1.0 - trim);','* ${f(W.brush.reach[1])});')
add('listwa z plamą barwy','warm), calm * (1.0 - trim));','warm), calm);')
add('listwa bez znaku','if (trim > 0.5) drawnLine','if (trim > 1.5) drawnLine'); add('ściana ze znakiem listwy','if (trim > 0.5) drawnLine','if (trim > -0.5) drawnLine')
add('listwa ze stopniem światła','if (stucco > 0.5) return q;','if (stucco > 1.5) return q;'); add('ściana bez stopni światła','if (stucco > 0.5) return q;','if (stucco > -0.5) return q;')
add('listwa bez miary światła','  stucco = trim;\n','')
both('dach plama','roof: { size: ',30,','); both('dach głębokość','size: 30, deep: ',2,','); both('dach w dzień','deep: 2, day: ',0.4,','); both('dach mgła','haze: ',1.6,','); both('dach miękko','soft: ',3.5,' }')
add('dach bez wysokości','(p.xz + vec2(0.37, 0.61) * p.y)','p.xz')
R='${MONUMENT_MARK}.0) > %s) color = roofShade'
add('wierzch gzymsu jak dach',R%0.5,R%-0.5); add('wierzch gzymsu w górę',R%0.5,R%1.5)
add('dach bez plam','color = roofShade(color, vWorldPos);','color = color;')
add('mgła bez plam domu','fogColor * hazeWash','fogColor'); add('mgła bez plam ściany',"hazeWash = 1.0 + ${f(W.roof.haze)} * (patch1 - 0.5);",'hazeWash = 1.0;')
add('okruch bez miary plamy','farSoft(${f(W.patch.size / CELLS.noise)}, px)','${f(W.soft)}',testy=('wall-paint',))
F='packages/engine/src/npr/film-curve.ts'; L='packages/engine/src/npr/paint-look.ts'
both('granat od','far: [',60,', 160',plik=F,testy=('paint-look',)); both('granat do','far: [60, ',160,', 0.05',plik=F,testy=('paint-look',)); both('granat udział','160, ',0.05,']',plik=F,testy=('film-curve',))
add('niebo bez granatu','d) : 1.0;\n','d) : 0.0;\n',plik=L,testy=('paint-look',)); add('granat wszędzie','float filmFar = 0.0;','float filmFar = 1.0;',plik=F,testy=('film-curve','paint-look'))
M+=new
names=[m['nazwa'] for m in M]; assert len(set(names))==len(names)
print([(m['nazwa'],open(m['plik']).read().count(m['tekst'])) for m in M if open(m['plik']).read().count(m['tekst'])!=1],len(M),len(new))
open(P,'w').write(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
