import json,sys,os
S=os.path.dirname(os.path.abspath(__file__))
N='packages/engine/src/npr/'; R='packages/engine/src/renderer/'
F=N+'neon-field.ts';T=N+'toon-neon.ts';A=N+'neon-air.ts';L=N+'neon-look.ts';SH=N+'shop-fronts.ts';Q=R+'mapcity/neon-sources.ts'
t=['packages/engine/test/'+x+'.test.ts' for x in ['neon-air','neon-street','neon-field','neon-wiring','neon-scene','neon-look','neon-sources','shop-fronts','steam-vents','dusk-look']]
M=[('mgła: x i z komórki zamienione',F,'(Math.floor(k / per) * across + Math.floor(i / per)) * up','(Math.floor(i / per) * across + Math.floor(k / per)) * up'),
('mgła: bez wysokości okna',F,'mod(foot + j, up)','mod(j, up)'),
('mgła: średnia przez pole zamiast objętości',F,'per ** 3','per ** 2'),
('mgła: ławice z zamienionych osi',F,'mistDensity(job.bx * F.block + (i + 0.5) * F.mist, job.bz * F.block + (k + 0.5) * F.mist)','mistDensity(job.bz * F.block + (k + 0.5) * F.mist, job.bx * F.block + (i + 0.5) * F.mist)'),
('mgła: siła w górę obcięta przed udziałem',F,'const w = Math.min(F.most, f * air);','const w = Math.min(F.most, f) * air;'),
('mgła: wyżej pod ulicą gęstsza',A,'exp(-max(high, 0.0) /','exp(-high /'),
('bruk: żółte też w cyjan',A,'max(hue.g - max(hue.r, hue.b), 0.0)','max(hue.g - hue.b, 0.0)'),
('bruk: siła bez jasności barwy',A,'more * pow(its, ','more * pow(1.0, '),
('szyba świecąca też za mgłą',A,'glass.a * (1.0 - facadeGlow)','glass.a'),
('szyba: barwa nie wyrównana',A,'return hue / dot(hue, ${vec3s(SEEN)}) * light','return hue * light'),
('śliwka też na winnym domu',L,'step(seed, ${f(L.house.seed)}) * (1.0 - red)','step(seed, ${f(L.house.seed)})'),
('barwa bez rozjaśnienia do domu za szybą po skoku',T,'at.w = Math.min(written, Number.isFinite(slice) ? at.w + dt / RISE : 1);','at.w = Number.isFinite(slice) ? Math.min(1, at.w + dt / RISE) : written;'),
('karta: odwrócona tekstura',T,'    engine._unpackFlipY(false);\n',''),
('para: górą bierze dolne światło',R+'steam-vents.ts','neon.steamAt(at.x, at.y + 5, at.z, tint)]','neon.steamAt(at.x, at.y + 5, at.x, tint)]'),
('witryna boczna przy samej ścianie',Q,'(w.b.x - w.a.x) * t + w.nx * S.out','(w.b.x - w.a.x) * t'),
('witryna: wąska bez światła',Q,'const count = Math.max(1, Math.round((to - from) / S.every));','const count = Math.round((to - from) / S.every);'),
('wieczór: wszystkie witryny naraz',SH,'hash(vec2(c, seed * 31.0))','0.5'),
('plama latarni: jasność tylko z czerwieni',R+'mapcity/prop-halo.ts','max(vColor.r, vColor.g)','vColor.r')]
for n,p,a,b in M:
    c=open(p).read().count(a)
    if c!=1: print('ZLE',n,c); sys.exit(1)
json.dump({'opis':'P1d-2b weryfikator 2','testy':t,'mutacje':[dict(nazwa=n,plik=p,tekst=a,zamiana=b,oczekiwanie='pada') for n,p,a,b in M]},open(S+'/v3-mut.json','w'),ensure_ascii=False,indent=1); print(len(M))
