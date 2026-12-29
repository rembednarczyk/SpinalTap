import json
T='packages/engine/test/'; N='packages/engine/src/npr/'
R,P,I,A,W=[T+x+'.test.ts' for x in ('ink-reach','ink-rings','ink-reads','painted-ink','ink-reach-pass')]
r,l,p,q=N+'ink-reach.ts',N+'line-art.ts',N+'painted-ink.ts',N+'ink-reach-pass.ts'
M=[
('zasięg: prawo i lewo zamienione',r,'step(1.0, vec4(right.x, left.x, up.x, down.x))','step(1.0, vec4(left.x, right.x, up.x, down.x))',[R]),
('zasięg: góra i dół zamienione',r,'step(1.0, vec4(right.x, left.x, up.x, down.x))','step(1.0, vec4(right.x, left.x, down.x, up.x))',[R]),
('zasięg: własny kafel nieważny',r,'* step(1.0, mid.x);',';',[R]),
('zasięg: drugi kafel bez pytania o pierwszy',r,'far += far * step(1.0,','far += step(1.0,',[R]),
('zasięg: drugi kafel w złą stronę',r,'vec4(flatAt(1.5, 0.0).x, flatAt(-1.5, 0.0).x','vec4(flatAt(-1.5, 0.0).x, flatAt(1.5, 0.0).x',[R]),
('zasięg: drugi kafel zawsze czysty',r,'far += far * step(1.0, vec4(flatAt(1.5, 0.0).x, flatAt(-1.5, 0.0).x, flatAt(0.0, 1.5).x, flatAt(0.0, -1.5).x));','far += far;',[R]),
('zasięg: drugi kafel nigdy',r,'if (wide > 0.0 && room','if (wide > 9.0 && room',[R]),
('zasięg: drugi kafel także przy wąskich pierścieniach',r,'if (wide > 0.0 && room','if (room',[R]),
('zasięg: szeroki o kafel za blisko brzegu',r,'room >= 3.0','room >= 2.0',[R]),
('zasięg: brzeg obrazu nieważny',r,'if (room < 2.0) return;','',[R]),
('zasięg: bez narożnych kafli podłogi',r,'if (bare > 0.0) bare = min','if (bare > 2.0) bare = min',[R]),
('zasięg: podłoga z prawej nieważna',r,'min(min(right.y, left.y), min(up.y, down.y))','min(left.y, min(up.y, down.y))',[R]),
('odczyt: para kierunków na odwrót',r,'vec4(first.x, second.x, first.y, second.y)','vec4(second.x, first.x, first.y, second.y)',[R]),
('odczyt: dzielenie bez zapasu',r,'floor((pair + 0.5) / 3.0)','floor((pair - 0.5) / 3.0)',[R]),
('odczyt: jeden kafel liczony za dwa',r,'step(1.5, far)','step(0.5, far)',[R]),
('odczyt: kafel obok',r,'* ${f(INK_TILE)})) + 0.5) / tiles);','* ${f(INK_TILE)})) + 1.5) / tiles);',[R,I]),
('przebieg: kafle przed programem w kolorze sceny',q,'this.tiles.clearColor = new Color4(0, 0, 0, 0);','',[W]),
('przebieg: kafle przed programem nieprzejrzyste',q,'new Color4(0, 0, 0, 0)','new Color4(0, 0, 0, 1)',[W]),
('kreska: cień bez pytania kafla',l,'if (reach.z > 0.0) return 0.0;','',[I]),
('kreska: cień według płaskiego',l,'if (reach.z > 0.0) return 0.0;','if (reach.x > 0.0) return 0.0;',[I]),
('rozmycie: według płaskiego',N+'contact-shade.ts','reachHere(texel * 0.5).z','reachHere(texel * 0.5).y',[I]),
('kreska: kierunki nie dochodzą',l,'d, inkClear(reach)), 1.0)','d, vec4(0.0)), 1.0)',[I]),
('kreska: kierunki obrócone',l,'d, inkClear(reach)), 1.0)','d, inkClear(reach).zwxy), 1.0)',[I]),
('kreska: poziom nie podany',l,'#if defined(PAINTED_INK) && defined(WEBGL2)','#if defined(PAINTED_INK) && defined(SHADED) && defined(NIGDY)',[I]),
('kreska: domyślna też z poziomem',l,'#if defined(PAINTED_INK) && defined(WEBGL2)','#if defined(WEBGL2)',[I]),
('kreska: poziom także na WebGL1',l,'#if defined(PAINTED_INK) && defined(WEBGL2)','#if defined(PAINTED_INK)',[I]),
('pierścień: oś według jednego kierunku',p,'<= min(free.x, free.y)) continue;','<= max(free.x, free.y)) continue;',[R,P,I]),
('pierścień: oś nigdy nie pominięta',p,'if (r * stepPx <= min(free.x, free.y)) continue;','',[P]),
('pierścień: osie zamienione',p,'axis == 0 ? clear.xy : clear.zw','axis == 0 ? clear.zw : clear.xy',[R,P,I]),
('pierścień: strona nigdy nie pominięta',p,'if (r * stepPx <= (side == 0 ? free.x : free.y)) continue;','',[P]),
('pierścień: strony zamienione',p,'(side == 0 ? free.x : free.y)','(side == 0 ? free.y : free.x)',[R,P,I]),
('pierścień: liczony bez szerokości kroku',p,'if (r * stepPx <= (side','if (r <= (side',[P]),
('pierścień: głębokość zawsze czytana',p,'float da = cover > 0.0 ? depthAt(vUV + a) : d;','float da = depthAt(vUV + a);',[P]),
('pierścień: załamanie bez własnej głębokości',p,'if (cover <= 0.0) dn = depthAt(vUV + to);','',[P]),
('pierścień: uskok po odczycie nieważny',p,'        float gap = abs(dn - d);\n        if (gap > most) continue;','        float gap = abs(dn - d);',[P]),
('pierścień: uskok przed normalną nieważny',p,'if (abs(dn - d) > most) continue;','',[P]),
('uskok: próg w dół',p,'float most = 0.08 * d + 0.05;','float most = 0.04 * d + 0.05;',[P]),
('uskok: próg w górę',p,'float most = 0.08 * d + 0.05;','float most = 0.24 * d + 0.05;',[P]),
('całość: jeden czysty kierunek wystarcza',p,'floor(min(min(clear.x, clear.y), min(clear.z, clear.w)) / lineParams.x)','floor(max(max(clear.x, clear.y), max(clear.z, clear.w)) / lineParams.x)',[I]),
('całość: o pierścień za dużo',p,'min(clear.z, clear.w)) / lineParams.x))','min(clear.z, clear.w)) / lineParams.x) + 1.0)',[A]),
]
for n,f,a,b,t in M:
    c=open(f).read().count(a); assert c==1,(n,c)
json.dump({'opis':'Kreska malowana: odczyt z podanym poziomem i pierścienie pominięte w czystym kierunku (ADR-0079)','testy':[R,P,I,A,W],'mutacje':[{'nazwa':n,'plik':f,'tekst':a,'zamiana':b,'oczekiwanie':'pada','testy':t} for n,f,a,b,t in M]},open('docs/mutacje/kreska-poziom.json','w'),ensure_ascii=False,indent=1); open('docs/mutacje/kreska-poziom.json','a').write('\n')
print(len(M))
