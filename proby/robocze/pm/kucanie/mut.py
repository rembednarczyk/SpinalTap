import json
C="packages/engine/src/renderer/clips/"
M=[]
def m(f,name,t,z,o="pada"): M.append(dict(nazwa=name,plik=C+f,tekst=t,zamiana=z,oczekiwanie=o))
def both(f,name,t,lo,hi):
    m(f,name+" w dół",t,lo); m(f,name+" w górę",t,hi)
cf="crouch-feet.ts"; ct="crouch-turn.ts"; cw="crouch-walk.ts"; lp="leg-pose.ts"; cb="cut-blow.ts"; ks="kneel-stop.ts"
both(cf,"DRAGS","const DRAGS = [0.6, 1.8] as const;","const DRAGS = [0.2, 0.6] as const;","const DRAGS = [1.8, 5.4] as const;")
both(cf,"REACHES","const REACHES = [0.93, 0.985] as const;","const REACHES = [0.8, 0.85] as const;","const REACHES = [0.999, 0.9999] as const;")
both(ct,"HOLD","const HOLD = (25 * Math.PI) / 180;","const HOLD = (15 * Math.PI) / 180;","const HOLD = (40 * Math.PI) / 180;")
both(ct,"LAG","const LAG = (72 * Math.PI) / 180;","const LAG = (36 * Math.PI) / 180;","const LAG = (120 * Math.PI) / 180;")
both(ct,"TO_COME","const TO_COME = (60 * Math.PI) / 180;","const TO_COME = (20 * Math.PI) / 180;","const TO_COME = (150 * Math.PI) / 180;")
both(ct,"AHEAD_MOST","const AHEAD_MOST = (20 * Math.PI) / 180;","const AHEAD_MOST = (4 * Math.PI) / 180;","const AHEAD_MOST = (60 * Math.PI) / 180;")
both(ct,"TAKES","const TAKES = [0.33, 0.18] as const;","const TAKES = [0.165, 0.09] as const;","const TAKES = [0.6, 0.36] as const;")
both(ct,"LIFT obrotu","const LIFT = [0.045, 0.065] as const;","const LIFT = [0.03, 0.04] as const;","const LIFT = [0.065, 0.09] as const;")
m(ct,"GOES: tylny but rusza od razu","const GOES = [[0, 1], [0.04, 0.86]] as const;","const GOES = [[0, 1], [0, 1]] as const;")
both(lp,"CROUCHED_RUN","const CROUCHED_RUN = [3, 3.5] as const;","const CROUCHED_RUN = [1, 1.5] as const;","const CROUCHED_RUN = [9, 10] as const;")
both(lp,"ANOTHER_WAY","const ANOTHER_WAY = 0.5;","const ANOTHER_WAY = 0.05;","const ANOTHER_WAY = 3.2;")
m(cw,"na boki kroki z klipu, bez zatrzymanej stopy","  planted(CROUCH_LEGS.crouchToRight),","  CROUCH_LEGS.crouchToRight,")
m(cw,"w lewo kroki z klipu, bez zatrzymanej stopy","  planted(CROUCH_LEGS.crouchToLeft),","  CROUCH_LEGS.crouchToLeft,")
both(cb,"KNEELS","const KNEELS = { slow: 0.3, within: 0.2, steady: 0.1 } as const;","const KNEELS = { slow: 0.01, within: 0.01, steady: 0.1 } as const;","const KNEELS = { slow: 0.3, within: 2, steady: 1 } as const;")
m("death-clips.ts","śmierć: noga dowolną stroną","  if (cut) cut.legs ??=","  if (cut && rig.dying < 0) cut.legs ??=")
m("body-pose.ts","obrót bez kroków","  stepRound(rig, dt, kneelShown(rig) * left);","  stepRound(rig, dt, 0);")
m("body-pose.ts","chód bez wysokości z klipu","  treadCrouched(rig, dt, goesOver(rig) ? 0 : low * (1 - kneelShown(rig)));","  treadCrouched(rig, dt, 0);")
m("body-pose.ts","stopy bez prędkości przy zatrzymaniu","  if (!stops) followFeet(rig, dt, low > 0 && speed > 0);","  if (!stops) followFeet(rig, dt, false);")
T=lambda *n:["packages/engine/test/"+x+".test.ts" for x in n]
def mt(f,name,t,z,tests,o="pada"): m(f,name,t,z,o); M[-1]["testy"]=tests
OLD=T("gait-changes","blow-changes","stagger-again","stop-cast","stop-steps","blow-cut")
for n,v,a,b in [("STANDS","0.9","0.45","2.7"),("STOP_FADE","0.3","0.15","0.9"),("SHORT_READY","0.95","0.475","2.85"),("WOUND","0.6","0.3","1.8"),("FALLS","6","3","18"),("OFF","1e-3","0.5e-3","3e-3")]:
    for z in (a,b): mt(cb,f"{n} {z}",f"const {n} = {v};",f"const {n} = {z};",OLD)
