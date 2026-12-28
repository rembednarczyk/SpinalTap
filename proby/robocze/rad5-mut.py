import json
W='/home/user/SpinalTap/.claude/worktrees/radiowoz3/'
P='packages/sim/src/'
M=[]
def m(n,f,a,b,exp='pada',t=None):
  s=open(W+P+f).read(); assert s.count(a)==1,(n,s.count(a))
  d=dict(nazwa=n,plik=P+f,tekst=a,zamiana=b,oczekiwanie=exp)
  if t: d['testy']=['packages/sim/test/'+x+'.test.ts' for x in t]
  M.append(d)
k='world/police-parked.ts'
m('PARKED_ROOM 0.02',k,'PARKED_ROOM = 0.05;','PARKED_ROOM = 0.02;')
m('PARKED_ROOM 0.15',k,'PARKED_ROOM = 0.05;','PARKED_ROOM = 0.15;')
m('LEVEL 1.5',k,'const LEVEL = 3;','const LEVEL = 1.5;')
m('LEVEL 9',k,'const LEVEL = 3;','const LEVEL = 9;')
m('zasięg bez połowy',k,'2 * LOOK_ON +','LOOK_ON +')
m('zasięg ×2',k,'2 * LOOK_ON +','4 * LOOK_ON +')
m('zasięg bez drogi hamowania',k,' + (v * v) / (2 * BRAKE)','')
m('zaparkowane bez własnego odstępu',k,', beside: PARKED_ROOM','')
k='world/police-driver.ts'
m('gapAhead: odstęp jak od innych',k,'halfW + (o.beside ?? SIDE_ROOM)','halfW + SIDE_ROOM')
k='world/police-beside.ts'
m('besideSpeed: odstęp jak od innych',k,'half.x + (o.beside ?? TOUCH)','half.x + TOUCH')
k='world/police-kerb.ts'
m('zjazd bez patrzenia na zaparkowane',k,' || !clearOfParked(path, a, half, parked)','')
m('zjazd: odstęp 0,2',k,'half + SIDE_ROOM)','half + SIDE_ROOM / 2)')
m('zjazd: odstęp 1,2',k,'half + SIDE_ROOM)','half + SIDE_ROOM * 3)')
m('NOSE 0.6',k,'const NOSE = 1.2;','const NOSE = 0.6;')
m('NOSE 3.6',k,'const NOSE = 1.2;','const NOSE = 3.6;')
m('zjazd: sam koniec drogi',k,'d >= -STRETCH;','d >= -5;')
m('PULL_REACH 10',k,'PULL_REACH = 20;','PULL_REACH = 10;')
m('PULL_REACH 60 (dalsze auta nic nie zmieniają)',k,'PULL_REACH = 20;','PULL_REACH = 60;','przechodzi')
k='systems/police-dispatch.ts'
m('zjazd w pościgu też',k,'tessenHunts(ctx.state.domain.heat) ? [] : parkedNear','false ? [] : parkedNear')
m('następne spoza pierścienia pasów',k,'d.units.length >= MAX_UNITS && player ?','false && player ?')
m('dispatch: porzucone w trzech',k,'if (allOut(d) || !near)','if (d.units.length >= MAX_UNITS || !near)')
k='systems/police-stages.ts'
m('zaparkowane w pościgu i obok drogi',k,'call ? parkedAhead(ctx, car)','true ? parkedAhead(ctx, car)')
m('call bez pościgu',k,'const call = !hunt && u.aside === 0;','const call = u.aside === 0;')
m('nie staje przed zaparkowanym',k,', gapAhead(car, u.path, u.along, parked, 0, BRAKE_LAG));',', Infinity);')
m('nie zwalnia przed zaparkowanym obok',k,'[...near, ...parked])','near)')
k='world/police-chase.ts'
m('isOut: porzucone na służbie',k,'u.stage !== "return" && !deserted(u)','u.stage !== "return"')
m('isOut: wracające na służbie',k,'u.stage !== "return" && !deserted(u)','!deserted(u)')
m('allOut: porzucone w trzech',k,'d.units.filter((u) => !deserted(u)).length >= MAX_UNITS','d.units.length >= MAX_UNITS')
m('allOut: czwarte',k,'!deserted(u)).length >= MAX_UNITS','!deserted(u)).length > MAX_UNITS')
m('allOut: dwa',k,'!deserted(u)).length >= MAX_UNITS','!deserted(u)).length >= MAX_UNITS - 1')
m('chaseLacks: porzucone, które dołączyło',k,'d.units.filter((u) => isOut(u) && joined','d.units.filter((u) => u.stage !== "return" && joined')
m('keptOnHunt: kolejność z porzuconym',k,'d.units.filter((o) => isOut(o) && !joined','d.units.filter((o) => o.stage !== "return" && !joined')
m('keptOnHunt: porzucone trzyma miejsce',k,'  if (!isOut(u)) return false;','  if (u.stage === "return") return false;')
k='world/police-block.ts'
m('blokada: kolejność z porzuconym',k,'.filter((o) => isOut(o) && !joined','.filter((o) => o.stage !== "return" && !joined')
k='world/police-pursuit.ts'
m('miejsce za autem graczki z porzuconym',k,'(o) => o === u || isOut(o)','(o) => o.stage !== "return"')
k='systems/traffic-player-cars.ts'
m('COMING_TO_REST 1.5',k,'COMING_TO_REST = 3;','COMING_TO_REST = 1.5;')
m('COMING_TO_REST 9',k,'COMING_TO_REST = 3;','COMING_TO_REST = 9;')
m('SHORT 0.5',k,'const SHORT = 1;','const SHORT = 0.5;')
m('SHORT 3',k,'const SHORT = 1;','const SHORT = 3;')
m('czytane tam, gdzie jest, nie gdzie stanie',k,'const rest = v / (2 * brake);','const rest = 0;')
m('dalej niż stanie',k,'const rest = v / (2 * brake);','const rest = v / brake;')
m('poziom 1 m',k,'self.position.y) > 2 ||','self.position.y) > 1 ||')
m('poziom 6 m',k,'self.position.y) > 2 ||','self.position.y) > 6 ||')
m('w pościgu też',k,' || (c.police && tessenHunts(ctx.state.domain.heat))) continue;',') continue;')
m('w pościgu żadnego auta',k,'(c.police && tessenHunts(ctx.state.domain.heat))','tessenHunts(ctx.state.domain.heat)')
k='systems/traffic-bodies.ts'
m('nadwozie już w aucie też stoi',k,'met && met.at > 0 ? met.at : null','met ? met.at : null')
k='systems/traffic-yield.ts'
m('ruch nie czyta wychylenia nadwozia',k,'  hold(out, roomBeforeStanding(ctx, self, far, BRAKE));\n','')
k='systems/traffic-yield.ts'
h=['traffic-golden','traffic-clock','traffic-near']
m('ruch BRAKE 3',k,'export const BRAKE = 6;','export const BRAKE = 3;',t=h)
m('ruch BRAKE 18',k,'export const BRAKE = 6;','export const BRAKE = 18;',t=h)
m('ruch STOP_GAP 0.6',k,'export const STOP_GAP = 1.2;','export const STOP_GAP = 0.6;',t=h)
m('ruch STOP_GAP 3.6',k,'export const STOP_GAP = 1.2;','export const STOP_GAP = 3.6;',t=h)
k='world/police-beside.ts'
h=['police-keep-line','police-corner','police-comes-on','police-stood','police-unit-golden']
m('TOUCH 0.07',k,'const TOUCH = 0.15;','const TOUCH = 0.07;',t=h)
m('TOUCH 0.45',k,'const TOUCH = 0.15;','const TOUCH = 0.45;',t=h)
k='world/police-block.ts'
h=['police-block-rules','police-block']
m('BLOCK_LEVEL 1.5',k,'BLOCK_LEVEL = 3;','BLOCK_LEVEL = 1.5;',t=h)
m('BLOCK_LEVEL 9',k,'BLOCK_LEVEL = 3;','BLOCK_LEVEL = 9;',t=h)
k='world/police-driver.ts'
h=['police-gap','police-stop-short']
m('BRAKE_LAG 0.2',k,'const BRAKE_LAG = 0.4;','const BRAKE_LAG = 0.2;',t=h)
m('BRAKE_LAG 1.2',k,'const BRAKE_LAG = 0.4;','const BRAKE_LAG = 1.2;',t=h)
m('MOVING 0.5',k,'const MOVING = 1;','const MOVING = 0.5;',t=h)
m('MOVING 3',k,'const MOVING = 1;','const MOVING = 3;',t=h)
json.dump(dict(opis='G-2150, G-2151, G-2007: radiowóz na wezwaniu widzi zaparkowane auta z kafli mapy i nie zwalnia przy rzędach obok pasa; ruch hamuje przed stojącym autem, w które wychyliłby się na ostrym zakręcie; radiowóz z martwą załogą nie liczy się do pościgu',testy=['packages/sim/test/police-parked-cars.test.ts','packages/sim/test/police-parked-street.test.ts','packages/sim/test/police-abandoned.test.ts','packages/sim/test/traffic-standing-swing.test.ts'],mutacje=M),open(W+'docs/mutacje/radiowoz-zaparkowane.json','w'),ensure_ascii=False,indent=2)
open(W+'docs/mutacje/radiowoz-zaparkowane.json','a').write('\n'); print(len(M))
