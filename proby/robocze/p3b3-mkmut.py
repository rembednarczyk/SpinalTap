import json
R='packages/engine/src/renderer/'
M=R+'mapcity/'
T='packages/engine/test/'
LG,LL,LK,NC,LP,CE=[T+x for x in ('lantern-light.test.ts','lantern-lines.test.ts','lantern-look.test.ts','neon-curtain.test.ts','lane-planner.test.ts','facade2077-cell.test.ts')]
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
m('północny hak niżej o 1,5 m',L,'hookAt(ax, ay, az, aFaces)','hookAt(ax, ay - 1.5, az, aFaces)',[LL])
m('południowy hak o 1,5 m wzdłuż ulicy',L,'hookAt(bx, by, bz, bFaces)','hookAt(bx + 1.5, by, bz, bFaces)',[LL])
m('kabel zaczepiony w ścianie, nie na haku',L,'x: at.x + n.x * HOOK.reach','x: at.x',[LL,LG])
m('komórka: kabel z bliższej granicy wypada (x)',L,'x >= b.minX &&','x > b.minX &&',[LK]); m('komórka: kabel z dalszej granicy zostaje (x)',L,'x < b.maxX &&','x <= b.maxX &&',[LK])
m('komórka: kabel z bliższej granicy wypada (z)',L,'z >= b.minZ &&','z > b.minZ &&',[LK]); m('komórka: kabel z dalszej granicy zostaje (z)',L,'z < b.maxZ;','z <= b.maxZ;',[LK])
m('kabel wraca na kościół',L,'  [394.82, 8.36, -89.95,'.strip(),'[390.82, 8.36, -89.29,',[LL])
both('HOOK.plate',L,'plate: 0.12','0.12',[LG]); both('HOOK.thick',L,'thick: 0.03','0.03',[LG]); both('HOOK.reach',L,'reach: 0.1','0.1',[LG]); both('HOOK.ear',L,'ear: 0.045','0.045',[LG])
m('maszt.x −1',L,'{ x: 394.82, z: -89.86','{ x: 393.82, z: -89.86',[LL]); m('maszt.z −1 (w mur kościoła)',L,'z: -89.86,','z: -88.86,',[LL])
m('maszt.foot nad brukiem',L,'foot: -0.1','foot: 0',[LL]); m('maszt.foot ×3',L,'foot: -0.1','foot: -0.3',[LL])
m('maszt.top −0,4',L,'top: 9.45','top: 9.05',[LL]); m('maszt.top +0,4',L,'top: 9.45','top: 9.85',[LL]); both('maszt.wide',L,'wide: 0.18','0.18',[LL,LG])
N=M+'neon-curtain.ts'
m('STRETCH.from −5',N,'from: 247','from: 242',[LL]); m('STRETCH.from +5',N,'from: 247','from: 252',[LL]); m('STRETCH.to −5',N,'to: 412','to: 407',[LL]); m('STRETCH.to +5',N,'to: 412','to: 417',[LL]); both('STRETCH.aside',N,'aside: 7','7',[LL])
B=M+'lantern.ts'
both('CAP.over',B,'over: 1.13','1.13',[LK]); both('CAP.thick',B,'thick: 0.03','0.03',[LK])
both('HANGER',B,'const HANGER = 0.016;','0.016',[LK]); both('FRAME',B,'const FRAME = 0.35;','0.35',[LK]); both('LANTERN_GLOW',B,'export const LANTERN_GLOW = 1;','1',[LK],0.5,3)
both('obrót',B,'* 0.8;\n','0.8',[LK])
m('zawieszka zawsze',B,'  if (line - top < CAP.thick) return;\n','',[LK])
m('ściany bryły z własnymi normalnymi',B,'[sink.normals[i], sink.normals[i + 1], sink.normals[i + 2]] = [0, -1, 0]','[sink.normals[i]] = [sink.normals[i]!]',[LK])
m('szkło w miejscu zwykłej rury',B,'[LANTERN_SEED.pane, MAP_SIGN_KIND.tube]','[0, MAP_SIGN_KIND.tube]',[LK]); m('telefon: szkło w miejscu zwykłej rury',B,'[LANTERN_SEED.flat, MAP_SIGN_KIND.tube]','[0, MAP_SIGN_KIND.tube]',[LK])
S=M+'lantern-shader.ts'
both('LOOK.least',S,'least: 2,','2',[LK],1,6); both('LOOK.pixel',S,'pixel: 0.0014','0.0014',[LK])
both('CABLE_R',R+'drones/patrol-world.ts','const CABLE_R = 0.05;','0.05',[LK])
def rng(n,a,lo,hi,t,f=S):
    # a range: each end down and up
    k=a.split(':')[0]
    for tag,x in (('od ×0,5',(lo*.5,hi)),('od ×3',(lo*3,hi)),('do ×0,5',(lo,hi*.5)),('do ×3',(lo,hi*3))): m(f'{n} {tag}',f,a,f'{k}: [{round(x[0],6)}, {round(x[1],6)}]',t)
