import json
R="packages/engine/src/renderer/"
T="packages/engine/test/"
m=[
("dalekie drzewo zawsze gatunku 0",R+"mapcity/prop-models.ts","(m = farTree(species))","(m = farTree(0))"),
("pamięć jednego drzewa dla wszystkich gatunków",R+"mapcity/prop-models.ts","farTrees.get(species)","farTrees.get(0)"),
("wysokość modelu bez skali",R+"mapcity/prop-batch.ts","positions[o + 1] = p.y + mp[i + 1]! * k;","positions[o + 1] = p.y + mp[i + 1]!;"),
("modele kafla zgrubne przed pełnymi",R+"mapcity/detail-tiles.ts","this.placements.push(...group.full, ...group.coarse);","this.placements.push(...group.coarse, ...group.full);"),
("krok ręczny traci tempo",R+"renderer-loading.ts","    if (this.stepped) return \"whole\";\n",""),
("pliki nie zwalniają czekania",R+"renderer-loading.ts","    void props?.then(settled, settled);\n",""),
("kafel niezgrubny na Low",R+"mapcity/detail-tiles.ts","const q = coarse ? \"low\" : quality;","const q = quality;"),
("neony całe w trakcie startu",R+"mapcity/map-city.ts","this.pace === \"whole\", this.deps.now","this.pace !== \"play\", this.deps.now"),
]
json.dump({"opis":"weryfikator G-2132 r2","testy":[T+x for x in ["sliced-bake.test.ts","detail-tiles.test.ts","frame-slice.test.ts","street-props.test.ts","start-city.test.ts","start-pace-wiring.test.ts","stepped-detail.test.ts","neon-wiring.test.ts"]],"mutacje":[dict(nazwa=a,plik=b,tekst=c,zamiana=d) for a,b,c,d in m]},open("mut.json","w"),ensure_ascii=False,indent=1)
for a,b,c,d in m: assert open("po/"+b).read().count(c)==1,(a)
