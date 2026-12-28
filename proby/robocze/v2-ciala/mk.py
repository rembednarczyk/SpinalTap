import json,sys
S="/tmp/claude-0/s/999399459739/scratchpad"; W=S+"/v-ciala-wt/"
R="packages/engine/src/renderer/"
d=json.load(open(W+"docs/mutacje/ciala.json"))
T=d["testy"]+["packages/engine/test/death-legs-model.test.ts"]
M=[("dłonie i łokcie bez grubości w zasięgu",R+"clips/death-reach.ts","0.1, 0.1, 0.19, 0.19, NaN","0.1, 0.1, 0.0, 0.0, NaN"),
("wiele zwłok naraz po wczytaniu: tylko dwa szukają ścian",R+"character-deaths.ts","    this.fallTo(rig, false);\n    this.looks = 1;\n","    this.fallTo(rig, false);\n"),
("zabrana broń leży znowu",R+"body-views.ts",'if (was?.weapon === "taken") loose.node.dispose();\n  else dropped','if (loose) dropped'),
("reszta pozy stopy od razu",R+"clips/death-feet.ts","const w = left / of;","const w = 0;"),
("przesunięcie bierze ostatnie miejsce, nie najlepsze",R+"body-lay.ts","if (tight.room <= most) continue;",""),
("długość nogi klipu stała",R+"clips/death-clips.ts","(RIG_LEG * stand) / CLIP_STAND;","RIG_LEG + 0 * stand;"),
("broń po ukrytym ciele wisi w locie",R+"dropped-weapons.ts","    for (const w of this.left) {\n      if (!w.landed) this.fly(w, dt);","    for (const w of this.left) {"),
("łokieć wraca od razu",R+"arm-clear.ts","letBack(shown[side + 2]!, folded, dt)","folded")]
for n,f,a,b in M:
    c=open(W+f).read().count(a)
    if c!=1: print("ZLE",n,c)
json.dump({"opis":"weryfikacja ciał, druga kontrola","testy":T,"mutacje":[{"nazwa":n,"plik":f,"tekst":a,"zamiana":b,"oczekiwanie":"pada"} for n,f,a,b in M]},open(S+"/v2-ciala/mut.json","w"),ensure_ascii=False,indent=1)