rng('LOOK.lift','lift: [0.004, 0.0015]',.004,.0015,[LK]); rng('LOOK.frame','frame: [0.045, 0.075]',.045,.075,[LG]); rng('LOOK.frameless','frameless: [8, 17]',8,17,[LG]); rng('LOOK.flat','flat: [18, 35]',18,35,[LG])
for k,v in (('rim','0.12'),('even','0.75'),('aslant','0.72'),('mean','0.5'),('white','0.38'),('heart','1.2'),('edge','0.5'),('day','0.52'),('noon','0.15')): both('LOOK.'+k,S,f'  {k}: {v},',v,[LG])
for k,v in (('green','0.4'),('blue','0.2'),('white','0.5'),('edge','0.72')): both('LOOK.ember.'+k,S,'ember: { green: 0.4, blue: 0.2, white: 0.5, edge: 0.72 }',v,[LG]) if 0 else [m(f'LOOK.ember.{k} {t}',S,'ember: { green: 0.4, blue: 0.2, white: 0.5, edge: 0.72 }','ember: { green: 0.4, blue: 0.2, white: 0.5, edge: 0.72 }'.replace(f'{k}: {v}',f'{k}: {round(float(v)*x,4)}'),[LG]) for t,x in (('×0,5',.5),('×3',3))]
m('LOOK.cream bez ciepła',S,'cream: [1, 0.949, 0.863]','cream: [1, 1, 1]',[LG])
for n,a_,b_ in (('ukos od 0,2 ×0,5','smoothstep(0.2, 0.9, facing)','smoothstep(0.1, 0.9, facing)'),('ukos od 0,2 ×3','smoothstep(0.2, 0.9, facing)','smoothstep(0.6, 0.9, facing)'),('ukos do 0,9 ×0,5','smoothstep(0.2, 0.9, facing)','smoothstep(0.2, 0.45, facing)'),('ukos do 0,9 ×3','smoothstep(0.2, 0.9, facing)','smoothstep(0.2, 2.7, facing)'),
 ('pas od 0,1 ×0,5','smoothstep(0.1, 1.0, abs','smoothstep(0.05, 1.0, abs'),('pas od 0,1 ×3','smoothstep(0.1, 1.0, abs','smoothstep(0.3, 1.0, abs'),('pas do 1 ×0,5','smoothstep(0.1, 1.0, abs','smoothstep(0.1, 0.5, abs'),('pas do 1 ×3','smoothstep(0.1, 1.0, abs','smoothstep(0.1, 3.0, abs'),
 ('serce od 0,1 ×0,5','smoothstep(0.1, 0.5, length','smoothstep(0.05, 0.5, length'),('serce od 0,1 ×3','smoothstep(0.1, 0.5, length','smoothstep(0.3, 0.5, length'),('serce do 0,5 ×0,5','smoothstep(0.1, 0.5, length','smoothstep(0.1, 0.25, length'),('serce do 0,5 ×3','smoothstep(0.1, 0.5, length','smoothstep(0.1, 1.5, length'),
 ('serce 0,4 ×0,5','1.0 - 0.4 * smoothstep','1.0 - 0.2 * smoothstep'),('serce 0,4 ×3','1.0 - 0.4 * smoothstep','1.0 - 1.2 * smoothstep')): m(n,S,a_,b_,[LG])
