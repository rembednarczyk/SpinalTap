import json
P='packages/sim/src/'; T='packages/sim/test/'
def m(n,f,a,b,t):
    s=open('/home/user/SpinalTap/.claude/worktrees/testy/'+P+f).read(); assert s.count(a)==1,(n,s.count(a))
    return {"nazwa":n,"plik":P+f,"tekst":a,"zamiana":b,"testy":[T+t+'.test.ts']}
L=[
m('v1 wypiek czyta wlasna tabele [baked-terrain]','content/world-barriers.ts','  const blocked = blockedOf(b);\n','  for (const c of MAP_CHUNKS) {\n    const at = (c.barriers ?? []).indexOf(b);\n    if (at >= 0 && BARRIER_CUTS[c.id]?.[at]) return [...BARRIER_CUTS[c.id]![at]!];\n  }\n  const blocked = blockedOf(b);\n','baked-terrain'),
m('v2 przesuniecie drog tylko od pierwszego parkingu [street-content-tiles]','content/traffic-parking.ts','KERB_PARKS_LISTED.near(box, REACH).map(kerbRingOf)','KERB_PARKS_LISTED.near(box, REACH).slice(0, 1).map(kerbRingOf)','street-content-tiles'),
m('v3 spychanie z pasa z komorki 2 m obok [street-content-tiles]','content/crowd-kerb-parks.ts','const s = stripsAt(x, z).find((t) => t.place > last','const s = stripsAt(x + 2, z).find((t) => t.place > last','street-content-tiles'),
m('v4 chod o 4% za wolny, odstaje z czasem [crowd]','systems/ai/crowd-walk.ts','const max = w.speed * HURRY;','const max = w.speed * (HURRY > 0 ? 0.96 : 1);','crowd'),
m('v5 stan modulu przecieka miedzy grami [determinism-cars]','simulation.ts','    this.tickCount += 1;\n','    this.tickCount += 1;\n    const leak = globalThis as { vLeak?: number };\n    leak.vLeak = (leak.vLeak ?? 0) + 1;\n    if (leak.vLeak === 1800) for (const e of this.world.with("car")) (e.car.vel as { x: number }).x += 0.05;\n','determinism-cars'),
m('v6 ruch nie widzi auta gracza [traffic-player-car]','systems/traffic-player-cars.ts','    if (fwd <= 0 || fwd > reach + 6) continue;\n    const { ext, side }','    if (fwd !== Infinity || fwd > reach + 6) continue;\n    const { ext, side }','traffic-player-car'),
m('v7 wczytana gra 1 s do przodu [w3-sabotage]','simulation.ts','sim.tickCount = snapshot.tick;','sim.tickCount = snapshot.tick + 60;','w3-sabotage'),
m('v8 paranoik rozglada sie co 6 s [contract-variation]','world/contract-plan.ts','const PARANOID_WATCH_PERIOD = 3;','const PARANOID_WATCH_PERIOD = 6;','contract-variation'),
]
json.dump({"opis":"Weryfikacja szybszych testow","mutacje":L},open('/tmp/claude-0/s/999399459739/scratchpad/v-testy/mut.json','w'),ensure_ascii=False,indent=1)
