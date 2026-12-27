import json,sys
N='packages/engine/src/npr/'; R='packages/engine/src/renderer/'
F=N+'neon-field.ts';T=N+'toon-neon.ts';A=N+'neon-air.ts';L=N+'neon-look.ts';S=R+'mapcity/neon-sources.ts'
t=['packages/engine/test/'+x+'.test.ts' for x in ['neon-air','neon-street','neon-field','neon-wiring','neon-scene','neon-look','neon-sources','shop-fronts','steam-vents','dusk-look']]
M=[('dirty cofa światło',F,'if (s.bx !== bx || s.bz !== bz) far =','if (s.bx !== bx || s.bz !== bz || s.dirty) far ='),
('bruk bez obcięcia',F,'Math.min(1, (lit[from + c]! * (c < 3 ? most : 1)) / F.most)','(lit[from + c]! * (c < 3 ? most : 1)) / F.most'),
('mgła bez obcięcia',F,'Math.min(1, (thick * sumAir[from + c]!) / per ** 3 / F.most)','(thick * sumAir[from + c]!) / per ** 3 / F.most'),
('bruk nie zerowany',F,'[this.sum, this.sums.street, this.sums.air]','[this.sum, this.sums.air]'),
('mgła nie zerowana',F,'[this.sum, this.sums.street, this.sums.air]','[this.sum, this.sums.street]'),
('bruk: x i z zamienione w teksturze',F,'4 * ((cz + k) * cells + cx + i)]','4 * ((cx + i) * cells + cz + k)]'),
('wysokość: x i z zamienione',F,'this.heightAt(bx * F.block + ((o % side) + 0.5) * step, bz * F.block + (Math.floor(o / side) + 0.5) * step)','this.heightAt(bx * F.block + (Math.floor(o / side) + 0.5) * step, bz * F.block + ((o % side) + 0.5) * step)'),
('dach w połowie drogi od złej strony',F,'s.y - dy * (1 - way[q]!) <','s.y - dy * way[q]! <'),
('bruk: odczyt bez kwadratu',A,'  return l * l * ${f(F.most)};','  return l * ${f(F.most)};'),
('mgła: odczyt na końcu odcinka',A,'ray * (0.5 * (from + to))','ray * to'),
('bursztyn też na winnym domu',L,'* (1.0 - wine);\n  house = mix(house, light, (1.0','* 1.0;\n  house = mix(house, light, (1.0'),
('zasięg światła bez uniformu',L,'${f(F.fade[1])} * neonAt.w;','${f(F.fade[1])};'),
('para: zieleń z czerwieni',T,'(c(1) - tint.g)','(c(0) - tint.g)'),
('mgła bez uniformu',T,'    m.setVector4("neonAir", this.air);\n',''),
('blok bruku ze złego miejsca',T,'data, 4 * (cz * cells + cx))','data, 0)'),
('odpięta zła tekstura',T,'engine._bindTextureDirectly(target(gl), null)','engine._bindTextureDirectly(gl.TEXTURE_3D, null)'),
('witryna bez binu ziarna',S,'const seed = seedBin(f.style.seed);','const seed = (f.style.seed * 7) % 1;'),
('witryna liczona od złego końca',S,'(from + ((to - from) * (i + 0.5)) / count) / w.length','1 - (from + ((to - from) * (i + 0.5)) / count) / w.length')]
for n,p,a,b in M:
    c=open(p).read().count(a)
    if c!=1: print('ZLE',n,c); sys.exit(1)
json.dump({'opis':'P1d-2b weryfikator','testy':t,'mutacje':[dict(nazwa=n,plik=p,tekst=a,zamiana=b,oczekiwanie='pada') for n,p,a,b in M]},open('/tmp/claude-0/s/999399459739/scratchpad/v-p1d2b-mut.json','w'),ensure_ascii=False,indent=1); print(len(M))
