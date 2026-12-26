import json
T='packages/engine/src/npr/toon-panes.ts';S='packages/engine/src/renderer/mapcity/superstructure/';A=S+'types/'
P,C,L=['packages/engine/test/superstructure-%s.test.ts'%x for x in('panes','measures','light')]
g='globes: [2.3, 0.19, 2.3, 0.2]'
m=[
('sala 1.6',T,'hung: 1.65,','hung: 1.45,',[L]),('sala 1.68',T,'hung: 1.65,','hung: 1.75,',[L]),
('lampa wys 2.15',T,g,'globes: [2.3, 0.19, 2.1, 0.2]',[P]),('lampa wys 2.45',T,g,'globes: [2.3, 0.19, 2.5, 0.2]',[P]),
('lampa gleb 0.35',T,g,'globes: [2.3, 0.19, 2.3, 0.35]',[P]),
('lampy przesuniete',T,'fract(g.x / pitch + 0.25)','fract(g.x / pitch + 0.75)',[P]),
('lampa mimo sciany',T,'if (lz < hit.x && lz >= z0) {','if (lz >= z0) {',[P]),
('blizsza osoba z gornej szyby',T,'z0 > ${f(L.rows[0])} ? vec2(0.0) : gardener','z0 > 99.0 ? vec2(0.0) : gardener',[P]),
('dzien i noc liliowego zamienione',T,'mix(${f(L.noon[1])}, 1.0, night)) *','mix(1.0, ${f(L.noon[1])}, night)) *',[P]),
('opaska 1.6',T,'band: [0.1, 0.16, 1.8, 2.45]','band: [0.1, 0.16, 1.6, 2.45]',[P]),
('opaska 2.0',T,'band: [0.1, 0.16, 1.8, 2.45]','band: [0.1, 0.16, 2.0, 2.45]',[P]),
('dzien 0.65',T,'noon: [0.75, 0.5]','noon: [0.65, 0.5]',[P]),('dzien lil 0.65',T,'noon: [0.75, 0.5]','noon: [0.75, 0.65]',[P]),
('porecz 0.8',T,'fence: [0.9, 0.56]','fence: [0.8, 0.56]',[P]),('porecz odst 0.45',T,'fence: [0.9, 0.56]','fence: [0.9, 0.4]',[P]),
('szczyt 0.90',A+'conservatory.ts','wide: 0.95','wide: 0.9',[L,C]),('szczyt 0.98',A+'conservatory.ts','wide: 0.95','wide: 0.985',[L,C]),
('szczyt luk 8 odc',A+'conservatory.ts','r * GABLE.up + half, ARC)','r * GABLE.up + half, 8)',[L,C]),
('rdza 1.15',S+'colors.ts','RUST_RICH = 1.3','RUST_RICH = 1.15',[C]),('rdza 1.45',S+'colors.ts','RUST_RICH = 1.3','RUST_RICH = 1.45',[C]),
]
M=[]
for n,f,a,b,t in m:
    c=open('wt/'+f).read().count(a)
    if c!=1: print('LICZBA',c,n)
    M.append(dict(nazwa=n,plik=f,tekst=a,zamiana=b,testy=t,oczekiwanie='pada'))
for i in range(2): json.dump(dict(opis='v5',testy=[P,C,L],mutacje=M[i*10:i*10+10]),open(f'mut{i}.json','w'),ensure_ascii=False,indent=1)
