import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
D="packages/sim/src/world/police-driver.ts";P="packages/sim/src/systems/police-stages.ts";O="packages/sim/src/world/police-one-way.ts"
M=[("pościg liczy skręt jak na wezwaniu",P,"takenBeside(u.path, u.along, KEEPS_ON, near)), call);","takenBeside(u.path, u.along, KEEPS_ON, near)), true);"),
("skręt z fizyki tylko tam, gdzie trzyma linię",P,"takenBeside(u.path, u.along, KEEPS_ON, near)), call);","takenBeside(u.path, u.along, KEEPS_ON, near)));"),
("pościg czyta łuk pod autem",D,"let k = call ? 0 : 1;","let k = 0;"),
("miejsce obok bez patrzenia na budynki",O,"onRoad(p.x, p.z) && !inBuilding(p.x, p.z)","onRoad(p.x, p.z)"),
("skręt bez górnej granicy",D,"Math.min(1, Math.max(TURN.still, speed / TURN.fullAt))","Math.max(TURN.still, speed / TURN.fullAt)"),
("uślizg bez prędkości",D,"(speed * (curve ?? 0)) / TURN.slide","(4 * (curve ?? 0)) / TURN.slide"),
("objazd steruje jak na pasie",P,"takenBeside(u.path, u.along, KEEPS_ON, near)), call);","takenBeside(u.path, u.along, KEEPS_ON, near)), !hunt);"),
("krzywizna z 6 m zamiast 3",D,"[poseOn(path, along - BEND_STEP / 2), poseOn(path, along + BEND_STEP / 2)];\n  return Math.atan2(b.tx * a.tz - b.tz * a.tx, a.tx * b.tx + a.tz * b.tz) / BEND_STEP;","[poseOn(path, along - BEND_STEP), poseOn(path, along + BEND_STEP)];\n  return Math.atan2(b.tx * a.tz - b.tz * a.tx, a.tx * b.tx + a.tz * b.tz) / BEND_STEP / 2;")]
import glob,os
R=S+'v-rad6-head/'
for n,f,a,b in M: assert open(R+f).read().count(a)==1,n
T=sorted('packages/sim/test/'+os.path.basename(x) for x in glob.glob(R+'packages/sim/test/police*.test.ts'))
json.dump({"opis":"weryfikacja radiowoz4: czego autor nie objął","testy":T,"mutacje":[dict(nazwa=n,plik=f,tekst=a,zamiana=b,oczekiwanie="pada") for n,f,a,b in M]},open(S+'v-rad6-mut.json','w'),ensure_ascii=False,indent=1)
print(len(T))
