import json
L="packages/engine/src/renderer/clips/"
M=[("stan kroku nie zeruje się po zatrzymaniu","leg-pose.ts","    [s.shown, s.left] = [null, null];\n    return;","    return;"),
("rytm w kucki liczony starą długością nogi","leg-pose.ts","legOf(rig, low) * scale)","legOf(rig, 0) * scale)"),
("kostki równo z kucnięciem, biodra wolno na początku","crouch-tread.ts","between(from.ankles[side], walks, sinks(low))","between(from.ankles[side], walks, low)"),
("biodra bez udziału pochylenia","character-animation","rig.legL.position.y * (1 - Math.cos(lean)) - crouchDelta","-crouchDelta"),
("poza bez kucania nie staje na ziemi","crouch-tread.ts","  rig.body.position.y += Math.max(0, footUnder(rig)) * Math.min(1, 2 * rest);\n",""),
("strona kolana w kucki brana z pozy stojącej","leg-pose.ts","walk: of(legs) }","walk: of(rest.map((v) => v / (1 - low))) }"),
("but sprzed cięcia: łagodne przejście liczy starą miarą","cut-blow.ts","Math.max(0, under * (1 - w) + stood * w)","Math.max(0, under * (1 - w) + pose.tipped * w)"),
("but sprzed cięcia: cios z opadaniem liczy starą miarą","cut-blow.ts","Math.min(under, stood + FALLS * cut.t)","Math.min(under, pose.tipped + FALLS * cut.t)"),
("uniesione palce z obrotu zostają","body-pose.ts","  liftToes(rig, 0);\n",""),
("przesunięcie pętli liczone raz na zawsze przy pierwszym kroku","leg-pose.ts","if (s.low === 0) s.apart = apartAt(s.heading);","if (s.low === 0 && s.crouch > 0) s.apart = apartAt(s.heading);")]
out=[]
for n,p,a,b in M:
  f=("packages/engine/src/renderer/character-animation.ts" if p.startswith("char") else L+p)
  t=open(f).read(); assert t.count(a)==1,(n,t.count(a))
  out.append(dict(nazwa=n,plik=f,tekst=a,zamiana=b,oczekiwanie="pada"))
T=["crouch-into","crouch-start","crouch-steps","crouch-turn","crouch-parts","crouch-moves","crouch-clips","fists-stance","leg-clips","roll-landing","blow-changes","npc-blows"]
import os
T=[f"packages/engine/test/{t}.test.ts" for t in T]; [print("brak",t) for t in T if not os.path.exists(t)]
json.dump(dict(opis="kontrola 5a runda 4",testy=T,mutacje=out),open("/tmp/claude-0/s/999399459739/scratchpad/v5g/mut.json","w"),ensure_ascii=False,indent=1)