m('telefon: kwadrat bez obrotu do oka',S,'vec3(-to.y, 0.0, to.x)','vec3(1.0, 0.0, 0.0)',[LK])
G=M+'map-signs.ts'
m('szyba lampionu niepodpięta',G,'} else if (vPane > 0.0) {','} else if (vPane > 9.0) {',[LK])
m('bez przygaszenia z rozmiarem',G,' / (vSwell * vSwell)','',[LK])
m('bez górnej granicy światła',G,'  if (vPane > 0.0) a = min(a, 1.0);\n','',[LK])
m('wierzchołki lampionu niepodpięte',G,'    ${LANTERN_VERTEX}\n','',[LK])
m('telefon: kwadrat ciemnieje z boku',G,'vMeta.x > ${LANTERN_SEED.flat - 0.5} ? 1.0 : vFacing','vFacing',[LG])
m('lampy o każdej porze',G,'1.0 : vFacing, clamp(intensity * 2.0 - 1.0, 0.0, 1.0));','1.0 : vFacing, 1.0);',[LG])
P=M+'street-lanterns.ts'
both('ucho haka 1,6',P,'HOOK.ear * 1.6','1.6',[LG]); m('stopa masztu ×0,5',P,'[2.6, 0.14]','[1.3, 0.07]',[LG]); m('stopa masztu ×3',P,'[2.6, 0.14]','[7.8, 0.42]',[LG]); m('kołnierz masztu ×0,5',P,'[1.6, 1.1]','[0.8, 0.55]',[LG]); m('kołnierz masztu ×3',P,'[1.6, 1.1]','[4.8, 3.3]',[LG])
m('bez haków',P,'  for (const c of cablesIn(b)) for (const h of c.hooks) drawHook(sink, h);\n','',[LG]); m('bez masztu',P,'z < b.maxZ) drawMast(sink);','z < b.minZ) drawMast(sink);',[LG]); m('maszt w każdej komórce',P,'if (x >= b.minX && x < b.maxX && z >= b.minZ && z < b.maxZ) drawMast','drawMast',[LG])
m('maszt z bliższej granicy wypada (x)',P,'x >= b.minX','x > b.minX',[LG]); m('maszt z dalszej granicy zostaje (x)',P,'x < b.maxX','x <= b.maxX',[LG]); m('maszt z bliższej granicy wypada (z)',P,'z >= b.minZ','z > b.minZ',[LG]); m('maszt z dalszej granicy zostaje (z)',P,'z < b.maxZ','z <= b.maxZ',[LG])
both('THICK',P,'const THICK = 0.048;','0.048',[LK]); both('PIECES.full',P,'full: 12','12',[LK],6,36); both('PIECES.lite',P,'lite: 5','5',[LK],3,15); both('SHORT',P,'const SHORT = 0.2;','0.2',[LK])
m('telefon z bryłami',P,'  if (lite) return;\n','',[LK]); m('wachlarze bez lampionów',P,'  ...cablesIn(b).flatMap(onCable),\n','',[LK])
m('bez kabli wachlarzy',P,'for (const c of cablesIn(b)) cable(','for (const c of cablesIn(b).slice(0, 0)) cable(',[LK])
C=M+'cell-builder.ts'
m('komórka: losowe kable zostają',C,'facades ? quietSpans(spans) : spans','spans',[LK]); m('komórka: ciche bez parametru',C,'facades ? quietSpans(spans) : spans','quietSpans(spans)',[LK])
m('komórka bez szkła',C,'    if (this.deps.materials.cityLook.facades) planLanternGlass(','    if (!this.deps.signs) planLanternGlass(',[LK]); m('szkło bez parametru',C,'    if (this.deps.materials.cityLook.facades) planLanternGlass(','    planLanternGlass(',[LK])
m('komórka bez brył',C,'if (facades) planLanternBodies(','if (!this.deps) planLanternBodies(',[LK]); m('bryły bez parametru',C,'if (facades) planLanternBodies(','planLanternBodies(',[CE])
m('dawne kostki zostają',C,'this.deps.entries.drawnGround, facades);','this.deps.entries.drawnGround);',[LK])
Y=M+'canyon-plan.ts'
m('cableless pominięte',Y,'high <= low || s.cableless','high <= low',[LL]); m('bare pominięte',Y,'c.lanterns === null || bare','c.lanterns === null',[LK])
m('odcinki losowego kabla ×0,5',Y,'segments = 6','segments = 3',[LG]); m('odcinki losowego kabla ×3',Y,'segments = 6','segments = 18',[LG])
m('losowe lampiony co 1,6 ×0,5',Y,'s.width / 1.6)','s.width / 0.8)',[LL]); m('losowe lampiony co 1,6 ×3',Y,'s.width / 1.6)','s.width / 4.8)',[LL]); m('losowe lampiony od 3 ×0,5',Y,'Math.max(3, Math.floor(s.width / 1.6))','Math.max(2, Math.floor(s.width / 1.6))',[LL]); m('losowe lampiony od 3 ×3',Y,'Math.max(3, Math.floor(s.width / 1.6))','Math.max(9, Math.floor(s.width / 1.6))',[LL])
D=R+'drones/patrol-world.ts'
m('LINE_DROP zapas ×0,5',D,'LANTERN.high / 2 + 0.01','LANTERN.high / 2 + 0.005',[LK]); m('LINE_DROP zapas ×3',D,'LANTERN.high / 2 + 0.01','LANTERN.high / 2 + 0.03',[LK]); m('skrzynki kabli wszędzie',D,'.filter((b) => b.ring.some((r) => near(r.x, r.z)))','',[LK]) 
both('LINE_PIECE',D,'const LINE_PIECE = 3;','3',[LK],2,9); both('LINE_HALF',D,'const LINE_HALF = 0.17;','0.17',[LK])
m('powietrze bez wachlarzy',D,'  if (facades) prisms.push(...lineBoxes(near));\n','',[LK]); m('wachlarze w powietrzu bez parametru',D,'if (facades) prisms.push(...lineBoxes','prisms.push(...lineBoxes',[LK])
m('patrole omijają zdjęte kable',D,'facades ? quietSpans(own) : own','own',[LP]); m('patrole nie przelatują nad kablami',D,'pad: 0, leap: true };\n  }).filter','pad: 0 };\n  }).filter',[LK])
json.dump(dict(opis='ADR-0143 P3b-3: wachlarze kabli z lampionami nad deptakiem, lampion i miejsca podpięcia; liczby w obie strony',testy=[LL,LK,LG],mutacje=out),open('docs/mutacje/adr0143-p3b3.json','w'),ensure_ascii=False,indent=1)
print(len(out))
