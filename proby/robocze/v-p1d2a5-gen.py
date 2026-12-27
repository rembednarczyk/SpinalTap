import json
E='packages/engine/src/'
T=['neon-field','neon-look','neon-wiring','neon-sources']
P=T+['dusk-look','dusk-pixel','wall-paint','paint-pass','wall-marks','city-look-wiring']
M=[
('kolejność światła i cienia pędzla','npr/toon-shader.ts','${NEON_MAIN_GLSL}${WALL_SHADE_GLSL}','${WALL_SHADE_GLSL}${NEON_MAIN_GLSL}',P),
('jasność tynku po farbie ściany','npr/toon-shader.ts','${NEON_PAINT_GLSL.after}${WALL_COAT_GLSL}','${WALL_COAT_GLSL}${NEON_PAINT_GLSL.after}',P),
('zabytek bez warunku DUSK','npr/neon-look.ts','#ifdef DUSK\n    // A monument stands','#ifdef NEON\n    // A monument stands',P),
('dzielnica komórki zawsze domyślna','renderer/mapcity/cell-builder.ts','neonOf(district)','neonOf(null)',T),
('dzielnica z rogu z zamiast x','renderer/mapcity/cell-builder.ts','districtAt((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2)','districtAt((b.minZ + b.maxZ) / 2, (b.minX + b.maxX) / 2)',T),
('komórka oddaje światła przed ostatnimi szyldami','renderer/mapcity/cell-builder.ts',"    planNeonEdges(signs, cell.bounds);\n    // And the masts' obstruction lights (Plac Katedralny's tower, 24.11).\n    planBeacons(signs, cell.bounds);\n    this.giveNeon(cell, signs);","    this.giveNeon(cell, signs);\n    planNeonEdges(signs, cell.bounds);\n    planBeacons(signs, cell.bounds);",T),
('opaska w pikselu bez odległości','npr/neon-look.ts','neonStucco(vUV, vUV2, n, dist), known','neonStucco(vUV, vUV2, n, 0.0), known',T),
('zabytek z koloru domu','npr/neon-look.ts','neonMonument(color, wall), kept','neonMonument(color, house), kept',T),
('zabytek dopiero ze światłem siatki','npr/neon-look.ts','neonMonument(color, wall), kept)','neonMonument(color, wall), kept * known)',T),
('kolor domu dopiero ze światłem siatki','npr/neon-look.ts','dist), known, neonNight);','dist), known, known);',T),
('szyld gry bez swojego miejsca','renderer/prop-views.ts','propSources(view, prop.light, at)','propSources(view, prop.light, { x: at.x - 5, z: at.z })',T),
('dom odświeża tylko swój róg','npr/toon-neon.ts','this.field?.touch(b.minX, b.minZ, b.maxX, b.maxZ)','this.field?.touch(b.minX, b.minZ, b.minX, b.minZ)',T),
('jeden dawca w bloku','npr/neon-field.ts','for (const { list } of this.given.get(blockKey(i, k))?.values() ?? [])','for (const { list } of [...(this.given.get(blockKey(i, k))?.values() ?? [])].slice(0, 1))',T),
('ściana w szarym świetle','npr/neon-look.ts','vec3(1.0)), l, known);','vec3(1.0)), vec4(l.a), known);',T),
('dom przy szyldzie w szarym świetle','npr/neon-look.ts','neonHouse(wall, neonHue, l,','neonHouse(wall, neonHue, vec4(l.a),',T),
('pręt na kawałki co metr','renderer/mapcity/neon-sources.ts','round ? y / 4 : y','round ? y * 4 : y',T),
('lampiony zlane w jeden','renderer/mapcity/neon-sources.ts','const size = round ? 0.4 : P.sign.size;','const size = round ? 4 : P.sign.size;',T),
]
out=[]
for n,f,a,b,t in M:
  s=open(E+f).read(); assert s.count(a)==1,(n,s.count(a))
  out.append(dict(nazwa='v5: '+n,plik=E+f,tekst=a,zamiana=b,oczekiwanie='pada',testy=[f'packages/engine/test/{x}.test.ts' for x in t]))
json.dump(dict(opis='weryfikacja ADR-0143 P1d-2a, domknięcie',testy=[f'packages/engine/test/{x}.test.ts' for x in T],mutacje=out),open('docs/mutacje/v-p1d2a5.json','w'),ensure_ascii=False,indent=1)
