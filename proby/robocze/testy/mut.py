import json,glob,subprocess
SM='packages/sim/src/'; EN='packages/engine/src/renderer/'
T=lambda n:f'packages/sim/test/{n}.test.ts'; A=lambda n:f'packages/app/test/{n}.test.ts'; E=lambda n:f'packages/engine/test/{n}.test.ts'
G='tools/glitch-scan/test/glitch-scan.test.ts'
own=[
(T('traffic-bodies-beside'),'oba auta mają pierwszeństwo',SM+'systems/traffic-bodies.ts','export const goesFirst = (a: Vehicle, atA: number, b: Vehicle, atB: number): boolean => {','export const goesFirst = (a: Vehicle, atA: number, b: Vehicle, atB: number): boolean => {\n  if (atA < 1e9) return true;'),
(T('traffic-bodies-shifted'),'brak czytania brył: BODY_GAP -3',SM+'systems/traffic-bodies.ts','const BODY_GAP = 0.1;','const BODY_GAP = -3;'),
(T('traffic-bodies-shifted'),'oba auta mają pierwszeństwo',SM+'systems/traffic-bodies.ts','export const goesFirst = (a: Vehicle, atA: number, b: Vehicle, atB: number): boolean => {','export const goesFirst = (a: Vehicle, atA: number, b: Vehicle, atB: number): boolean => {\n  if (atA < 1e9) return true;'),
(T('traffic-player-car'),'odstęp liczony 12 m za daleko',SM+'systems/traffic-headway.ts','export const safeSpeed = (gap: number, lead: number, s0: number, brake: number, reaction: number = CIVIL_REACTION): number => {','export const safeSpeed = (gap0: number, lead: number, s0: number, brake: number, reaction: number = CIVIL_REACTION): number => {\n  const gap = gap0 + 12;'),
(T('traffic-player-car'),'odstęp liczony 40 m za blisko',SM+'systems/traffic-headway.ts','export const safeSpeed = (gap: number, lead: number, s0: number, brake: number, reaction: number = CIVIL_REACTION): number => {','export const safeSpeed = (gap0: number, lead: number, s0: number, brake: number, reaction: number = CIVIL_REACTION): number => {\n  const gap = gap0 - 40;'),
(A('alchemia-market'),'Sachiko sięga na pół metra',SM+'content/alchemia/market.ts','prompt: "prompt.shop.sachiko", radius: 3','prompt: "prompt.shop.sachiko", radius: 0.5'),
(T('w5-street-life'),'Hideo wprost z Bramowej na przystanek',SM+'content/schedules.ts','path: [bramowa, ...GRODZKA_WALK, HIDEO_BUS_STOP]','path: [bramowa, HIDEO_BUS_STOP]'),
(T('contract-variation'),'do baru osiem razy wolniej',SM+'content/contract-plans.ts','  return {\n    speed: 1.6,\n    stops: [\n      { label: "posterunek"','  return {\n    speed: 0.2,\n    stops: [\n      { label: "posterunek"'),
(A('alchemia-p2'),'schody do P-2 kończą się metr nad podłogą',SM+'content/alchemia/p2.ts','Math.min(s.risers - 1,','Math.min(s.risers - 7,'),
(A('alchemia-p2'),'schody do P-2 trzy razy bardziej strome',SM+'content/alchemia/p2.ts','Math.floor((x - s.minX) / s.going) + 1)','Math.floor((x - s.minX) / s.going) * 3 + 3)'),
(T('scene-models-parts'),'grunt 20 cm niżej na północy',SM+'content/lublin/terrain.ts','return deckGroundAt(x, z, terrainHeightAt(g, x, z));\n  }\n  return 0;\n};','return deckGroundAt(x, z, terrainHeightAt(g, x, z)) - (z > 1 ? 0.2 : 0);\n  }\n  return 0;\n};'),
(G,'kabel metr nad jezdnią',EN+'mapcity/canyon-plan.ts','const CABLE_CLEARANCE = 3.5;','const CABLE_CLEARANCE = 1;'),
(G,'inne światła Tessena niż na skórkach',EN+'faction-colors.ts','["#ff3030", "#45e8ff"]','["#000001", "#000002"]'),
(T('traffic-bodies-beside'),'brak czytania brył z boku: BODY_GAP -3',SM+'systems/traffic-bodies.ts','const BODY_GAP = 0.1;','const BODY_GAP = -3;'),
(T('bank-between'),'skarpa bez zasięgu z góry',SM+'systems/ai/straight-walk.ts','if (!gentle && ground.steepAt(x, z, reach)) return true;','if (!gentle && ground.steepAt(x, z, Infinity)) return true;'),
(T('bank-between'),'dwa razy rzadsze próbki',SM+'systems/ai/straight-walk.ts','const n = Math.ceil(len / NAV_CELL);\n  // The heights','const n = Math.ceil(len / (2 * NAV_CELL));\n  // The heights'),
(T('bank-between'),'schody bez progu',SM+'systems/ai/straight-walk.ts','if (h - last > STEP_HEIGHT && ground.onFlight(x, z)) return true;','if (h - last > 9 && ground.onFlight(x, z)) return true;'),
(T('flight-ramps'),'rampa schodów z rozbiegiem 8 m',SM+'content/lublin/shape.ts','ya: yFoot + rise, yb: yFoot + rise, width, blend });','ya: yFoot + rise, yb: yFoot + rise, width, blend: blend + 8 });'),
(T('flight-ramps'),'podest schodów 6 komórek dalej',SM+'content/lublin/shape.ts','/ d) * FLIGHT_CELL, z:','/ d) * FLIGHT_CELL * 6, z:'),
(T('street-content-tiles'),'pasy przy krawężniku szukane 4 m obok',SM+'content/crowd-kerb-parks.ts','onKerbParkAmong(x, z, stripsAt(x, z));','onKerbParkAmong(x, z, stripsAt(x + 4, z));'),
(T('street-content-tiles'),'drogi szukane 8 m obok',SM+'content/kept-ways.ts','keptWaysAt(x, z));','keptWaysAt(x + 8, z));'),
(T('bridge-edges-ai'),'pościg nie widzi stromizny',SM+'systems/ai/straight-walk.ts','if (!gentle && ground.steepAt(x, z, reach)) return true;','if (!gentle && ground.steepAt(x, z, reach)) continue;'),
(T('bridge-edges-ai'),'co krok wprost, bez drogi po siatce',SM+'systems/ai/straight-walk.ts','export const bankBetween = (ground: GroundField, a: Vec3, b: Vec3, reach: number): boolean => {','export const bankBetween = (ground: GroundField, a: Vec3, b: Vec3, reach: number): boolean => {\n  if (reach !== 1e9) return false;'),
(T('player-car-p1-ramp'),'rampa P-1 płaska',SM+'content/alchemia/parking.ts','return p1RampY(z);\n  return x','return F;\n  return x'),
(T('player-car-p1-ramp'),'podłoga P-1 metr niżej',SM+'content/alchemia/parking.ts','z <= P1.maxZ ? F : null;','z <= P1.maxZ ? F - 1 : null;'),
(T('vehicle-carjack'),'obrażenia bez prędkości',SM+'world/vehicle/strike-risk.ts','0.15 + 0.6 * p;','0.15 + 0 * p;'),
(T('vehicle-carjack'),'uderzenie bez sprawcy',SM+'world/vehicle/strike.ts','b.lastHitBy = by;','b.lastHitBy = undefined;'),
(T('crowd'),'strach nie mija',SM+'systems/ai/civilian-ai-system.ts','mind.timer -= dt;\n  if (mind.timer > 0) return;','mind.timer -= dt / 4;\n  if (mind.timer > 0) return;'),
(T('crowd'),'uspokojenie na opak',SM+'systems/ai/civilian-ai-system.ts','mind.state === "cowering" ? "fleeing" : "calm";\n  mind.state','mind.state === "cowering" ? "fleeing" : "alarmed";\n  mind.state'),
(A('alchemia-market'),'Goro z podpisem Sachiko',SM+'content/alchemia/market.ts','prompt: "prompt.shop.goro"','prompt: "prompt.shop.sachiko"'),
(A('vehicle-look-session'),'zabrane auto w innym kolorze',SM+'world/vehicle/car-boarding.ts','const addCar = (ctx: SimContext, model: VehicleModel, tint: number, at: Vec3, yaw: number, body?: CarState): Car => {','const addCar = (ctx: SimContext, model: VehicleModel, tint0: number, at: Vec3, yaw: number, body?: CarState): Car => {\n  const tint = tint0 + 1;'),
(A('vehicle-look-session'),'zabrane auto to sedan',SM+'world/vehicle/car-boarding.ts','const view = v.view!.kind === "vehicle" ? v.view! :','const view = v.view!.kind !== "vehicle" ? (v.view as never) :'),
(T('baked-terrain'),'bariera dwa razy grubsza',SM+'content/world-barriers.ts','const half = BARRIER_THICKNESS[b.kind] / 2;\n  const stepEdge','const half = BARRIER_THICKNESS[b.kind];\n  const stepEdge'),
(T('baked-terrain'),'gra nie czyta tabeli cięć',SM+'content/world-barriers.ts','const cuts = BARRIER_CUTS[chunk]?.[index];','const cuts = undefined as readonly number[] | undefined;\n  if (index < 0) return [chunk === "", BARRIER_CUTS === undefined];'),
(T('places-ghosts'),'pasy tłumu liczone przy wczytaniu',SM+'content/crowd.ts','export const CROWD_LANES: readonly CrowdLane[] = lazyArray(crowdLanes);','export const CROWD_LANES: readonly CrowdLane[] = [...crowdLanes()];'),
(T('places-ghosts'),'bryły tłumu liczone przy wczytaniu',SM+'content/crowd.ts','export const CROWD_BLOCKS: readonly Block[] = lazyArray(() => solidBlocks([...DISTRICT_M0_PROPS, ...KANAL_PROPS]).concat(METRO_FOOTPRINTS));','export const CROWD_BLOCKS: readonly Block[] = [...solidBlocks([...DISTRICT_M0_PROPS, ...KANAL_PROPS]).concat(METRO_FOOTPRINTS)];'),
(T('w3-sabotage'),'patrol 5 s za planem',SM+'systems/ai/ganger-ai-system.ts','routePose(self.ai.route, ctx.tick * ctx.dt)','routePose(self.ai.route, ctx.tick * ctx.dt - 5)'),
(T('w3-sabotage'),'patrol stoi na pierwszym punkcie',SM+'systems/ai/ganger-ai-system.ts','routePose(self.ai.route, ctx.tick * ctx.dt)','routePose(self.ai.route, 0)'),
(E('model-kurosawa'),'Kurosawa z pliku Kaito',EN+'model-cast.ts','manifest.cast?.[choice.cast]','manifest.cast?.[choice.cast === "kurosawa" ? "kaito" : choice.cast]'),
(E('model-kurosawa'),'każda postać użycza stroju',EN+'model-cast.ts','.filter((spec) => spec?.lends === true)','.filter((spec) => spec !== undefined)'),
(E('map-city'),'siatka gruntu 1 m',EN+'mapcity/ground-plan.ts','export const DRAPE_GRID = 2.5;','export const DRAPE_GRID = 1;'),
(E('map-city'),'bez szczegółu bliskich komórek',EN+'mapcity/map-city.ts','return this.grid.lodAt(x, z);','return this.grid.lodAt(x, z) && "far";'),
(T('w5-street-life'),'plan dnia o połowę wolniej',SM+'systems/ai/civilian-ai-system.ts','const CIVILIAN_SCHEDULE_SPEED = 1.6;','const CIVILIAN_SCHEDULE_SPEED = 0.8;'),
(T('m4-contracts'),'zapis nie wraca losowości',SM+'simulation.ts','sim.rng.setState(snapshot.rngState);','sim.rng.setState(snapshot.rngState + 1);'),
(T('m4-contracts'),'Oyaji z dziesięć razy większym zdrowiem w zapisie',SM+'content/alchemia/market.ts','radius: 3 }, OYAJI_MAX_HP),','radius: 3 }, OYAJI_MAX_HP * 100),'),
(T('scene-models-parts'),'grunt 20 cm niżej',SM+'content/lublin/terrain.ts','return deckGroundAt(x, z, terrainHeightAt(g, x, z));\n  }\n  return 0;\n};','return deckGroundAt(x, z, terrainHeightAt(g, x, z)) - (x > 1 ? 0.2 : 0);\n  }\n  return 0;\n};'),
(T('contract-variation'),'do baru o połowę wolniej',SM+'content/contract-plans.ts','  return {\n    speed: 1.6,\n    stops: [\n      { label: "posterunek"','  return {\n    speed: 0.8,\n    stops: [\n      { label: "posterunek"'),
(A('alchemia-p2'),'schody do P-2 płaskie',SM+'content/alchemia/p2.ts','  if (x >= s.maxX) return F;\n  return P1.floor -','  if (x >= s.maxX) return P1.floor;\n  return P1.floor - 0 *'),
(G,'gzyms metr niżej',EN+'mapcity/facade-frame.ts','{ out: 0.42, bottom: f.eave - 0.3, top: f.eave }','{ out: 0.42, bottom: f.eave - 1.6, top: f.eave }'),
(G,'gzyms dwa razy szerszy',EN+'mapcity/facade-frame.ts','{ out: 0.42, bottom: f.eave - 0.3, top: f.eave }','{ out: 0.9, bottom: f.eave - 0.3, top: f.eave }'),
(G,'nawierzchnie układane z innej siatki',EN+'mapcity/ground-plan.ts','return (cutAt(h, p.x, p.z) ? surface(p.x, p.z) : drapeY(corners(surface), p.x, p.z)) + lift;','return (cutAt(h, p.x, p.z) ? surface(p.x, p.z) : drapeY(corners(surface), p.x, p.z)) + lift * 1.2;'),
]
mine=set(subprocess.run('git diff --name-only 0b477c921 HEAD -- "*.test.ts"',shell=True,capture_output=True,text=True).stdout.split())
M=[];bad=[]
def ok(p,t): return open(p).read().count(t)==1
for o in own:
  t,n,p,a,b=o[:5]
  if not ok(p,a): bad.append((n,open(p).read().count(a)));continue
  d={"nazwa":n+' ['+t.split('/')[-1][:-8]+']',"plik":p,"tekst":a,"zamiana":b,"testy":[t]}
  if len(o)>5: d["oczekiwanie"]=o[5]
  M.append(d)
print('zle',bad)
O=[]
for f in sorted(glob.glob('docs/mutacje/*.json')):
  if 'szybsze' in f: continue
  d=json.load(open(f))
  for m in d['mutacje']:
    t=[x for x in (m.get('testy') or d.get('testy') or []) if x in mine]
    if t and ok(m['plik'],m['tekst']):
      e={k:m[k] for k in ('plik','tekst','zamiana','oczekiwanie') if k in m}; e['nazwa']=f.split('/')[-1][:-5]+': '+m['nazwa']; e['testy']=t; e['_n']=len(m.get('testy') or d.get('testy')); O.append(e)
S='/tmp/claude-0/s/999399459739/scratchpad/testy/'
json.dump({"opis":"G-1981, G-2053, G-2118: testy podzielone na krótsze przypadki nadal padają na tych samych zmianach kodu, co przed podziałem","mutacje":M},open('docs/mutacje/szybsze-testy.json','w'),ensure_ascii=False,indent=1)
for e in O: e.pop('_n')
json.dump({"opis":"istniejące mutacje dla skróconych testów, każda tylko z nimi","mutacje":O},open(S+'istniejace.json','w'),ensure_ascii=False,indent=1)
print(len(M),len(O))
