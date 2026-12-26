import json
T='packages/engine/src/npr/toon-panes.ts';S='packages/engine/src/renderer/mapcity/map-signs.ts';N='packages/engine/src/renderer/mapcity/neon-curtain.ts';A='packages/engine/src/renderer/mapcity/superstructure/types/'
P='packages/engine/test/superstructure-panes.test.ts';C='packages/engine/test/neon-curtain.test.ts';L='packages/engine/test/superstructure-light.test.ts'
m=[
('sala: szerokość bez kroku (n z wide)',T,'float each = lampStep(size.x,','float each = lampStep(size.x + 0.3,',[P]),
('oranżeria: zaokrąglenie do pół metra zdjęte',T,'float wide = floor(size.x * 2.0 + 0.5) * 0.5;','float wide = size.x;',[P]),
('oranżeria: lampa ósemka od prawej',T,'fract(g.x / pitch + 0.25)','fract(g.x / pitch + 0.75)',[P]),
('liście donicy tylko na tyle',T,'float along = hit.y < 0.5 ? at.x : hit.x;','float along = at.x;',[P]),
('osoba druga odwrócona',T,'(k > 0 ? -1.0 : 1.0), m.y - 0.2)','1.0, m.y - 0.2)',[P]),
('osoba bez progu tyłu',T,'if (in3 < hit.x) {','if (true) {',[P]),
('osoby niżej',T,'m.y - 0.2)','m.y + 0.4)',[P]),
('szyba dolna rzęsa grubość z tyłu',T,'float back = max(cut(-rim,','float back = max(cut(-0.05,',[P]),
('szprosy ciemnego okna wg lit odwrócone',T,', wall * ${f(L.bars[1])}, lit);',', wall * ${f(L.bars[1])}, 1.0 - lit);',[P]),
('nocne światło bez dolnego obcięcia',T,'return max(mix(vec3(grey), paint, ${f(L.rich)}), 0.0)','return (mix(vec3(grey), paint, ${f(L.rich)}))',[P]),
('czapka pręta: środek z drugiej strony',S,'vec2 aside = vec2(-to.y, to.x);','vec2 aside = vec2(to.y, -to.x);',[C]),
('obwódka krótsza w wierzchołku',S,'mix(1.0, ${f1(ROD_LOOK.halo[1])}, close)','mix(1.0, 1.2, close)',[C]),
('rdzeń znika przy oku',S,'smoothstep(${f1(ROD_LOOK.near[0])}, ${f1(ROD_LOOK.near[1])},','0.5 * smoothstep(${f1(ROD_LOOK.near[0])}, ${f1(ROD_LOOK.near[1])},',[C]),
('dzień: brzeg pręta ×0,5',S,'smoothstep(0.95, 1.05, off)','smoothstep(0.45, 0.55, off)',[C]),
('dzień: brzeg pręta ×1,4',S,'smoothstep(0.95, 1.05, off)','smoothstep(1.35, 1.45, off)',[C]),
('rząd 3 wsch. inna barwa',N,'high: 9.4, colors: THIRD },\n  { at: { x: 279.2','high: 9.4, colors: FIRST },\n  { at: { x: 279.2',[C]),
('rząd zach. 0,5 m bliżej skrzyżowania',N,'{ x: 279.2, z: -75.9 }','{ x: 281.5, z: -76.6 }',[C]),
('rząd od ściany 1,56',N,'rowEdge: 1.75','rowEdge: 1.56',[C]),
('rząd od ściany 1,95',N,'rowEdge: 1.75','rowEdge: 1.95',[C]),
('szczyt: środkowe pole zapalone',A+'conservatory.ts','L(CREAM, GABLE), null, L(HONEY, GABLE)','L(CREAM, GABLE), L(HONEY, GABLE), L(HONEY, GABLE)',[L]),
('gzyms akweduktu stalowy',A+'akwedukt.ts','eave, back, FRONT + 0.5, m.trim','eave, back, FRONT + 0.5, m.steel',[L]),
('łuk arkady: zwornik stalowy',A+'arkada.ts','FRONT, FRONT + 0.12, m.trim','FRONT, FRONT + 0.12, m.steel',[L]),
('gzyms warsztatu stalowy',A+'warsztat.ts','FRONT + 0.2, m.trim','FRONT + 0.2, m.steel',[L]),
('gzyms nawisu stalowy',A+'nawis.ts','w + 0.05, m.trim','w + 0.05, m.steel',[L]),
('telefon: lampa sali z krokiem',T,'floor(wide / about + 0.5), 1.0)','floor(wide / about + 0.5), 2.0)',[P]),
]
W='wt/'
M=[]
for n,f,a,b,t in m:
    c=open(W+f).read().count(a)
    if c!=1: print('LICZBA',c,n)
    M.append(dict(nazwa=n,plik=f,tekst=a,zamiana=b,testy=t,oczekiwanie='pada'))
for i in range(3): json.dump(dict(opis='v4',testy=[P,C,L],mutacje=M[i*9:i*9+9]),open(f'mut{i}.json','w'),ensure_ascii=False,indent=1)
