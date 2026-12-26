import json,subprocess
R='/home/user/SpinalTap/.claude/worktrees/farba/packages/engine/src/'
wp,pl,tc,fm='npr/wall-paint.ts','npr/paint-look.ts','npr/toon-city.ts','renderer/mapcity/figure-models.ts'
M=[
('szum: skala',wp,'(noise[i]! - 0.22) * 1.75','(noise[i]! - 0.22) * 0.9'),
('pociągnięcie krótsze',wp,'Math.abs(along) - 1.25 - fray * 0.55','Math.abs(along) - 0.4 - fray * 0.55'),
('pociągnięcie dłuższe',wp,'Math.abs(along) - 1.25 - fray * 0.55','Math.abs(along) - 1.8 - fray * 0.0'),
('pociągnięcie węższe',wp,'(Math.abs(across) - 0.52) * 2.2','(Math.abs(across) - 0.2) * 2.2'),
('bez drobnych pociągnięć w teksturze',wp,'(fine[i]! - x) * 0.35','(fine[i]! - x) * 0.0'),
('ściana: próg normalnej 0.5 w górę',wp,'if (abs(n.y) > 0.5 ||','if (abs(n.y) > 0.95 ||'),
('ściana: próg normalnej 0.5 w dół',wp,'if (abs(n.y) > 0.5 ||','if (abs(n.y) > 0.1 ||'),
('dach: próg stylu 15.5 w górę',wp,'> 15.5) return albedo','> 31.5) return albedo'),
('dach: próg stylu 15.5 w dół',wp,'> 15.5) return albedo','> 2.5) return albedo'),
('bruk: głębokość kostki ×3',wp,'0.12 / max(max(px.x','0.36 / max(max(px.x'),
('broń nie wymazuje znaku pod sobą','npr/light-mark.ts','SOLID_BLEND = [1, 0, 1, 0]','SOLID_BLEND = [1, 0, 0, 1]'),
('znak osoby także na meblu przed nią',fm,'let i = 4 * from + 3;','let i = 3;'),
('znak osoby na żarze i szkle',fm,'if (sink.colors[i] === DRESS_FLAG.solid) sink','if (true) sink'),
('linia: tylko ciemna',pl,'vec4 line = max(low, high);','vec4 line = low;'),
('linia: tylko jasna',pl,'vec4 line = max(low, high);','vec4 line = high;'),
('linia: dwa kierunki z czterech',pl,'max(max(line.x, line.y), max(line.z, line.w))','max(line.x, line.y)'),
('ciemność liniowo',pl,'* dim * dim * (s.r','* dim * (s.r'),
('kostka bez znaku',tc,'    line = fine;\n',''),
('fuga kostki w deszczu nie gaśnie','npr/water-mask.ts','joint *= settsSeen;','joint *= 1.0;'),
('rozlane światło witryny bez pędzla','npr/toon-shader.ts','shopSpill(lightAt, vUV2)','shopSpill(vUV, vUV2)'),
('winieta na wszystko, nie tylko światło','npr/film-curve.ts','mix(${f(FROM)}, l, light) : l;','mix(0.0, l, light) : l;'),
]
for n,p,a,b in M:
    c=open(R+p).read().count(a)
    if c!=1: print('ILE',c,n)
B='packages/engine/test/'
json.dump({'opis':'mutacje weryfikatora P1d-1 r2','testy':[B+t+'.test.ts' for t in ['dusk-pixel','film-curve','light-mark','paint-look','paint-pass','wall-paint']],'mutacje':[{'nazwa':n,'plik':'packages/engine/src/'+p,'tekst':a,'zamiana':b,'oczekiwanie':'pada'} for n,p,a,b in M]},open('mut.json','w'),ensure_ascii=False,indent=1)
