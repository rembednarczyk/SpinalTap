import json
R='packages/engine/src/renderer/'
M=R+'mapcity/'
T='packages/engine/test/'
LL,LK,NC,LP,CE=[T+x for x in ('lantern-lines.test.ts','lantern-look.test.ts','neon-curtain.test.ts','lane-planner.test.ts','facade2077-cell.test.ts')]
out=[]
def m(n,f,a,b,t,e='pada'):
    s=open(f).read(); assert s.count(a)==1,(n,s.count(a))
    out.append(dict(nazwa=n,plik=f,tekst=a,zamiana=b,testy=t,oczekiwanie=e))
def both(n,f,a,v,t,lo=None,hi=None,e='pada'):
    assert v in a
    for tag,x in (('×0,5',lo if lo is not None else float(v)*.5),('×3',hi if hi is not None else float(v)*3)):
        m(f'{n} {tag}',f,a,a.replace(v,str(round(x,6))),t,e)
L=M+'lantern-lines.ts'
for k,v in (('wide','0.23'),('high','0.31'),('hang','0.27'),('first','0.8'),('every','1.55'),('last','0.6')): both('LANTERN.'+k,L,f'{k}: {v}',v,[LL,LK])
both('LINE_SAG.least',L,'least: 0.35',"0.35",[LL]); both('LINE_SAG.share',L,'share: 0.035','0.035',[LL])
m('MEASURED ×0,5: miara równa z dokładnością testu',L,'const MEASURED = 60;','const MEASURED = 30;',[LL],'przechodzi')
m('MEASURED ×3: miara równa z dokładnością testu',L,'const MEASURED = 60;','const MEASURED = 180;',[LL],'przechodzi')
m('komórka: połowa kabli w dwóch',L,'x >= b.minX && x < b.maxX','x >= b.minX && x <= b.maxX + 20',[LK])
m('quietSpans niczego nie cichnie',L,'onStretch(s) ? { ...s, cableless: true } : s','s',[LL])
m('kabel niżej o 1 m wpada w ulicę albo szyld',L,'a: { x: ax, y: ay, z: az }','a: { x: ax, y: ay - 1.5, z: az }',[LL])
m('kabel przesunięty o 1,5 m wzdłuż ulicy',L,'b: { x: bx, y: by, z: bz }','b: { x: bx + 1.5, y: by, z: bz }',[LL])
B=M+'lantern.ts'
both('CAP.over',B,'over: 1.13','1.13',[LK]); both('CAP.thick',B,'thick: 0.03','0.03',[LK])
both('HANGER',B,'const HANGER = 0.016;','0.016',[LK]); both('FRAME',B,'const FRAME = 0.35;','0.35',[LK]); both('LANTERN_GLOW',B,'export const LANTERN_GLOW = 1;','1',[LK],0.5,3)
both('obrót',B,'* 0.8;\n','0.8',[LK])
m('zawieszka zawsze',B,'  if (line - top < CAP.thick) return;\n','',[LK])
S=M+'lantern-shader.ts'
both('LOOK.least',S,'least: 2,','2',[LK],1,6); both('LOOK.pixel',S,'pixel: 0.0014','0.0014',[LK])
both('CABLE_R',R+'drones/patrol-world.ts','const CABLE_R = 0.05;','0.05',[LK])
m('LOOK.lift ×0,5',S,'lift: [0.004, 0.0003]','lift: [0.002, 0.00015]',[LK]); m('LOOK.lift ×3',S,'lift: [0.004, 0.0003]','lift: [0.012, 0.0009]',[LK])
m('LOOK.frame ×0,5',S,'frame: [0.06, 0.1]','frame: [0.03, 0.05]',[LK]); m('LOOK.frame ×3',S,'frame: [0.06, 0.1]','frame: [0.18, 0.3]',[LK])
both('LOOK.spread',S,'spread: 0.3','0.3',[LK]); both('LOOK.white',S,'white: 0.38','0.38',[LK],None,1); both('LOOK.heart',S,'heart: 1.2','1.2',[LK]); both('LOOK.edge',S,'edge: 0.5','0.5',[LK]); both('LOOK.day',S,'day: 0.35','0.35',[LK],None,1)
G=M+'map-signs.ts'
m('szyba lampionu niepodpięta',G,'} else if (vPane > 0.0) {','} else if (vPane > 9.0) {',[LK])
m('bez przygaszenia z rozmiarem',G,' / (vSwell * vSwell)','',[LK])
m('bez górnej granicy światła',G,'  if (vPane > 0.0) a = min(a, 1.0);\n','',[LK])
m('wierzchołki lampionu niepodpięte',G,'    ${LANTERN_VERTEX}\n','',[LK])
P=M+'street-lanterns.ts'
both('THICK',P,'const THICK = 0.048;','0.048',[LK]); both('PIECES.full',P,'full: 12','12',[LK],6,36); both('PIECES.lite',P,'lite: 6','6',[LK],3,18); both('SHORT',P,'const SHORT = 0.2;','0.2',[LK])
m('telefon z bryłami',P,'  if (lite) return;\n','',[LK]); m('wachlarze bez lampionów',P,'  ...cablesIn(b).flatMap(onCable),\n','',[LK])
m('bez kabli wachlarzy',P,'for (const c of cablesIn(b)) cable(','for (const c of cablesIn(b).slice(0, 0)) cable(',[LK])
C=M+'cell-builder.ts'
m('komórka: losowe kable zostają',C,'facades ? quietSpans(spans) : spans','spans',[LK]); m('komórka: ciche bez parametru',C,'facades ? quietSpans(spans) : spans','quietSpans(spans)',[LK])
m('komórka bez szkła',C,'    if (this.deps.materials.cityLook.facades) planLanternGlass(','    if (!this.deps.signs) planLanternGlass(',[LK]); m('szkło bez parametru',C,'    if (this.deps.materials.cityLook.facades) planLanternGlass(','    planLanternGlass(',[LK])
m('komórka bez brył',C,'if (facades) planLanternBodies(','if (!this.deps) planLanternBodies(',[LK]); m('bryły bez parametru',C,'if (facades) planLanternBodies(','planLanternBodies(',[CE])
m('dawne kostki zostają',C,'this.deps.entries.drawnGround, facades);','this.deps.entries.drawnGround);',[LK])
Y=M+'canyon-plan.ts'
m('cableless pominięte',Y,'high <= low || s.cableless','high <= low',[LL]); m('bare pominięte',Y,'c.lanterns === null || bare','c.lanterns === null',[LK])
D=R+'drones/patrol-world.ts'
both('LINE_PIECE',D,'const LINE_PIECE = 3;','3',[LK],2,9); both('LINE_HALF',D,'const LINE_HALF = 0.17;','0.17',[LK])
m('powietrze bez wachlarzy',D,'  if (facades) prisms.push(...lineBoxes(near));\n','',[LK]); m('wachlarze w powietrzu bez parametru',D,'if (facades) prisms.push(...lineBoxes','prisms.push(...lineBoxes',[LK])
m('patrole omijają zdjęte kable',D,'facades ? quietSpans(own) : own','own',[LP]); m('patrole nie przelatują nad kablami',D,'pad: 0, leap: true };\n  }).filter','pad: 0 };\n  }).filter',[LK])
json.dump(dict(opis='ADR-0143 P3b-3: wachlarze kabli z lampionami nad deptakiem, lampion i miejsca podpięcia; liczby w obie strony',testy=[LL,LK],mutacje=out),open('docs/mutacje/adr0143-p3b3.json','w'),ensure_ascii=False,indent=1)
print(len(out))
