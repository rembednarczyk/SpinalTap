import json
T='packages/sim/test/'
TB,SO,KS=[T+'police-turn-back.test.ts'],[T+'police-solids.test.ts'],[T+'police-kerb-solids.test.ts']
D='packages/sim/src/world/police-driver.ts';P='packages/sim/src/world/police-solids.ts';K='packages/sim/src/world/police-kerb.ts';B='packages/sim/src/content/barrier-index.ts';G='packages/sim/src/systems/police-stages.ts'
M=[]
HU=[T+'police-unit-golden.test.ts',T+'police-chase.test.ts',T+'police-pursuit.test.ts',T+'police-solids.test.ts',T+'police-turn-back.test.ts']
def m(n,f,a,b,t,o='pada'):
    assert open(f).read().count(a)==1,(n,open(f).read().count(a))
    M.append(dict(nazwa=n,plik=f,tekst=a,zamiana=b,testy=t,oczekiwanie=o))
def num(id,name,f,pre,v,post,t,lo,hi):
    for x in (lo,hi): m(f'{id}: {name} {v} na {x}',f,pre+v+post,pre+x+post,t)
num('G-2186','FACED',D,'const FACED = ','5',';',TB,'2.5','15')
num('G-2186','FOLD.cos',D,'cos: ','-0.5',', at: 0.5',TB,'-0.75','-0.25')
num('G-2186','FOLD.at',D,'cos: -0.5, at: ','0.5',',',TB,'0.25','1.5')
num('G-2186','FOLD.past',D,'past: ','2',' } as const',TB,'1','6')
num('G-2186','TURNED',D,'const TURNED = ','0.3',';',TB,'0.15','0.9')
m('G-2186: progressOn bez kierunku',D,'+ (against ? FACED : 0)','',TB)
m('G-2186: foldNear bez granicy z przodu',D,' && cum[k]! < along + ahead; k++','; k++',TB)
m('G-2186: poza wezwaniem też w miejscu',D,'call ? foldNear(path, along, look) : null','foldNear(path, along, look)',TB)
m('G-2186: bez zawracania w punkcie',D,'call ? foldNear(path, along, look) : null','null',TB)
m('G-2186: celuje dalej niż punkt',D,'fold === null || there ? along + look : fold;','along + look;',TB)
m('G-2186: cel w punkcie także na nim',D,'fold === null || there ? along + look : fold;','fold ?? along + look;',TB)
m('G-2186: krzywizna drogi czytana przez punkt',D,'exact && fold === null','exact',TB)
m('G-2186: krzywizna czytana tuż przed punktem',D,'exact && fold === null','exact && !there',TB)
m('G-2186: bez pełnego skrętu, gdy cel z tyłu',D,'turning && Math.abs(alpha) > Math.PI / 2','false',TB)
m('G-2186: nie staje na czas obrotu',D,'  if (turning) goal = 0;\n','',TB)
m('G-2186: kierunek także w pościgu',G,'tessenHunts(ctx.state.domain.heat) ? null : attitude(car.q).yaw','attitude(car.q).yaw',HU)
m('G-2186: podłączenie kierunku w police-stages',G,'tessenHunts(ctx.state.domain.heat) ? null : attitude(car.q).yaw','null',TB)
for n,v,lo,hi in [('TOUCH','0.15','0.075','0.45'),('WANTED','0.3','0.15','0.9'),('OVER_STEP','0.1','0.05','0.3'),('OVER_MOST','0.7','0.35','2.1'),('APART','0.2','0.1','0.6')]: num('G-2188',n,P,f'const {n} = ',v,';',SO,lo,hi)
for x in M:
    if x['nazwa']=='G-2188: APART 0.2 na 0.1': x.update(oczekiwanie='przechodzi',nazwa=x['nazwa']+' (gęściej, tylko koszt)')
num('G-2188','HELD.behind',P,'behind: ','1',',',SO,'0.5','3')
num('G-2188','HELD.ahead',P,'ahead: ','5',' }',SO,'2.5','15')
m('G-2188: obrys bez boków',P,'...places(HALF_L).flatMap((l): Pt[] => [[-HALF_W, l], [HALF_W, l]]), ','',SO)
m('G-2188: obrys bez przodu i tyłu',P,', ...places(HALF_W).flatMap((w): Pt[] => [[w, -HALF_L], [w, HALF_L]])','',SO)
m('G-2188: bez wnętrza wozu',P,'DISCS.every((l) => at(0, l, HALF_W + room)) && ','',SO)
m('G-2188: bez szybkiej drogi (równoważna, tylko koszt)',P,'at(0, 0, Math.hypot(HALF_W, HALF_L) + room) || ','',SO,'przechodzi')
m('G-2188: co metr zamiast co pół',P,'s += 0.5','s += 1',SO)
m('G-2188: najmniejsze zamiast największego odsunięcia',P,'Math.abs(over) > Math.abs(most)','most === 0',SO)
m('G-2188: tylko w prawo',P,'[-k * OVER_STEP, k * OVER_STEP]','[k * OVER_STEP]',SO)
m('G-2188: tylko w lewo',P,'[-k * OVER_STEP, k * OVER_STEP]','[-k * OVER_STEP]',SO)
m('G-2188: podłączenie w police-stages',G,'(call ? overForSolids(u.path, u.along) : 0)','0',SO)
m('G-2188: także w pościgu',G,'(call ? overForSolids(u.path, u.along) : 0)','overForSolids(u.path, u.along)',HU)
num('G-2188','REACH',B,'const REACH = ','3.5',';',SO,'1.75','10.5')
for x in ('4','24'): m(f'G-2188: CELL 8 na {x} (wielkość komórki pamięci, tylko koszt)',B,'const CELL = 8;',f'const CELL = {x};',SO,'przechodzi')
PA=[T+'police-parked-cars.test.ts',T+'police-round-parked.test.ts']
num('G-2185','SIDE_ROOM',D,'export const SIDE_ROOM = ','0.4',';',PA,'0.2','1.2')
m('G-2185: bez płotów w clearOfMap',P,'return near.length === 0 || clearOfPieces(near, x, z, surfaceY(x, z), room);','return true;',KS)
m('G-2185: bez mebli i ścian w clearOfMap',P,'  if (!clearOfSolids(x, z, room)) return false;\n','',KS)
m('G-2185: zjazd bez brył',K,' && clear(p.x, p.z, PASS_ROOM)','',KS)
m('G-2185: PASS_ROOM zjazdu o połowę zapasu mniej',K,'clear(p.x, p.z, PASS_ROOM)','clear(p.x, p.z, PASS_ROOM - 0.12)',KS)
m('G-2185: PASS_ROOM zjazdu z trzykrotnym zapasem',K,'clear(p.x, p.z, PASS_ROOM)','clear(p.x, p.z, PASS_ROOM + 0.46)',KS)
m('G-2185: bez miejsca przed nosem',K,'for (let d = NOSE; d >=','for (let d = 0; d >=',KS)
for x in M:
    if x['nazwa'] in ('G-2188: REACH 3.5 na 10.5',): x.update(oczekiwanie='przechodzi',nazwa=x['nazwa']+' (więcej płotów w komórce, tylko koszt)')
json.dump(dict(opis='Radiowóz przy krawężniku i na ciasnych skrętach (G-2185, G-2186, G-2188)',testy=TB+SO+KS,mutacje=M),open('docs/mutacje/radiowoz-kraweznik.json','w'),ensure_ascii=False,indent=1)
print(len(M))
