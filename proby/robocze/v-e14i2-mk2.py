import json
R="packages/engine/src/renderer/"
m=[("model do puli z pasami",R+"loadout.ts","    this.gear.takeOff(rig);\n    s.stowage.hang(1, null);","    s.stowage.hang(1, null);"),
("przemalowanie bez warstwy pasów",R+"garment-wear.ts","this.repaint(worn, tint, w.strapped);","this.repaint(worn, tint, false);"),
("reszta tkaniny bez warstwy przy zmianie stroju",R+"garment-wear.ts","this.assets.follow(worn, w.strapped);","this.assets.follow(worn, false);"),
("uzbrojenie nieodczytane ze stroju",R+"garment-wear.ts","w.strapped = kitOf(look) !== null;","w.strapped = false;"),
("zdjęcie nie wraca siatki",R+"carry-gear.ts","    draw(w.host, w.bare, w.drawn);\n",""),
("kurtka nierozpoznana",R+"carry-gear.ts","clothes.some((m) => isGarment(m))","false"),
("pas liczony bez osłon",R+"garment-dress.ts","return [...own, ...shells, ...this.wear.meshesOf(rig)];","return [...own, ...this.wear.meshesOf(rig)];"),
("pas bez ubrań doczytanych",R+"garment-dress.ts","return [...own, ...shells, ...this.wear.meshesOf(rig)];","return [...own, ...shells];")]
json.dump({"opis":"v-e14i2","testy":["packages/engine/test/"+t+".test.ts" for t in("carry-fit","carry-gear","carry-wiring","loadout")],"mutacje":[dict(nazwa=a,plik=b,tekst=c,zamiana=d,oczekiwanie="pada") for a,b,c,d in m]},open("/tmp/claude-0/s/999399459739/scratchpad/v-e14i2-mut.json","w"),ensure_ascii=False,indent=1)
