import json
B='packages/engine/test/%s.test.ts'
T=[B%t for t in ['dusk-pixel','film-curve','light-mark','paint-look','paint-pass','wall-paint','city-look-wiring']]
W='packages/engine/src/npr/wall-paint.ts';F='packages/engine/src/renderer/mapcity/figure-models.ts';P='packages/engine/src/npr/paint-look.ts'
M=[('styl dachu 15.5 x0,5',W,'> 15.5) return albedo','> 7.75) return albedo'),
('normalna 0.5 -> 0.9',W,'if (abs(n.y) > 0.5 ||','if (abs(n.y) > 0.9 ||'),
('znak osoby na meblach przed figurą',F,'let i = 4 * from + 3;','let i = 3;'),
('linia: kierunki x,y',P,'max(max(line.x, line.y), max(line.z, line.w))','max(line.x, line.y)'),
('linia: kierunki z,w',P,'max(max(line.x, line.y), max(line.z, line.w))','max(line.z, line.w)'),
('linia: bez x',P,'max(max(line.x, line.y), max(line.z, line.w))','max(line.y, max(line.z, line.w))'),
('linia: bez z',P,'max(max(line.x, line.y), max(line.z, line.w))','max(max(line.x, line.y), line.w)')]
M+=[('woda: fuga kostki nie gaśnie','packages/engine/src/npr/water-mask.ts','joint *= settsSeen;','joint *= 1.0;'),('światło witryny bez pędzla','packages/engine/src/npr/toon-shader.ts','shopSpill(lightAt, vUV2)','shopSpill(vUV, vUV2)')]
json.dump({'opis':'r3','testy':T,'mutacje':[dict(nazwa=n,plik=p,tekst=a,zamiana=b,oczekiwanie='pada') for n,p,a,b in M]},open('/tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2/mut-3.json','w'),ensure_ascii=False,indent=1)
