import re,json
src=open('/tmp/claude-0/s/999399459739/scratchpad/luki-lista.py').read()
ns={}; exec(src[:src.index('import re,sys')],ns)
T={'arrivals.ts':'packages/sim/test/arrivals.test.ts','prop-views.ts':'packages/engine/test/prop-glow.test.ts','alchemia-view.ts':'packages/engine/test/alchemia-build.test.ts','wall-wear.ts':'packages/engine/test/wall-town.test.ts','wall-state.ts':'packages/sim/test/lublin-wall-state.test.ts','town-walls.ts':'packages/engine/test/town-walls.test.ts','facade-frame.ts':'packages/engine/test/town-walls.test.ts','crowd-walk.ts':'packages/sim/test/crowd.test.ts','contract-plans.ts':'packages/sim/test/contract-variation.test.ts','civilian-ai-system.ts':'packages/sim/test/w5-street-life.test.ts'}
eng='packages/engine/src/';sim='packages/sim/src/'
skip={9:0}
L=[m for m in ns['L'] if not m[0].startswith('G-2159') or any(k in m[0] for k in('przechodzień','23:30','doganianie','cel idzie'))]
L+=[("G-2270 skok już od 15 m",eng+"renderer/alchemia/alchemia-view.ts","EYE_JUMP = 30;","EYE_JUMP = 15;"),
("G-2258 zapas piętra 0,02",eng+"renderer/mapcity/town-walls.ts","f.storey + 0.05)","f.storey + 0.02)"),
("G-2258 zapas piętra 0,15",eng+"renderer/mapcity/town-walls.ts","f.storey + 0.05)","f.storey + 0.15)"),
("G-2159 przechodzień goni trzy razy szybciej",sim+"systems/ai/crowd-walk.ts","const HURRY = 1.6;","const HURRY = 4.8;"),
("G-2159 do baru o 21:30",sim+"content/contract-plans.ts","DRINKER_FROM = 22 * 60;","DRINKER_FROM = 21 * 60 + 30;"),
("G-2159 cel idzie do baru 2,4 m/s",sim+"content/contract-plans.ts","    speed: 1.6,","    speed: 2.4,"),
("G-2159 doganianie planu dnia 2,4 m/s",sim+"systems/ai/civilian-ai-system.ts","CIVILIAN_SCHEDULE_SPEED = 1.6;","CIVILIAN_SCHEDULE_SPEED = 2.4;")]
out=[]
for n,p,a,b in L:
    assert open(p).read().count(a)==1,n
    f=p.split('/')[-1]
    t='packages/engine/test/alchemia-front-rooms.test.ts' if 'neony lokali' in n else 'packages/engine/test/alchemia.test.ts' if 'nawierzchni' in n else T[f]
    out.append(dict(nazwa=n,plik=p,tekst=a,zamiana=b,testy=[t],oczekiwanie='pada'))
json.dump({"opis":"G-2270, G-2266, G-2264, G-2258, G-2159: mutacje z wpisów, które na main z 29.12 przechodziły (i druga strona ich progów), padają w dopisanych testach","mutacje":out},open('docs/mutacje/luki-po-pelnej-mocy.json','w'),ensure_ascii=False,indent=1)
print(len(out))
