import json,re
M='docs/mutacje/'
def fix(f,rs):
    p=M+f; t=open(p).read(); d=json.loads(t)
    for m in d['mutacje']:
        for a,b,*o in rs:
            if a in m['tekst']:
                m['tekst']=m['tekst'].replace(a,b); m['zamiana']=m['zamiana'].replace(o[0] if o else a,o[1] if o else b)
    return p,d,t
def save(p,d,t):
    compact='{ "nazwa"' in t
    if compact:
        s='{\n  "opis": '+json.dumps(d['opis'],ensure_ascii=False)+',\n  "testy": '+json.dumps(d['testy'],ensure_ascii=False)+',\n  "mutacje": [\n'+',\n'.join('    '+json.dumps(m,ensure_ascii=False).replace('{"','{ "',1)[:-1]+' }' for m in d['mutacje'])+'\n  ]\n}\n'
    else: s=json.dumps(d,ensure_ascii=False,indent=1)+'\n'
    open(p,'w').write(s)
p,d,t=fix('adr0143-p3b2.json',[('1.4, 1.95]','1.6, 2.2]'),('const colors = shuffled(rand);','const own = shuffled(rand);'),('z: -96.5 }, high: 9.8 }','z: -96.5 }, high: 9.8, colors: FIRST }')])
for m in d['mutacje']:
    n=m['nazwa']
    if n=='opaska jasność w dół': m['zamiana']='band: [0.1, 0.16, 0.8, 2.2]'
    if n=='opaska jasność w górę': m['zamiana']='band: [0.1, 0.16, 4.8, 2.2]'
    if n=='parapet jasność w dół': m['zamiana']='band: [0.1, 0.16, 1.6, 1.1]'
    if n=='parapet jasność w górę': m['zamiana']='band: [0.1, 0.16, 1.6, 6.6]'
    if n.startswith('opaska'): m['zamiana']=m['zamiana'].replace('1.4, 1.95]','1.6, 2.2]')
    if n=='barwy bez tasowania': m['zamiana']='const own = ROD_COLORS;'
    if n=='rząd wysokość': m['zamiana']='z: -96.5 }, high: 12.8, colors: FIRST }'
save(p,d,t)
p,d,t=fix('adr0143-p3b2-r3.json',[])
R={'pręt poszerzony o całą szerokość':('* (wide - 1.0);','* wide;'),'dzień pręta ×0,5':('day: 1.3,','day: 0.65,'),'dzień pręta ×2':('day: 1.3,','day: 2.6,'),
'największe światło ×0,5':('most: 1, near','most: 0.5, near'),'największe światło ×3':('most: 1, near','most: 3, near'),
'limit światła także dla rurek':('  if (vRod > 0.5) {\n    a = min(a,','  if (vRod > -0.5) {\n    a = min(a,'),
'opaska ×0,5':('at(cuts[j + 1]!, 0.26), at(cuts[j]!, 0.26), m.trim','at(cuts[j + 1]!, 0.13), at(cuts[j]!, 0.13), m.trim'),'opaska ciemna':('at(cuts[j]!, 0.26), m.trim','at(cuts[j]!, 0.26), m.steel'),
'oranżeria bez lamp':('0.82) * 1.05, burn), cut(-','0.82) * 1.05, burn), 0.0 * cut(-'),'lampy oranżerii ×3':('globes: [2.3, 0.19,','globes: [2.3, 0.57,'),'lampy oranżerii ×0,5':('globes: [2.3, 0.19,','globes: [2.3, 0.095,')}
for m in d['mutacje']:
    if m['nazwa'] in R: m['tekst'],m['zamiana']=R[m['nazwa']]
save(p,d,t)
S='packages/engine/src/'; X='packages/engine/test/'
C=['neon-curtain'];P=['superstructure-panes'];L=['superstructure-light']
SG=S+'renderer/mapcity/map-signs.ts';NC=S+'renderer/mapcity/neon-curtain.ts';TP=S+'npr/toon-panes.ts';CO=S+'renderer/mapcity/superstructure/types/conservatory.ts';CL=S+'renderer/mapcity/superstructure/colors.ts'
out=[]
def m(n,f,a,b,t): 
    c=open(f).read().count(a)
    if c!=1: print('ZLE',c,n,a)
    out.append({'nazwa':n,'plik':f,'tekst':a,'zamiana':b,'testy':[X+x+'.test.ts' for x in t],'oczekiwanie':'pada'})
