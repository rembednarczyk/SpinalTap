import json
S="packages/sim/src/systems/police-stages.ts";T="packages/sim/src/world/police-turn.ts"
M=[("nowa droga: miejsce bez kierunku wozu",S,"progressOn(way, car.pos.x, car.pos.z, u.along, undefined, undefined, attitude(car.q).yaw)","progressOn(way, car.pos.x, car.pos.z, u.along)"),
("nowa droga: miejsce nie liczone od nowa",S,"[way, progressOn(way, car.pos.x, car.pos.z, u.along, undefined, undefined, attitude(car.q).yaw)]","[way, u.along]"),
("cofanie nie widzi zaparkowanych z tylu",S,"backUp(car, u.path, u.along, [...round, ...parked])","backUp(car, u.path, u.along, round)"),
("cofanie nie widzi ruchu z tylu",S,"backUp(car, u.path, u.along, [...round, ...parked])","backUp(car, u.path, u.along, parked)"),
("poscig nie hamuje przed zaparkowanym na drodze",S,"gapAhead(car, u.path, u.along, parked, aside, BRAKE_LAG)","gapAhead(car, u.path, u.along, call ? parked : [], aside, BRAKE_LAG)"),
("poscig nie odsuwa sie w pasie",S,"const over = overForParked(car, u.path, u.along, parked) ||","const over = (call ? overForParked(car, u.path, u.along, parked) : 0) ||"),
("poscig przy zaparkowanym bez trzymania linii",S,"call || beside < Infinity)","call)"),
("cofanie nie prostuje do linii",T,"const off = 2 *","const off = 0.1 *"),
("obrot liczony w zla strone",T,"side > 0 ? left : 2 * Math.PI - left","side < 0 ? left : 2 * Math.PI - left"),
("dotkniety juz nie zatrzymuje obrotu",T,"o, SWEEP.room) ? 0 : SWEEP.room","o, SWEEP.room) ? -1 : SWEEP.room")]
json.dump({"opis":"kontrola G-2225, G-2235","testy":["packages/sim/test/police-turn-by-her.test.ts","packages/sim/test/police-turn-short.test.ts","packages/sim/test/tessen-hunt-parked.test.ts","packages/sim/test/police-parked-cars.test.ts"],"mutacje":[{"nazwa":a,"plik":b,"tekst":c,"zamiana":d,"oczekiwanie":"pada"} for a,b,c,d in M]},open("v-poscig-mut.json","w"),ensure_ascii=False,indent=1)
for a,b,c,d in M: print(open("v-poscig-wt/"+b).read().count(c),a)
