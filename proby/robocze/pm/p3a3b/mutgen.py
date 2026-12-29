import json
R='/home/user/SpinalTap/.claude/worktrees/malunek-nadbudow/'
SK='packages/engine/src/npr/super-skin.ts';TP='packages/engine/src/npr/toon-panes.ts';FR='packages/engine/src/renderer/mapcity/superstructure/frame.ts';CO='packages/engine/src/renderer/mapcity/superstructure/colors.ts';JA='packages/engine/src/renderer/mapcity/superstructure/types/jarzmo.ts'
T=['packages/engine/test/super-skin.test.ts'];P=['packages/engine/test/superstructure-panes.test.ts'];CITY=['packages/engine/test/town-walls-city.test.ts']
src={p:open(R+p).read() for p in(SK,TP,FR,CO,JA)}
M=[]
def m(n,p,a,b,t=None,ok='pada'):
    c=src[p].count(a);assert c==1,(n,c)
    d=dict(nazwa=n,plik=p,tekst=a,zamiana=b,oczekiwanie=ok)
    if t:d['testy']=t
    M.append(d)
def two(n,p,ctx,v,lo,hi,t=None):  # ctx with {} for the number
    for tag,x in(('w dół',lo),('w górę',hi)): m(f'{n} {tag}',p,ctx.format(v),ctx.format(x),t)
two('mark.from',SK,'from: {}, step','0.26','0.24','0.4');two('mark.step',SK,'step: {}, gear','0.004','0.002','0.012');two('mark.gear',SK,'gear: {} }} as const','32','16','96')
for i,(a,lo,hi) in enumerate((('1.15','0.8','2.3'),('1.7','1.1','3.4'),('0.014','0.007','0.042'))):
    v=['1.15','1.7','0.014'];w=v[:];w[i]=lo;z=v[:];z[i]=hi
    s='plate: [%s, %s, %s]'
    m(f'plate[{i}] w dół',SK,s%tuple(v),s%tuple(w));m(f'plate[{i}] w górę',SK,s%tuple(v),s%tuple(z))
for i in(0,2):
    v=['0.8','1','1.22']
    for tag,x in(('w dół',['0.7','','1.1'][i]),('w górę',['0.92','','1.5'][i])): w=v[:];w[i]=x;m(f'tones[{i}] {tag}',SK,'tones: [0.8, 1, 1.22]','tones: [%s, %s, %s]'%tuple(w))
two('shares[0]',SK,'shares: [{}, 0.74]','0.3','0.15','0.5');two('shares[1]',SK,'shares: [0.3, {}]','0.74','0.5','0.9')
two('night.power',SK,'power: {}, rust','1.7','1.2','3')
cur=src[SK].split('rust: [',1)[1].split(']')[0].split(', ')
for i in range(3):
    for tag,k in(('×0,5',.5),('×1,5',1.5)): w=cur[:];w[i]=f'{float(cur[i])*k:.3g}';m(f'night.rust[{i}] {tag}',SK,'rust: ['+', '.join(cur)+']','rust: ['+', '.join(w)+']')