mt(cb,"JOINTS 12","const JOINTS = 13;","const JOINTS = 12;",OLD)
mt(cb,"ręce cięcia jak reszta","i < ARMS_FROM ? w : arms","true ? w : arms",OLD)
mt("body-pose.ts","klęk także z chodu na stojąco","kneelsNow(rig, speed, dt, c >= 0.5 && left","kneelsNow(rig, speed, dt, true && left",OLD)
E=lambda f,name,t,z,why: m(f,name+" ("+why+")",t,z,"przechodzi")
both_=[(ks,"IN_AIR","0.03","0.015","0.09","wybór stopy, która rusza pierwsza, gdy obie są prawie na ziemi; oba przebiegi są gładkie"),(ks,"SWINGS_BY","0.06","0.03","0.18","przebieg kolana inny o mniej niż 0,7 cm na klatkę"),(lp,"AHEAD","0.01","0.005","0.03","krok ilorazu różnicowego")]
for f,n,v,a,b,why in both_:
    for z in (a,b): E(f,f"{n} {z}",f"const {n} = {v};",f"const {n} = {z};",why)
E(ks,"ON_ITS_WAY 0.4","const ON_ITS_WAY = 0.8;","const ON_ITS_WAY = 0.4;","jak IN_AIR")
E(ct,"FOLLOWS 0.42","const FOLLOWS = 0.14;","const FOLLOWS = 0.42;","druga stopa i tak rusza po HOLD; 36 obrotów bez różnicy")
E(lp,"KNEES_AHEAD 0.075","const KNEES_AHEAD = 0.15;","const KNEES_AHEAD = 0.075;","połowa też trzyma kolano z przodu; ×3 pada")
E("crouch-clips.ts","klęk od razu bez klatki klipu","  if (f && now) s.w = standing;","  if (true && now) s.w = standing;","bez klatki następna linia i tak zeruje")
E(cb,"but przechylony zawsze","tipped: tipsOf(rig).w > 0 ?","tipped: true ?","płaski but daje tę samą wysokość")
E(cb,"dwa razy ten sam but","-Math.min(bootLow(rig, 0), bootLow(rig, 1))","-Math.min(bootLow(rig, 1), bootLow(rig, 1))","w kroku stoi zawsze choć jeden i różnica znika w przejściu")
E("ground.ts","pełne przechylenie też nad ziemią","  if (w >= 1) return to;","  if (true) return to;","stopa kroku jest już ustawiona na wysokość z klipu")
E("ground.ts","wysokość po przechyleniu bez przechylenia","foot.ankle + bootUnder(s, to), foot","foot.ankle + bootUnder(s, 0), foot","różnica 0,2 cm w 1 z 24 zatrzymań")
E(ks,"biodra bez wysokości","new Vector3(0, rig.legL.position.y, 0)","new Vector3(0, 0, 0)","odejmuje się z obu stron")
E(ks,"skala 1","scale: Math.abs(rig.root.scaling.y) || 1","scale: 1","wszystkie postacie gry mają skalę 1")
E(ks,"stopy poza chodem zostają","    walks.delete(rig);\n","","pierwsza klatka chodu i tak je nadpisuje")
m("../toes-up.ts","pusty wpis (jak brak wpisu)","  else if (w > 0) tips.set(rig, { tip, w });","  else if (true) tips.set(rig, { tip, w });","przechodzi")
M[-1]["plik"]="packages/engine/src/renderer/toes-up.ts"
mt("roll-at.ts","OVER_BY w dół","const OVER_BY = 0.45;","const OVER_BY = 0;",T("roll-landing"))
mt("body-pose.ts","przewrót z krokiem w kucki","goesOver(rig) ? 0 : low","false ? 0 : low",T("roll-landing"))
mt("leg-pose.ts","przewrót z nogami kroku","goesOver(rig) ? 0 : treads","false ? 0 : treads",T("roll-landing"))
E("roll-at.ts","OVER_BY 0.7","const OVER_BY = 0.45;","const OVER_BY = 0.7;","do tej chwili przewrót zakrywa nogi w całości")
A="tools/animations/src/clip-math.ts"
for n,t,z in [("kolano: początek sumy","sum + v * unit[i]!, 0);","sum + v * unit[i]!, 1);"),("kolano: bez długości","(Math.hypot(...out) || 1)","(false || 1)"),("równe tempo bez klatek","  const travel = [0, 2].map((a) => raw.hipsEnd[a]! - raw.hips[a]!);","  const travel = [0, 2].map(() => 0);")]:
    mt(ks,n,t,z,["tools/animations/test/turn-math.test.ts","tools/animations/test/clip-math.test.ts"]); M[-1]["plik"]=A
d=dict(opis="ADR-0145 etap 5a (G-2361): kucanie w ośmiu kierunkach, obrót w miejscu z krokami i zatrzymanie z chodu. Stałe w tablicach i podłączenia; resztę dokładają --auto-progi i --auto-linie.",
 testy=["packages/engine/test/"+t+".test.ts" for t in ["crouch-steps","crouch-turn","crouch-parts","crouch-moves","leg-clips","crouch-clips"]],mutacje=M)
for x in M:
    n=open(x["plik"]).read().count(x["tekst"])
    if n!=1: print("!!",n,x["nazwa"])
json.dump(d,open("docs/mutacje/adr0145-5a.json","w"),ensure_ascii=False,indent=2); open("docs/mutacje/adr0145-5a.json","a").write("\n")
print(len(M))
