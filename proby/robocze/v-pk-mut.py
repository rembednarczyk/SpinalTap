import json,sys
N="packages/engine/src/renderer/sheet-net.ts";L="packages/engine/src/renderer/sheet-legs.ts";K="packages/engine/src/renderer/sheet-skin.ts";C="packages/engine/src/renderer/sheet-chains.ts";O="packages/engine/src/npr/outline.ts";F="packages/engine/src/renderer/sheet-file.ts";X="packages/engine/src/renderer/sheet-crease.ts"
M=[("zagięcie bez udziału bliskości",C,"const folded = this.net.folded * smooth;","const folded = this.net.folded;"),
("tkanina pokazana bez długości nici",N,"      this.keepLength(shown);\n","      \n"),
("poła leży bez udziału",N,"p[i + k]! -= bones[up + k]! * over * much;","p[i + k]! -= bones[up + k]! * over;"),
("odsunięcie od pasa bez udziału",N,"(OUT[k]! / long) * off * much;","(OUT[k]! / long) * off;"),
("siedzisko niesie też punkty przy pasie",L,"      if (i % side < HELD * 3) continue;\n","      \n"),
("droga pod uda niepozioma",L,"seat[6 + k]! -= along * down[k]!;","seat[6 + k]! -= 0;"),
("wysokość siedziska bez liczby z pliku",L,"level + loose.seat + (1 - share) * RISES","level + (1 - share) * RISES"),
("uda puszczają tył od początku siadu",N,"legs.seated > 0.5;","legs.seated > 0.02;"),
("uda puszczają tył dopiero na końcu",N,"legs.seated > 0.5;","legs.seated > 0.98;"),
("prędkość od uda bez puszczenia",N,"PUSH[n]! * free * shares[k]! * pull * give;","PUSH[n]! * free * shares[k]! * pull;"),
("powietrze liczy z kroku, nie z czasu ostatniego",N,"* h) / this.took);\n      for (let k = 0; k < 3; k++) before","* h) / STEP);\n      for (let k = 0; k < 3; k++) before"),
("fałdy fartucha też zmieniają głębokość",K,"f[o + 11] = this.along ? ","f[o + 11] = true ? "),
("miejsca tkaniny w osiach pliku",K,"const [x, y, z] = this.along ? ","const [x, y, z] = !this.along ? "),
("osie stawu nieobrócone",K,"if (this.along) this.lean((c * this.rows + r) * 9);",""),
("nitki przez łańcuszek też przy pasie",N,"for (let r = HELD; r < this.rows; r++) thread(at(c, r), at(c + 2, r)","for (let r = 0; r < this.rows; r++) thread(at(c, r), at(c + 2, r)"),
("zakład z każdą wcześniejszą płachtą",C,"s.loose?.over && s.loose.over.sheet < n ?","s.loose?.over ?"),
("obrys mimo odmowy materiału",O,"enabled && data?.toonOutline !== false","enabled"),
("poślizg liczony bez czasu",N,"Math.sqrt(slips) / this.took / SLIPS","Math.sqrt(slips) / STEP / SLIPS"),
("wolna droga puszczenia odwrócona",N,"if (give === 0) continue;","if (give === 1) continue;")]
root=sys.argv[1]
for n,p,t,z in M:
    c=open(root+"/"+p).read().count(t)
    if c!=1: print("ILE",c,n)
T=["coat-flaps","coat-legs","coat-look","sheet-worn","sheet-chains"]
json.dump({"opis":"kontrola płaszcza próbnego: miejsca poza listą autora","testy":[f"packages/engine/test/{t}.test.ts" for t in T],"mutacje":[{"nazwa":n,"plik":p,"tekst":t,"zamiana":z,"oczekiwanie":"pada"} for n,p,t,z in M]},open(sys.argv[2],"w"),ensure_ascii=False,indent=1)
print(len(M))
