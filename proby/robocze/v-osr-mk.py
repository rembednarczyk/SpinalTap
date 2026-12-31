import json
R="packages/engine/src/renderer/"
T=json.load(open("docs/mutacje/oslona-ruch.json"))["testy"]+["packages/engine/test/cover-boots.test.ts"]
m=[
("ręce omijane także z bronią w dłoni","arm-clear.ts","calmLeft(rig) * (1 - rig.drawn) *","calmLeft(rig) *"),
("ręce odsuwane też głową w dół","arm-clear.ts","Math.max(0, Math.min(1, 2 * Vector3.Up().applyRotationQuaternion(readTurn(rig.body, turn)).y))","1"),
("cios w trakcie przejścia czeka na spokojne przejście","clips/cut-blow.ts","begun || swung ? Infinity : Math.min(s.calm","false ? Infinity : Math.min(s.calm"),
("stopy w przejściu pod ziemią","clips/cut-blow.ts","rig.body.position.y += Math.max(0, footUnder(rig) - Math.max(0, under * (1 - w) + pose.under * w));","rig.body.position.y += 0;"),
("drugie cięcie w przejściu bez kości pełnego ruchu","clips/cut-blow.ts","s.full = calmLeft(rig) > 0 ? keepFull(rig) : null;","s.full = null;"),
("wyjście z osłony na stojącym szkielecie","clips/cover-clips.ts","return Math.max(0, crouch - rampOf(s) * s.led);","return 0;"),
("zawrót wstaje tak szybko, jak każe kucnięcie","clips/cover-clips.ts","Math.max(clamp01(crouch / s.led), s.left - dt / UP)","clamp01(crouch / s.led)"),
("zawrót liczy od kucnięcia po, nie przed","clips/cover-clips.ts","Math.max(s.crouch, crouch) : 0","crouch : 0"),
("przejście od pozy sprzed ziemi i ubrania","clips/cut-blow.ts","  keep(rig, s.nodes, s.last);\n  s.full = keepFull(rig);","  s.full = keepFull(rig);"),
("wysokość stóp z przerwanej pozy pominięta","clips/full-pose.ts","  for (const side of [0, 1] as const) s.low[side] += (kept.low[side] - s.low[side]) * w;\n",""),
]
out=[]
for n,p,a,b in m:
    s=open(R+p).read(); assert s.count(a)==1,(n,s.count(a))
    out.append(dict(nazwa=n,plik=R+p,tekst=a,zamiana=b,oczekiwanie="pada"))
json.dump(dict(opis="Kontrola oslona-ruch",testy=T,mutacje=out),open("docs/mutacje/v-osr.json","w"),ensure_ascii=False,indent=1)
