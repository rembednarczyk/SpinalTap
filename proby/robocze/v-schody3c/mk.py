import json
T=["packages/sim/test/lamp-hosts-ends.test.ts","packages/sim/test/barriers-by-steps.test.ts","packages/sim/test/flight-bends-walk.test.ts","packages/sim/test/step-landings.test.ts","packages/sim/test/step-bands.test.ts","packages/sim/test/castle-stairs.test.ts","packages/engine/test/steps-run.test.ts","packages/engine/test/steps-norm.test.ts","packages/engine/test/terrain-fine.test.ts","tools/osm-import/test/props-steps.test.ts","tools/osm-import/test/labels.test.ts","packages/engine/test/map-reach-readers.test.ts","tools/glitch-scan/test/steps-ground.test.ts"]
E="packages/engine/src/renderer/mapcity/"; L="packages/sim/src/content/lublin/"
M=[("ścianka końca bez składowej z",E+"steps-plan.ts","const out = { x: off * box.ux, y: 0, z: off * box.uz };","const out = { x: off * box.ux, y: 0, z: 0 };"),
("pas za murem też z osi biegu",E+"steps-plan.ts","groundAt(u, buried ? 0 : box.v)","groundAt(u, box.v)"),
("ścianka końca i pod mostem",E+"steps-plan.ts","d > CHEEK_SINK && d < KERB_FALL","d > CHEEK_SINK"),
("ścianka na styku pasów bez podłączenia",E+"cell-ground.ts","stepRunOf(g.ring), stepsBeside(entries, g))","stepRunOf(g.ring))"),
("część kafla poza drobną siatką bez kwadratów",E+"terrain-fine.ts","if (covered < cell * cell - 1e-6)","if (false && covered < cell * cell - 1e-6)"),
("drobne komórki i na linii załamania muru",L+"step-bands.ts","broken?.has(key) ? []","false ? []"),
("dwa biegi obok: wygrywa ostatni, nie niższy",L+"step-bands.ts","under = Math.min(under, y + FALL * Math.max(0, d - FLAT))","under = y + FALL * Math.max(0, d - FLAT)"),
("teren rysowany do 3 cm od gruntu",E+"terrain-fine.ts","TERRAIN_WITHIN = 0.005","TERRAIN_WITHIN = 0.03"),
("krótki odcinek między zakrętami na bardziej stromym końcu",L+"step-landings.ts","steep(to) < steep(from) ? to : from","steep(to) < steep(from) ? from : to"),
("bieg bez step_count z liczbą 0","tools/osm-import/src/labels.ts","...(shares[i]! > 0 ? { steps: shares[i]! } : {})","steps: shares[i]!")]
for n,p,t,z in M: assert open(p).read().count(t)==1,(n,open(p).read().count(t))
json.dump({"opis":"kontrola schody3 runda 2","testy":T,"mutacje":[{"nazwa":n,"plik":p,"tekst":t,"zamiana":z,"oczekiwanie":"pada"} for n,p,t,z in M]},open("/tmp/claude-0/s/999399459739/scratchpad/v-schody3c/v-mut.json","w"),ensure_ascii=False,indent=1)