import re
g=lambda k:re.search(k+r': (-?[\d.]+)',src[SK]).group(1)
two('night.onPlum',SK,'onPlum: {},',g('onPlum'),'1','1.6');two('night.rustDay',SK,'rustDay: {} ',g('rustDay'),'1.2','2.8')
two('day.sun',SK,'sun: {}, shade',g('day: { sun'),'1','2');two('day.shade',SK,'shade: {}, turn',g('shade'),g('day: { sun'),'2.4')
m('day.turn w dół',SK,'turn: [-0.2, 0.2]','turn: [-0.6, 0.2]');m('day.turn w górę',SK,'turn: [-0.2, 0.2]','turn: [-0.2, 0.6]');two('day.rich',SK,'rich: {} }}','1.35','1','2')
two('other',SK,'other: {},','0.14','0.07','0.42');two('old',SK,'\n  old: {},','0.72','0.4','0.95')
m('streak.size[0] ×0,5',SK,'size: [1.2, 8]','size: [0.6, 8]');m('streak.size[0] ×3',SK,'size: [1.2, 8]','size: [3.6, 8]');m('streak.size[1] ×0,5',SK,'size: [1.2, 8]','size: [1.2, 4]');m('streak.size[1] ×3',SK,'size: [1.2, 8]','size: [1.2, 24]')
two('streak.weight',SK,' weight: {}, patch:','0.7','0.35','1.4');two('streak.patch',SK,'patch: {}, patchWeight','4','2','12');two('streak.patchWeight',SK,'patchWeight: {},','0.35','0.17','0.7')
two('streak.from',SK,'from: {}, old','0.66','0.5','0.75');two('streak.old',SK,'from: 0.66, old: {},','0.8','0.7','0.95')
two('streak.seam',SK,'seam: {},',g('seam'),'0.02','0.2');two('streak.top',SK,'top: {}, low','0.09','0.07','0.27');two('streak.low',SK,'low: {}, run',g('low'),'-0.64','-0.16')
m('streak.run[0] ×0,5',SK,'run: [0.25, 1.5]','run: [0.12, 1.5]');m('streak.run[0] ×3',SK,'run: [0.25, 1.5]','run: [0.75, 1.5]');m('streak.run[1] ×0,5',SK,'run: [0.25, 1.5]','run: [0.25, 0.75]');m('streak.run[1] ×3',SK,'run: [0.25, 1.5]','run: [0.25, 4.5]')
two('streak.kept',SK,'kept: {} }}','0.13','0.05','0.39');two('calm',SK,'calm: {},','0.76','0.5','1')
two('cabinet.share',SK,'share: {}, half','0.13','0.06','0.39');m('cabinet.half w dół',SK,'half: [0.23, 0.33]','half: [0.2, 0.33]');m('cabinet.half w górę',SK,'half: [0.23, 0.33]','half: [0.3, 0.33]');m('cabinet.half[1] w dół',SK,'half: [0.23, 0.33]','half: [0.23, 0.29]');m('cabinet.half[1] w górę',SK,'half: [0.23, 0.33]','half: [0.23, 0.4]');two('cabinet.light',SK,'light: {} }}','1.35','1','2.5')
m('gone[0] w dół',SK,'gone: [90, 150]','gone: [40, 150]');m('gone[0] w górę',SK,'gone: [90, 150]','gone: [130, 150]');m('gone[1] w dół',SK,'gone: [90, 150]','gone: [90, 110]');m('gone[1] w górę',SK,'gone: [90, 150]','gone: [90, 300]')
m('ton z daleka bez wygaszania',SK,'float seen = clear(0.4 / px);','float seen = 1.0;');m('ton gaśnie za wcześnie',SK,'float seen = clear(0.4 / px);','float seen = clear(0.1 / px);')
m('rząd bez przesunięcia',SK,'  if (!windows) at.x += 0.5 * mod(row, 2.0);\n','');m('przesunięcie także przy oknach',SK,'if (!windows) at.x += 0.5','at.x += 0.5')
m('płyty poza swoim znakiem',SK,'if (!windows && (meta.x < 0.25 || meta.x > 0.75)) return paint;','');m('płyty na oknach zgubione',SK,'if (!windows && (meta.x < 0.25','if ((meta.x < 0.25')
m('okap co rząd',SK,'float eave = step(top - 1.5, row);','float eave = 1.0;');m('okap o rząd niżej',SK,'step(top - 1.5, row)','step(top - 2.5, row)')
m('skrzynki bez znaku',SK,'gear > 0.5 && hash','hash');m('skrzynki na telefonie',SK,'defined(WORN) && !defined(WORN_LITE)','defined(WORN)')
m('rdza na śliwce wszędzie',SK,'(paint.r > paint.b ?','(paint.r > 0.0 ?');m('wymieniona płyta w kolorze ściany',SK,'> 0.15 ? a : b','> -1.0 ? a : b');m('wymieniona bez dnia',SK,'? a : b) * noon','? a : b)')
m('plateMark bez granicy górnej',SK,'Math.min(PLATE_MARK.gear - 1, top ?? PLATE_MARK.gear - 1)','(top ?? PLATE_MARK.gear - 1)');m('plateMark bez granicy dolnej',SK,'Math.max(0, Math.min(PLATE_MARK.gear - 1, top ?? PLATE_MARK.gear - 1))','Math.min(PLATE_MARK.gear - 1, top ?? PLATE_MARK.gear - 1)')
m('słońce odwrócone',TP,'dot(n, normalize(sunDir))','-dot(n, normalize(sunDir))');m('słońce bez normalizacji',TP,'dot(n, normalize(sunDir))','dot(n, sunDir) - 1.0');m('noc zawsze',TP,'vUV2, dist, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), dot','vUV2, dist, 1.0, dot');m('płyty na dachu',TP,'vec3 skin = abs(n.y) < 0.5 ? ','vec3 skin = true ? ')
m('noonGlass czerwień',TP,'noonGlass: [0.97, 1, 1.1]','noonGlass: [1.03, 1, 1.1]',P);m('noonGlass błękit w dół',TP,'noonGlass: [0.97, 1, 1.1]','noonGlass: [0.97, 1, 1]',P);m('noonGlass błękit w górę',TP,'noonGlass: [0.97, 1, 1.1]','noonGlass: [0.97, 1, 1.3]',P);m('noonGlass w szklarni',TP,'if (!green) seen *=','seen *=',P);m('noonGlass w nocy',TP,'noonGlass.map(f).join(", ")}), day);','noonGlass.map(f).join(", ")}), 1.0);',P)
two('PANE_LOOK.day',TP,'\n  day: {},','0.1','0.02','0.3',P);two('jasność szyb w dzień',TP,'mix(1.0, {}, day), light','2.6','1.8','4',P)
two('PLATED_FROM',FR,'const PLATED_FROM = {};','0.9','0.45','2.7')
m('platesOf bez najmniejszej',FR,'Math.max(1, Math.round(length / plate))','Math.round(length / plate)');m('strony we wspólnych płytach',FR,'side * 40 * PLATE_WIDE','0 * PLATE_WIDE');m('rzędy nie z ulicy',FR,'Math.round((over + v0) / PLATE_HIGH)]','(over + v0) / PLATE_HIGH]')
m('top o jeden niżej',FR,'top: y + high }','top: y + high - 1 }');m('skrzynki na froncie',FR,'options?.gear ?? side > 0','options?.gear ?? true');m('skrzynki tylko na bokach',FR,'options?.gear ?? side > 0','options?.gear ?? side > 1')
m('zbiornik bez normalnych',FR,'round ? turned(round[i]!) : normal','normal');m('zbiornik szwem do ulicy',FR,'Math.round((0.25 - turn','Math.round((0.75 - turn');m('stożek bez pochylenia',FR,'const [run, high] = [r0 - r1, v1 - v0];','const [run, high] = [0, v1 - v0];');m('każda rura w płytach',FR,'const plated = PLATED.has(this.piece);','const plated = true;')
m('Nawis śliwkowy',CO,'nawis: NAVY','nawis: PLUM');m('warsztat śliwkowy',CO,'warsztat: NAVY','warsztat: PLUM')
m('front Jarzma bez skrzynek',JA,'"fbtd", { gear: true }','"fbtd"',['packages/engine/test/superstructure-light.test.ts','packages/engine/test/super-skin.test.ts'])
two('night.kept',SK,'kept: {}, rustDay','1.15','0.8','2')
m('rdza w barwie domu',SK,', rust * near, ${f(K.night.kept)}',', 0.0, ${f(K.night.kept)}');m('barwa rdzy bez gaśnięcia',SK,', rust * near, ${f(K.night.kept)}',', rust, ${f(K.night.kept)}');m('barwa rdzy inna',SK,'wearKeep(${vec(rgbOf(K.rust))},','wearKeep(vec3(0.5),');m('barwa rdzy na skrzynce',SK,'    wearBare *= 1.0 - body * show;\n','')
json.dump({'opis':'ADR-0143 P3a-3, ściany nadbudów: płyty, rdza, kolory i szyby w dzień; liczby w obie strony i miejsca podłączenia','testy':T,'mutacje':M},open(R+'docs/mutacje/adr0143-p3a3b.json','w'),ensure_ascii=False,indent=1);open(R+'docs/mutacje/adr0143-p3a3b.json','a').write('\n')
print(len(M))
