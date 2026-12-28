import json
nav="packages/ui/src/menus/use-screen-nav.ts"; ft="packages/ui/src/menus/focus-trap.tsx"
tn=["packages/ui/test/pad-rows.test.tsx","packages/ui/test/pad-menu-nav.test.tsx"]
M=[("c1 obok siebie bez drugiego kierunku",nav,"return !under(p, q) && !under(q, p);","return !under(p, q);",tn),
("c2 obok siebie bez pierwszego kierunku",nav,"return !under(p, q) && !under(q, p);","return !under(q, p);",tn),
("c3 wlasna kolumna tylko na wprost",nav,"aside(from, box)[0] === 0 || !sideBySide(focused, el)","aside(from, box)[0] === 0",tn),
("c4 w bok takze rzad nizej",nav,"> -TOUCHING && !under(from, box) && !under(box, from)","> -TOUCHING && !under(box, from)",tn),
("c5 w bok takze rzad wyzej",nav,"> -TOUCHING && !under(from, box) && !under(box, from)","> -TOUCHING && !under(from, box)",tn),
("c6 oddaje odlaczonemu",ft," || !opener.isConnected) return false;",") return false;",["packages/ui/test/focus-trap.test.tsx","packages/ui/test/pad-menu-nav.test.tsx","packages/ui/test/sheet-focus.test.tsx"]),
("c7 szukanie w zla strone","packages/sim/src/world/vehicle/door-approach.ts","    if (g1 < g2) hi = m2;","    if (g1 > g2) hi = m2;",["packages/sim/test/vehicle-exit-prompt.test.ts"]),
("c8 podpowiedz w trakcie wsiadania","packages/sim/src/world/vehicle/car-seat.ts","  if (ctx.session.carAct) return null;\n","",["packages/sim/test/vehicle-exit-prompt.test.ts","packages/sim/test/vehicle-carjack.test.ts","packages/sim/test/car-boarding-limits.test.ts"])]
json.dump({"opis":"weryfikator okna2 runda 2","mutacje":[dict(nazwa=a,plik=b,tekst=c,zamiana=d,testy=e,oczekiwanie="pada") for a,b,c,d,e in M]},open("mut.json","w"),ensure_ascii=False,indent=1)
