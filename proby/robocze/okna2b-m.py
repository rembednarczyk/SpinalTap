import json
f='docs/mutacje/okna-pad-klawiatura.json'
d=json.load(open(f)); m=d['mutacje']
src=lambda p:open(p).read()
U='packages/ui/src/menus/use-screen-nav.ts'
def by(n): return next(x for x in m if x['nazwa']==n)
x=by("G-2165: rzędy tylko, gdy stożek coś znalazł"); x['tekst']="const rows = own.length > 0 ? own : all;"; x['zamiana']="const rows = !pick ? [] : own.length > 0 ? own : all;"
x=by("G-2048: rzędy innej kolumny też zatrzymują"); x['nazwa']="G-2048: rzędy innej części okna też zatrzymują"; x['tekst']="boxed(others.filter((el) => !part || part.contains(el)))"
x=by("G-2048: dowolny dalszy rząd"); x['tekst']="rows.filter((b) => rows.every((a) => !ahead(a.box, b.box) || sideBySide(a.el, b.el)))"; x['zamiana']="[...rows]"
NAV=["packages/ui/test/pad-rows.test.tsx","packages/ui/test/pad-menu-nav.test.tsx"]
def add(n,p,a,b,t): m.append(dict(nazwa=n,plik=p,tekst=a,zamiana=b,testy=t,oczekiwanie="pada"))
add("G-2048: karta obok jest rzędem jak każdy (runda 1)",U,"!ahead(a.box, b.box) || sideBySide(a.el, b.el)","!ahead(a.box, b.box)",NAV)
add("G-2048: w górę i w dół też przez kartę obok",U,"const rows = own.length > 0 ? own : all;","const rows = all;",NAV)
add("G-2048: z końca kolumny nigdzie",U,"const rows = own.length > 0 ? own : all;","const rows = own;",NAV)
add("G-2048: leżące na wprost w części obok nie liczy się",U,"aside(from, box)[0] === 0 || !sideBySide(focused, el)","!sideBySide(focused, el)",NAV)
add("G-2048: obok siebie tylko same elementy, nie ich karty",U,"return box.width > 0 ? box : el!.getBoundingClientRect();","return el!.getBoundingClientRect();",NAV)
add("G-2048: część bez własnego miejsca",U,"return box.width > 0 ? box : el!.getBoundingClientRect();","return box;",NAV+["packages/ui/test/pad-settings.test.tsx"])
add("G-2048: remis bez środków",U,"return gapA - gapB || midA - midB;","return gapA - gapB;",NAV)
add("G-2048: w rzędzie nie najbliższy",U,".sort((a, b) => gap(a.box) - gap(b.box))[0]?.el;","[0]?.el;",NAV)
add("G-2048: bez zapasu ze stożka",U,"nextRow(focused, pick, others, dir))) ?? pick;","nextRow(focused, pick, others, dir)));",NAV)
E=["packages/sim/test/vehicle-exit-prompt.test.ts"]
add("G-2049: jazda do tyłu bez progu","packages/sim/src/world/vehicle/car-seat.ts","Math.abs(forwardSpeed(car.car)) >= EXIT_SPEED","forwardSpeed(car.car) >= EXIT_SPEED",E)
D="packages/sim/src/world/vehicle/door-approach.ts"; T="return Math.min(at(0), at(1), at((lo + hi) / 2)) === 0;"
add("G-2049: goesThrough bez końców drogi",D,T,"return false;",E)
for x in m:
    c=src(x['plik']).count(x['tekst'])
    if c!=1: print(c,x['nazwa'])
json.dump(d,open(f,'w'),ensure_ascii=False,indent=2); open(f,'a').write("\n")
new=[x for x in m if x['plik']in(U,D) or 'tyłu' in x['nazwa']]
json.dump(dict(opis="lokalnie",mutacje=new),open('/tmp/claude-0/s/999399459739/scratchpad/okna2b/mut-lok.json','w'),ensure_ascii=False)
print(len(m),len(new))
