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
m("body-pose.ts","chód bez wysokości z klipu","  treadCrouched(rig, dt, low * (1 - kneelShown(rig)));","  treadCrouched(rig, dt, 0);")
m("body-pose.ts","stopy bez prędkości przy zatrzymaniu","  if (!stops) followFeet(rig, dt, low > 0 && speed > 0);","  if (!stops) followFeet(rig, dt, false);")
d=dict(opis="ADR-0145 etap 5a (G-2361): kucanie w ośmiu kierunkach, obrót w miejscu z krokami i zatrzymanie z chodu. Stałe w tablicach i podłączenia; resztę dokładają --auto-progi i --auto-linie.",
 testy=["packages/engine/test/"+t+".test.ts" for t in ["crouch-steps","crouch-turn","crouch-moves","leg-clips","crouch-clips"]],mutacje=M)
for x in M:
    n=open(x["plik"]).read().count(x["tekst"])
    if n!=1: print("!!",n,x["nazwa"])
json.dump(d,open("docs/mutacje/adr0145-5a.json","w"),ensure_ascii=False,indent=2); open("docs/mutacje/adr0145-5a.json","a").write("\n")
print(len(M))
