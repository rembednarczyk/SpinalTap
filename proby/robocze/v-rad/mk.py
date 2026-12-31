import json
W='/tmp/claude-0/s/999399459739/scratchpad/v-rad-po/'
P='packages/sim/src/world/'
m=[("klucz pamięci bez room",P+"police-solids.ts","const key = `${s} ${over.toFixed(2)} ${room}`;","const key = `${s} ${over.toFixed(2)}`;"),
("odczyt od pół metra dalej",P+"police-solids.ts","let s = Math.floor(along * 2) / 2;","let s = Math.floor(along * 2) / 2 + 0.5;"),
("druga strona także z boku",P+"police-round.ts","if (aside === 0 && Math.abs(far) <= MAX_ASIDE","if (Math.abs(far) <= MAX_ASIDE"),
("WIDE do środka",P+"police-round.ts","aside + Math.sign(aside) * WIDE)","aside - Math.sign(aside) * WIDE)"),
("goBy mapa z TOUCH zawsze",P+"police-beside.ts","overIsClear(path, along, to, o, Math.min(beside, TOUCH))","overIsClear(path, along, to, o)"),
("drivenOver krócej o połowę",P+"police-beside.ts","drivenOver(near, (to + z) / PASS_SPEED)","drivenOver(near, (to + z) / PASS_SPEED / 2)"),
("drivenOver bez długości",P+"police-beside.ts","l: o.l + (Math.hypot(o.vx, o.vz) * time) / 2","l: o.l"),
("cofanie: mapa bez zapasu",P+"police-turn.ts","!clear(tail.x, tail.z, half.x + SWING_CLEAR)","!clear(tail.x, tail.z, half.x)"),
("łuk powrotu ze znoszeniem",P+"police-driver.ts","Math.sin(steerAt(car, to).alpha)","Math.sin(alpha)")]
for n,f,a,b in m: assert open(W+f).read().count(a)==1,(n,open(W+f).read().count(a))
T='packages/sim/test/police-'
json.dump({"opis":"kontrola radiowóz","testy":[T+x+'.test.ts' for x in "corner keep-line map-on-call round-map solids turn-by-her wait-by parked-cars turn-back".split()],"mutacje":[{"nazwa":n,"plik":f,"tekst":a,"zamiana":b,"oczekiwanie":"pada"} for n,f,a,b in m]},open('mut.json','w'),ensure_ascii=False,indent=1)
