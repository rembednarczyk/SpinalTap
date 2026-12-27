import json
N="packages/engine/src/npr/neon-look.ts";C="packages/engine/src/renderer/mapcity/cell-builder.ts";T="packages/engine/src/npr/toon-shader.ts"
L=["packages/engine/test/neon-look.test.ts"];W=["packages/engine/test/neon-wiring.test.ts"]
src=open("/home/user/SpinalTap/.claude/worktrees/swiatlo/"+N).read()
i=src.index("#ifdef DUSK\n    // A monument stands");j=src.index("#endif\n    color = mix(house",i)
g=src[i:j+len("#endif\n")]
main=src[src.index("    vec3 wall = neonWall(color"):src.index("#ifdef DUSK\n    // A monument stands")]
gray=main.replace("vec3(1.0)), l, known","vec3(1.0)), vec4(l.a), known").replace("neonHue, l,","neonHue, vec4(l.a),")
assert gray.count("vec4(l.a)")==2
m=[]
def a(n,p,t,z,te,o="pada"): m.append(dict(nazwa=n,plik=p,tekst=t,zamiana=z,oczekiwanie=o,testy=te))
a("B1 oba",N,main,gray,L)
a("B1 neonWall",N,"vec3(1.0)), l, known);","vec3(1.0)), vec4(l.a), known);",L)
a("B1 neonHouse",N,"neonHouse(wall, neonHue, l,","neonHouse(wall, neonHue, vec4(l.a),",L)
a("B1 zamienione r i b w siatce",N,"  return l * l * ","  l = l.bgra; return l * l * ",L)
a("B2 null",C,"neonOf(district)","neonOf(null)",W)
D="districtAt((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2)"
a("B2 x<->z",C,D,"districtAt((b.minZ + b.maxZ) / 2, (b.minX + b.maxX) / 2)",W)
a("B3 zdjeta oslona DUSK",N,g,g.replace("#ifdef DUSK\n","").replace("#endif\n",""),L)
a("maszty po swietle (rownowazna)",C,"    planBeacons(signs, cell.bounds);\n    this.giveNeon(cell, signs);","    this.giveNeon(cell, signs);\n    planBeacons(signs, cell.bounds);",W,"przechodzi")
json.dump(dict(opis="v-p1d2a7",testy=L,mutacje=m),open("/tmp/claude-0/s/999399459739/scratchpad/v-p1d2a7-mut.json","w"),ensure_ascii=False,indent=1)
