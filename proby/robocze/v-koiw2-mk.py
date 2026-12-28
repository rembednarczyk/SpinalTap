import json,subprocess
P='packages/engine/src/';R=P+'renderer/'
rooms,pond,sign,plan,wall,venue,tm,trim,pv,intr,frame=P+'npr/toon-rooms.ts',P+'npr/koi-pond.ts',R+'koi-sign.ts',R+'koi-sign-plan.ts',R+'mapcity/koi-wall.ts',R+'mapcity/venue-plan.ts',P+'npr/toon-material.ts',R+'mapcity/facade2077/trim.ts',R+'prop-views.ts','packages/sim/src/content/interiors.ts',R+'mapcity/facade-frame.ts'
M=[
('woda w oknie bez trzeciego kąta (daleka bez progu show)',rooms,'1.0 - smoothstep(${f(POND.near)}, ${f(POND.far)}, dist) : 1.0','1.0 : 1.0'),
('przejście daleki pokój jak woda',rooms,'${f(POND.far)}, dist) : 1.0 - smoothstep(${f(L.near)}, ${f(L.far)}, dist)','${f(POND.far)}, dist) : 1.0'),
('dzień i noc zamienione',rooms,'* mix(${f(POND.day)}, 1.0, night)','* mix(1.0, ${f(POND.day)}, night)'),
('woda bez środka szyby',rooms,'pondWater(in2 - 0.5 * (pane.xy + pane.zw)','pondWater(in2'),
('ryby bez głębi za szybą',rooms,'(pane.xy + pane.zw), s, pane.zw','(pane.xy + pane.zw), vec2(0.0), pane.zw'),
('wszystkie karpie w lewo',pond,'> 0.5 ? 1.0 : -1.0','> 9.5 ? 1.0 : -1.0'),
('karpie bez rozstawu',pond,'(n + 0.35 * roll) * lap / 7.0','0.35 * roll * lap / 7.0'),
('karpie przy samym dnie',pond,'* 1.7 - 0.8) * size.y * 0.3','* 1.7 - 0.8) * size.y * 0.3 - 2.0'),
('karpie bez koralu',pond,'vec3(1.35, 0.18, 0.05)','vec3(0.2, 0.9, 1.0)'),
('zegar startuje od zera',pond,'private seconds = 7.3','private seconds = 0'),
('zegar pyta o fasadę bez wnętrz',tm,'this.cityLook.rooms ? (this.materials.get("facade") ?? null) : null','(this.materials.get("facade") ?? null)'),
('szyld nie świeci w poświacie',sign,'glowing: [tubes]','glowing: []'),
('szyld wisi 6 cm od ściany',sign,'const PLATE_OUT = 0.06','const PLATE_OUT = 0'),
('światło szyldu w murze',sign,'z: at.z + 1.2','z: at.z - 1.2'),
('barwa światła szyldu',sign,'color: v.color,','color: "#ffffff",'),
('karp szyldu odwrócony',plan,'b.carp(-3.3, 0.02, 1.2, 0, w);','b.carp(-2.1, 0.02, -1.2, 0, w);'),
('łuski schowane za blachą',plan,'() => -0.39, 0.26);','() => -0.39, 0.1);'),
('szyld obok drzwi',intr,'neon(6.9, 5.52, 1.5','neon(6.6, 5.52, 1.5'),
('tablica banku przy długości okna bez szerokości witryny',venue,'w.bay * shopWide(seedBin(f.style.seed))','w.bay'),
('szyld z rurek przed płytą zwykłą: rysunek w oknach bez pełnego wyglądu',pv,'materials.cityLook.rooms && isKoiSign(view)','materials.cityLook.neons && isKoiSign(view)'),
]
ms=[]
for n,p,a,b in M:
    c=open(p).read().count(a); print(c,n)
    ms.append(dict(nazwa=n,plik=p,tekst=a,zamiana=b,oczekiwanie='pada'))
json.dump(dict(opis='weryfikator koi-witryna 2',testy=['packages/engine/test/koi-pond.test.ts','packages/engine/test/koi-sign.test.ts','packages/engine/test/facade2077-crown.test.ts'],mutacje=ms),open('/tmp/claude-0/s/999399459739/scratchpad/v-koiw2-mut.json','w'),ensure_ascii=False,indent=1)
