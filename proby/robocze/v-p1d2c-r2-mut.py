import json
W='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-p1d2c-r2/'
F='packages/engine/src/npr/figure-neon.ts';T='packages/engine/src/npr/toon-neon.ts';M='packages/engine/src/npr/toon-material.ts'
C='packages/engine/src/renderer/crowd-views.ts';H='packages/engine/src/renderer/character-views.ts';N='packages/engine/src/npr/neon-field.ts'
t={k:'packages/engine/test/figure-neon%s.test.ts'%k for k in('','-pixel','-wiring')}
ALL=list(t.values())
m=[
('postać: światło tylko u prowadzonej',H,'this.deps.materials.neon.figures?.follow(','if (id === followed) this.deps.materials.neon.figures?.follow('),
('postać: martwe ciało w kadrze bez światła',H,'      this.deps.materials.neon.figures?.follow(','      if (!kept) this.deps.materials.neon.figures?.follow('),
('tłum: wszyscy jednym światłem',C,'lights.follow(m, p, dt)','lights.follow(this, p, dt)'),
('tłum: kolejność tylko po x',C,'lights.crowd.add((p.x - eye.x) ** 2 + (p.z - eye.z) ** 2,','lights.crowd.add((p.x - eye.x) ** 2,'),
('barwa: droga liczona tylko po x',F,'Math.hypot(at.x - asked.x, at.z - asked.z) > L.again.way','Math.abs(at.x - asked.x) > L.again.way'),
('barwa: czas od pytania nie wraca do zera',F,'Object.assign(asked, { x: at.x, z: at.z, ago: 0 })','Object.assign(asked, { x: at.x, z: at.z })'),
('barwa: miejsce pytania bez z',F,'Object.assign(asked, { x: at.x, z: at.z, ago: 0 })','Object.assign(asked, { x: at.x, ago: 0 })'),
('skok liczony tylko po x',F,'Math.hypot(at.x - was.at.x, at.z - was.at.z) > L.jump','Math.abs(at.x - was.at.x) > L.jump'),
('kierunek bez wygładzania',F,'for (const c of ["x", "y", "z", "r", "g", "b"] as const) now[c] += (to[c] - now[c]) * turn;','for (const c of ["x", "y", "z", "r", "g", "b"] as const) now[c] += (to[c] - now[c]) * (c < "s" ? turn : 1);'),
('siła liniowo, nie łagodnie',F,'s: t * t * (3 - 2 * t)','s: t'),
('shader: zgięcie tylko wzdłuż ekranu',F,'(dot(nx, nx) + dot(ny, ny))','dot(nx, nx)'),
('shader: miara metra tylko wzdłuż ekranu',F,'max(dot(wx, wx) + dot(wy, wy), 1e-9)','max(dot(wx, wx), 1e-9)'),
('shader: za środkiem tylko po osi z',F,'dot(figureNeonAt - vWorldPos.xz, normalize(cameraPosition.xz - vWorldPos.xz))','(figureNeonAt.y - vWorldPos.z) * normalize(cameraPosition.xz - vWorldPos.xz).y'),
('shader: za środkiem bez wyrównania drogi do oka',F,'normalize(cameraPosition.xz - vWorldPos.xz)','(cameraPosition.xz - vWorldPos.xz)'),
('barwa znaku: bez rodzaju źródła',N,'F.wet.tell[s.by ?? "neon"];\n        if (f > 0) for (const c of [0, 1, 2] as const) out','F.wet.tell["neon"];\n        if (f > 0) for (const c of [0, 1, 2] as const) out'),
('uniformy: ostatnia siatka dla wszystkich',T,'else if (effect) figures.bind(effect, mesh);','else if (effect) figures.bind(effect, m.getScene().meshes[0]!);'),
('przełącznik mokro włącza postacie',M,'this.cityLook.wet, this.cityLook.figures)','this.cityLook.wet, this.cityLook.figures || this.cityLook.wet)'),
('dom: dach o metr niżej',T,'y < top && within(ring, x, z)','y < top - 1 && within(ring, x, z)'),
]
o=[]
for n,p,a,b in m:
    c=open(W+p).read().count(a); print(c,n)
    ts=ALL+(['packages/engine/test/city-look-wiring.test.ts'] if 'mokro' in n else [])
    o.append(dict(nazwa=n,plik=p,tekst=a,zamiana=b,oczekiwanie='pada',testy=ts))
json.dump(dict(opis='weryfikator P1d-2c, runda 2',testy=ALL,mutacje=o),open(W+'../v-p1d2c-r2-mut.json','w'),ensure_ascii=False,indent=1)
