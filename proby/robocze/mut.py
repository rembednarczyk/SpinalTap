import json
P='packages/engine/src/npr/';T='packages/engine/test/'
M=[]
def m(n,f,a,b,*t):
    s=open(P+f).read(); 
    if s.count(a)!=1 or a==b: print('ZLE',n,s.count(a)); return
    M.append({"nazwa":n,"plik":P+f,"tekst":a,"zamiana":b,"oczekiwanie":"pada","testy":[T+x+'.test.ts' for x in t]})
def two(n,f,ctx,lo,hi,*t):
    # ctx z {} w miejscu liczby; [stara, dół, góra]
    pass
def num(n,f,ctx,old,lo,hi,*t):
    for w,v in (('w dół',lo),('w górę',hi)): m(f'{n} {w}',f,ctx.replace('§',old),ctx.replace('§',v),*t)
A='neon-air.ts';W='wet-mirror.ts';F='neon-field.ts'
# mgła końca deptaka i para
num('mgła końca: początek',A,'from: [§, 46]','32','16','44','wet-light')
num('mgła końca: pełna od',A,'from: [32, §]','46','36','70','wet-light')
num('mgła końca: koniec od',A,'to: [§, 104]','88','60','100','wet-light')
num('mgła końca: siła',A,'more: §, warm','1.3','1.1','2','wet-light')
num('mgła końca: bursztyn',A,'warm: §, hue','0.62','0.31','1','wet-light')
num('zasłona: początek',A,'veil: { far: [§, 74]','48','24','60','deptak-mist')
num('zasłona: pełna od',A,'veil: { far: [48, §]','74','55','120','deptak-mist')
num('zasłona: ile',A,'much: §, high: [10','0.45','0.22','0.9','deptak-mist')
num('zasłona: wysokość od',A,'much: 0.45, high: [§, 24]','10','5','18','deptak-mist')
num('zasłona: wysokość do',A,'much: 0.45, high: [10, §]','24','14','60','deptak-mist')
num('para: widać z daleka od',A,'far: [§, 120]','95','50','110','deptak-mist')
num('para: widać z daleka do',A,'far: [95, §]','120','100','240','deptak-mist')
num('para: znika z bliska od',A,'near: [§, 18]','12','6','16','deptak-mist')
num('para: znika z bliska do',A,'near: [12, §]','18','14','40','deptak-mist')
num('para: szerokość u dołu',A,'wide: [§, 0.32]','0.07','0.03','0.2','deptak-mist')
num('para: szerokość u góry',A,'wide: [0.07, §]','0.32','0.16','0.9','deptak-mist')
num('para: wznoszenie',A,'rise: §, soft','0.45','0.2','1.3','deptak-mist')
num('para: zanik przy ścianie',A,'soft: §, light','0.6','0.3','1.8','deptak-mist')
num('para: udział światła',A,'light: §, held','0.84','0.42','2','deptak-mist')
num('para: przygaszenie światłem',A,'light: 0.84, held: §, own','0.35','0.17','1','deptak-mist')
num('para: własny odcień',A,'least: § }','0.56','0.28','1.6','deptak-mist')
num('para: postrzępienie brzegu',A,'card.x + § * (n','0.9','0.4','2.7','deptak-mist')
num('para: zanik do brzegu',A,'(1.0 - smoothstep(§, 1.0, abs(card.x)))','0.55','0.2','0.9','deptak-mist')
m('para: bez siły przy oku',A,'steamLight(ray, dist) * neonSteam.y','steamLight(ray, dist)','deptak-mist')
m('para: poza okiem też',A,'if (neonSteam.y > 0.0) sum +=','if (neonSteam.y > 2.0) sum +=','deptak-mist')
num('księżyc: ile równego światła',A,'moon: { share: §,','0.7','0.35','1','deptak-mist')
num('księżyc: poziom równego światła',A,'even: § },','0.35','0.17','1','deptak-mist')
m('księżyc: bez mokrości',A,'* evened * wetness)','* evened)','deptak-mist')
num('telefon: ile mgły',A,'phone: { much: §,','0.35','0.17','1','wet-light')
num('telefon: zieleń mgły',A,'tint: [1, §, 1.2]','0.96','0.48','1.5','wet-light')
num('mokra ulica: jasność kamienia',A,'dark: §, knee: 24','4.3','2.1','9','wet-light')
num('mokra ulica: ugięcie',A,'knee: §, full: 0.3','24','12','72','wet-light')
num('mokra ulica: siła światła',A,'strong: §, pools: 1,','0.05','0.025','0.15','wet-light')
m('mgła: telefon dostaje zasłonę',A,'veil = neonAir.z * smoothstep(${A.veil','veil = smoothstep(${A.veil','deptak-mist')
# światło witryn przy ścianie
num('światło witryny Koi: siła',F,'own: 1.3, venue: §, shop: 2.4, lamp: 0.2, rod: 1.2','3.8','1.9','11','wet-light')
num('światło witryny Koi: zasięg',F,'venue: [0, §],','4.4','2.2','9','wet-light')
num('światło witryn: pełne do',F,'near: [§, 4.8]','2.4','1.2','4','wet-light')
num('światło witryn: zasięg',F,'near: [2.4, §]','4.8','3','9','wet-light')
m('światło witryny Koi: zanik zwykłej witryny',F,'by === "venue" ? W.venue','by === "venue" ? W.near','wet-light')
# odbicia
num('pasy pędzla: ciemny',W,'from: 0.42, dark: §,','0.55','0.27','1','wet-trace')
num('pasy pędzla: jasny',W,'more: § },\n  /**\n   * By night','0.55','0.27','1.6','wet-trace')
num('odbicia: ile światła',W,'  lit: §,','0.76','0.38','1.5','wet-mirror')
num('odbicia: ciemne rzeczy',W,'  dim: §,','0.2','0.1','0.6','wet-mirror')
num('odbicia: nasycenie',W,'  clear: §,\n  /** How much of a light','1.36','1','3','wet-mirror')
num('odbicia: róż',W,'  pink: §,','0.13','0.05','0.4','wet-mirror')
num('kamień ustępuje odbiciu',W,'  yields: §,','0.6','0.3','1','wet-mix')
num('kamień pod odbiciem',W,'  under: §,\n','0.3','0.15','0.9','wet-mix')
num('smugi środka: siła',W,'faint: { more: §,','3.5','1.7','10','wet-trace')
num('smugi środka: gęstość',W,'many: §, long','24','12','72','wet-trace')
num('smugi środka: długość',W,'long: §, from','0.16','0.08','0.5','wet-trace')
num('smugi środka: próg',W,'long: 0.16, from: [§, 0.8]','0.45','0.2','0.7','wet-trace')
num('smugi środka: pełne od',W,'long: 0.16, from: [0.45, §]','0.8','0.55','1.6','wet-trace')
num('smugi środka: brak przed witryną do',W,'past: [§, 12]','6','3','10','wet-trace')
num('smugi środka: pełne z dala od',W,'past: [6, §]','12','8','36','wet-trace')
num('smugi środka: gasną od',W,'12], far: [§, 26]','10','5','20','wet-trace')
num('smugi środka: gasną do',W,'12], far: [10, §]','26','14','78','wet-trace')
m('smugi środka: także na jaśniejszym',W,'light = max(light, air *','light = (light + air *','wet-trace')
num('światło siatki: siła',W,'20], gain: §,','0.075','0.037','0.22','wet-mirror')
num('światło siatki: najwięcej',W,'most: §, clear: 1','0.38','0.19','1.1','wet-mirror')
num('krąg latarni: miękki brzeg',W,'edge: §, under: [3','0.4','0.1','0.9','wet-mirror','wet-mix')
num('krąg latarni: promień',W,'radius: §, edge','2.25','1.1','6','wet-mirror')
m('krople: najjaśniejsza zostaje',W,'max(sum - most - least, 0.0)','max(sum - least, 0.0)','wet-mirror')
m('krople: najciemniejsza zostaje',W,'max(sum - most - least, 0.0)','max(sum - most, 0.0)','wet-mirror')
m('krople: próg gruntu w dół',W,'ground > 2.5 ?','ground > 1.5 ?','wet-mirror')
m('krople: próg gruntu w górę',W,'ground > 2.5 ?','ground > 3.5 ?','wet-mirror')
num('odczyt w wodzie',W,'mix(1.7, §, water)','1.35','0.7','4','wet-mix')
num('telefon: pasy pędzla, ciemny',W,'bands: { dark: §,','0.74','0.37','1.5','wet-ground')
num('telefon: pasy pędzla, jasny',W,'bands: { dark: 0.74, more: § }','0.52','0.26','1.5','wet-ground')
num('akwarium w bruku: ile światła','koi-pond.ts','gives: §, pale','0.8','0.4','1.6','koi-pond')
num('akwarium w bruku: blady','koi-pond.ts','pale: § }','0.35','0.17','1','koi-pond')
N='toon-neon.ts'
m('para: telefon też',N,'air.y < NEON_AIR_LOOK.steps.full ? 0 :','air.y < 0 ? 0 :','deptak-mist')
m('para: stoi w miejscu',N,'(this.steam.x + dt) % 600','(this.steam.x + 0 * dt) % 600','deptak-mist')
m('para: zegar bez powrotu',N,'(this.steam.x + dt) % 600','(this.steam.x + dt) % 6000','deptak-mist')
m('para: od najdalszego słupa',N,'Math.min(...C.at.map(','Math.max(...C.at.map(','deptak-mist')
m('para: uniform niepodany',N,'m.setVector4("neonSteam", this.steam);','void this.steam;','deptak-mist','neon-street')
t=[]
for x in M:
    for y in x['testy']:
        if y not in t: t.append(y)
# do dwóch testów podłączenia
json.dump({"opis":"ADR-0143, mokry bruk i mgła wzorcowej ulicy: liczby shadera i siatki z obu stron, podłączenia","testy":t,"mutacje":M},open('docs/mutacje/adr0143-fragment-bruk.json','w'),ensure_ascii=False,indent=1)
print(len(M),t)