# pręty
m('zieleń z domieszką 0,25',SG,'green: 0, day','green: 0.25, day',C)
m('zieleń: warunek odwrócony',SG,'col.g > max(col.r, col.b) ?','col.g < max(col.r, col.b) ?',C)
m('rdzeń od 1,5 piksela',SG,'near: [3, 4]','near: [1.5, 4]',C); m('rdzeń od 3,9 piksela',SG,'near: [3, 4]','near: [3.9, 4]',C)
m('pełny rdzeń dopiero od 12 pikseli',SG,'near: [3, 4]','near: [3, 12]',C); m('pełny rdzeń od 3,1 piksela',SG,'near: [3, 4]','near: [3, 3.1]',C)
m('biel rdzenia ×0,5',SG,'white: 0.6','white: 0.3',C); m('biel rdzenia pełna',SG,'white: 0.6','white: 1',C)
m('rdzeń szeroki',SG,'core: [0.2, 0.7]','core: [0.6, 2.1]',C); m('rdzeń wąski',SG,'core: [0.2, 0.7]','core: [0.1, 0.35]',C)
m('obwódka gaśnie od środka',SG,'halo: [0.7, 1.5]','halo: [0.35, 1.5]',C); m('obwódka gaśnie późno',SG,'halo: [0.7, 1.5]','halo: [1.4, 1.5]',C)
m('obwódka ×3',SG,'halo: [0.7, 1.5]','halo: [0.7, 4.5]',C); m('obwódka bez poszerzenia',SG,'halo: [0.7, 1.5]','halo: [0.7, 1]',C)
m('obwódka tylko z jednej strony',SG,'vWorld.xz += aside * (edge - mine)','vWorld.xz += 0.0 * aside * (edge - mine)',C)
m('rogi wysunięte zawsze na prawo',SG,'- 0.5 * mine ? -1.0 : mine;','- 0.5 * mine ? 1.0 : mine;',C)
m('pas przez rogi, nie przez środek',SG,'vAcross = edge * wide / vRod;','vAcross = mine * wide / vRod;',C)
m('biały rdzeń także dniem',SG,' * full * lamp * (1.0',' * full * (1.0',C)
m('obwódka także dniem',SG,'halo[1])}, off), lamp), full)','halo[1])}, off), 1.0), full)',C) if 'halo[1])}, off), lamp), full)' in open(SG).read() else m('obwódka także dniem',SG,'off), lamp), full);','off), 1.0), full);',C)
m('daleki pręt z obwódką',SG,'off), lamp), full);','off), lamp), 1.0);',C)
# rzędy
m('drugi rząd z czterema barwami',NC,'const SECOND = [CYAN, VIOLET]','const SECOND = [CYAN, MAGENTA]',C); m('trzeci rząd jak drugi',NC,'const THIRD = [VIOLET, MAGENTA]','const THIRD = [CYAN, VIOLET]',C)
m('barwy rzędu niewpięte',NC,'s.row?.colors ?? own','own',C)
m('odstęp rzędu od ściany ×0,5',NC,'rowEdge: 1.75','rowEdge: 0.875',C); m('odstęp rzędu od ściany ×3',NC,'rowEdge: 1.75','rowEdge: 5.25',C); m('odstęp rzędu tuż przy szyldzie',NC,'rowEdge: 1.75','rowEdge: 1.45',C)
m('odstęp rzędu niewpięty',NC,'(s.row ? C.rowEdge : C.edge)','C.edge',C)
m('zachodni rząd za kablem',NC,'x: 279.2, z: -75.9','x: 278, z: -75.5',C)
m('linka z jedną normalną',NC,'for (const k of [1, -1])','for (const k of [1, 1])',C)
m('telefon z linkami bez prętów',S+'renderer/mapcity/cell-builder.ts','planNeonLines(sink, cell.curtains, lite)','planNeonLines(sink, cell.curtains, false)',['facade2077-cell'])
m('wzniesienie końca pasa z jego początku',S+'renderer/drones/patrol-flight.ts','lane.lifts?.[end]','lane.lifts?.[0]',['patrol-leap'])
# oranżeria i sale
m('lampy oranżerii od zera sali',TP,'fract(g.x / pitch + 0.25)','fract(g.x / pitch)',P); m('krok lamp oranżerii ×0,5',TP,'globes: [2.3,','globes: [1.15,',P); m('krok lamp oranżerii ×3',TP,'globes: [2.3,','globes: [6.9,',P)
m('lampy oranżerii nisko',TP,'0.19, 2.2]','0.19, 1.1]',P); m('lampy oranżerii wysoko',TP,'0.19, 2.2]','0.19, 3.3]',P)
m('drugi rząd lamp',TP,'if (k > 0) continue;','if (k > 1) continue;',P)
m('lampy sali od zera',TP,'fract(l.x / each)','fract(l.x / each + 0.5)',P); m('krok lamp sali bez całych kroków',TP,'float each = lampStep(size.x, ${f(L.hung)});','float each = ${f(L.hung)};',P)
m('krok lamp sali ×0,5',TP,'hung: 1.7','hung: 0.85',P); m('krok lamp sali ×3',TP,'hung: 1.7','hung: 5.1',P)
m('krok zaokrąglony w dół',TP,'floor(wide / about + 0.5)','floor(wide / about)',P)
m('lampy oranżerii palą się dniem',TP,'z0, px, dist, night) * stain','z0, px, dist, 1.0) * stain',P); m('lampy oranżerii zgaszone nocą',TP,'z0, px, dist, night) * stain','z0, px, dist, 0.0) * stain',P)
m('kapsuła z oranżerią',TP,'if (kind < 1.5) return capsuleRoom','if (kind < 0.5) return capsuleRoom',P)
m('donica niżej',TP,'trough: [1.55, 1.85, 0.5]','trough: [0.78, 1.85, 0.5]',P); m('donica wyżej',TP,'trough: [1.55, 1.85, 0.5]','trough: [1.55, 2.6, 0.5]',P)
m('liście donicy ×0,1',TP,'trough: [1.55, 1.85, 0.5]','trough: [1.55, 1.85, 0.05]',P); m('liście donicy ×3',TP,'trough: [1.55, 1.85, 0.5]','trough: [1.55, 1.85, 1.5]',P)
m('żebra tyłu obok szprosów',TP,'along / pitch * 2.0 + 0.5','along / pitch * 2.0',P); m('żebra aż pod szczyt',TP,'smoothstep(2.4, 3.0, at.y)','smoothstep(4.4, 5.0, at.y)',P)
m('pierwsza osoba gdzie indziej',TP,'gardeners: [0.24, 1.25,','gardeners: [0.48, 1.25,',P); m('druga osoba gdzie indziej',TP,'0.7, 2.7]','0.35, 2.7]',P)
m('pierwsza osoba w głębi',TP,'gardeners: [0.24, 1.25,','gardeners: [0.24, 2.5,',P); m('druga osoba przy szybie',TP,'0.7, 2.7]','0.7, 1.35]',P)
m('szprosy cienkie ×2',CO,'thin: 0.014','thin: 0.028',L); m('szprosy cienkie ×0,5',CO,'thin: 0.014','thin: 0.007',L); m('szprosy grube ×0,5',CO,'wide: 0.0275','wide: 0.01375',L); m('szprosy grube ×3',CO,'wide: 0.0275','wide: 0.0825',L)
m('co drugi szpros gruby',CO,'j % 3 ?','j % 2 ?',L); m('szprosy rzędów ×3',CO,'level: 0.02','level: 0.06',L); m('szprosy rzędów ×0,25',CO,'level: 0.02','level: 0.005',L)
m('szczyt słabszy',CO,'GABLE = 0.8','GABLE = 0.4',L); m('szczyt mocniejszy',CO,'GABLE = 0.8','GABLE = 2.4',L)
m('ołów szyb oranżerii jak rama okna',TP,'lead: 0.008','lead: 0.05',P)
m('plama pod półką ×4',CO,'LEDGE + 0.02], HONEY, 0.18)','LEDGE + 0.02], HONEY, 0.72)',L)
# opaski
m('gzyms ciemniejszy',CL,'const TRIM = 2','const TRIM = 1',L); m('gzyms ×3',CL,'const TRIM = 2','const TRIM = 6',L); m('gzyms szary',CL,'LILAC = rgb("#8f86b8")','LILAC = rgb("#8f8f8f")',L)
m('szprosy ciemnego okna jak dawniej',TP,'bars: [1.1, 0.55]','bars: [0.55, 0.55]',P); m('szprosy ciemnego okna ×3',TP,'bars: [1.1, 0.55]','bars: [3.3, 0.55]',P); m('szprosy jasnego okna ×2',TP,'bars: [1.1, 0.55]','bars: [1.1, 1.1]',P)
m('opaska bez liliowego',TP,'lilac: [1.12, 0.96, 1.22]','lilac: [1, 1, 1]',P)
m('nasycenie nocne ×0,5',TP,'rich: 1.7','rich: 0.85',P); m('nasycenie nocne ×2',TP,'rich: 1.7','rich: 3.4',P)
m('cień nadproża usunięty',S+'npr/toon-rooms.ts','unlit *= 1.0 - 0.45 * under;','',P)
m('ościeże nie znika z odległością',TP,'${f(L.reveal)}) * show;','${f(L.reveal)});',P)
json_d={'opis':'ADR-0143 P3b-2, runda 4: rdzeń i barwy prętów, rzędy deptaka, lampy i wnętrze oranżerii, opaski, luki testów z trzeciej kontroli','testy':sorted({x for y in out for x in y['testy']}),'mutacje':out}
save_t="x"; save(M+'adr0143-p3b2-r4.json',json_d,save_t); print(len(out))
for f in ['adr0143-p3b2.json','adr0143-p3b2-r3.json']:
    for q in json.load(open(M+f))['mutacje']:
        if open(q['plik']).read().count(q['tekst'])!=1: print(f,q['nazwa'],q['tekst'])
