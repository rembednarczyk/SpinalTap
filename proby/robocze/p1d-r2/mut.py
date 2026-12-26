import json
P='docs/mutacje/adr0143-p1d-farba.json'
d=json.load(open(P)); T='packages/engine/test/'; N='packages/engine/src/npr/'
drop=[]
keep=[]
for m in d['mutacje']:
    (keep if open(m['plik']).read().count(m['tekst'])==1 else drop).append(m)
new=[]
def add(n,f,a,b,t): new.append(dict(nazwa=n,plik=f if '/' in f else N+f,tekst=a,zamiana=b,oczekiwanie='pada',testy=[T+x+'.test.ts' for x in t.split()]))
def num(n,f,ctx,val,t):
    """ctx zawiera @ w miejscu liczby"""
    for name,k in (('w dół',.5),('w górę',3)):
        add(f'{n} {name}',f,ctx.replace('@',val),ctx.replace('@',f'{float(val)*k:.6g}'),t)
F='film-curve'
for i,(a,v) in enumerate([('lean: [@, 0.95, 1],','1.25'),('lean: [1.25, @, 1],','0.95'),('lean: [1.25, 0.95, @],','1')]): num(f'śliwka barwa {i+1}','film-curve.ts',a,v,F)
num('śliwka domieszka','film-curve.ts','share: @,','0.6',F)
num('śliwka od','film-curve.ts','until: [@, 0.35],','0.15',F); num('śliwka do','film-curve.ts','until: [0.15, @],','0.35',F)
num('własny kolor cienia od','film-curve.ts','warm: [@, 0.15],','-0.1',F); num('własny kolor cienia do','film-curve.ts','warm: [-0.1, @],','0.15',F)
num('dno czerni','film-curve.ts','floor: [@, 0.06],','0.028',F); num('dno czerni do','film-curve.ts','floor: [0.028, @],','0.06',F)
num('nasycenie głębokiego cienia od','film-curve.ts','deep: [@, 0.05],','0.01',F); num('nasycenie głębokiego cienia do','film-curve.ts','deep: [0.01, @],','0.05',F)
add('śliwka zmienia jasność','film-curve.ts','each(c, (x) => x / seen(c))','each(c, (x) => x)',F)
add('tryb broni jak u Babylona','light-mark.ts','SOLID_MODE = 1000','SOLID_MODE = 10','light-mark')
add('odcień cienia bez dzielnicy','paint-pass.ts','      if (of !== ambient()) shade = filmShade((of = ambient()));\n','','paint-pass')
num('linia od','paint-look.ts','line: [@, 0.25],','0.12','paint-look'); num('linia do','paint-look.ts','line: [0.12, @],','0.25','paint-look')
num('linia w czerni','paint-look.ts','const LINE_DARK = "@";','0.02','paint-look')
num('najmniejsza waga wycinka','paint-look.ts','3.0)), @);','0.000001','paint-look')
add('waga wycinka bez dna','paint-look.ts','3.0)), 0.000001);','3.0)), 0.0000000001);','paint-look')
add('farba czyta cienkie','paint-look.ts','on = step(much, brushed(t.a));','on = step(0.1, brushed(t.a));','paint-look')
add('farba bierze z postaci','paint-look.ts','on = step(much, brushed(t.a));','on = 1.0;','paint-look')
num('kabel blisko','paint-flags.ts','near: @ }','0.0105','paint-pass')
num('człowiek z mebli','paint-flags.ts','export const PERSON_FLAG = @;','0.97','paint-pass')
num('człowiek z mebli blisko','paint-look.ts','${PERSON_FLAG}) < @)','0.015','paint-pass')
add('fugi bez znaku','paint-look.ts','if (drawnLine > ${WALL_PAINT.line} &&','if (false &&','wall-paint')
add('szyba bez znaku','paint-look.ts','if (glass.a > 0.5 && gl_FragColor.a >= 1.0)','if (false)','paint-pass')
add('szyba gubi znak drzwi','paint-look.ts','if (glass.a > 0.5 && gl_FragColor.a >= 1.0)','if (glass.a > 0.5)','dusk-pixel')
add('kabel w farbie','paint-look.ts','if (${CABLE_GLSL} > 0.5)','if (false)','paint-pass')
add('kabel zdejmuje mocną kreskę','paint-look.ts','if (${CABLE_GLSL} > 0.5) gl_FragColor.a = min(gl_FragColor.a, ${PAINT_MARK.clean.toFixed(5)});','if (${CABLE_GLSL} > 0.5) gl_FragColor.a = ${PAINT_MARK.clean.toFixed(5)};','paint-pass')
for a,b in (('w dół','-0.1'),('w górę','1.5')): add('szyba '+a,'paint-look.ts','if (glass.a > 0.5 && gl_FragColor.a >= 1.0)',f'if (glass.a > {b} && gl_FragColor.a >= 1.0)','paint-pass')
t=open(N+'scene-passes.ts').read(); a=t.index('  paintPassFor(scene'); b=t.index('\n',a)+1; e=t.index('  lineArt.geometryBuffer.renderTransparentMeshes')
add('kreska przed farbą','scene-passes.ts',t[a:e],t[b:e]+t[a:b],'paint-pass')
W='wall-paint'
for n,c,v in [('plamy wielkość','size: @, from: 0.8, more: 0.4','11'),('plamy od','from: @, more: 0.4','0.8'),('wzory grubsze od pędzla','soft: @,','1.5'),('jasność ściany oddana','even: @,','1.09'),('plamy zakres','more: @ },','0.4'),
 ('zacieki szerokość','size: [@, 17]','1.9'),('zacieki długość','size: [1.9, @]','17'),('zacieki od','from: @, to: 0.8,','0.52'),('zacieki do','from: 0.52, to: @,','0.8'),
 ('zacieki czerwień','tint: [@, 0.46, 0.58]','0.5'),('zacieki zieleń','tint: [0.5, @, 0.58]','0.46'),('zacieki błękit','tint: [0.5, 0.46, @]','0.58'),
 ('duże pociągnięcia','size: [@, 0.83]','3.1'),('małe pociągnięcia','size: [3.1, @]','0.83'),('zasięg dużych','reach: [@, 0.16]','0.42'),('zasięg małych','reach: [0.42, @]','0.16'),('udział pędzla w świetle','share: @ },','0.8'),
 ('stopień światła','step: @,','0.9'),('brzeg stopnia w górę','up: @,','2.2'),('brzeg stopnia wzdłuż','along: @ },','2'),('fuga jako linia','line: @,','0.35'),('bruk od','setts: [@, 2.5],','1'),('bruk do','setts: [1, @],','2.5')]: num(n,'wall-paint.ts',c,v,W)
add('farba na dachu','wall-paint.ts','if (abs(n.y) > 0.5 || mod','if (mod',W)
add('farba na stromym dachu','wall-paint.ts',' || mod(floor(meta.y + 0.0005), ${MONUMENT_MARK}.0) > 15.5) return',') return',W)
add('zabytek jak dach','wall-paint.ts','mod(floor(meta.y + 0.0005), ${MONUMENT_MARK}.0) > 15.5','meta.y > 15.5',W)
add('farba ściany w wartościach ekranu','wall-paint.ts','pow(k, vec3(${f(Number((1 / FILM.gamma).toFixed(6)))}))','k',W)
add('kamienice jednakowe','wall-paint.ts','float house = floor(fract(meta.y) * 256.0) * 0.137;','float house = 0.0;',W)
add('ściana bez farby','toon-shader.ts','  albedo = wallPaint(albedo, vUV2, n, vWorldPos);\n','',W)
add('pociągnięcia na słońcu','toon-shader.ts','  brushEdge *= clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);\n','',W)
add('księżyc bez pociągnięć','toon-shader.ts','  brushEdge *= clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);\n','  brushEdge = 0.0;\n',W)
add('lampy bez pociągnięć','toon-shader.ts','  brushEdge = strokes;\n','',W)
add('światło bez stopni','toon-shader.ts','duskUp(brushedAt(vUV), n)','duskUp(vUV, n)',W)
add('malunek bez parametru','toon-material-factory.ts','...(look.paint && p.city ? [PAINTED] : [])','...(p.city ? [PAINTED] : [])',W)
add('malunek bez wzorów','toon-material.ts','this.cityLook.paint && p.city === "facade" ? [[','p.city === "ground" ? [[',W)
add('bruk zawsze','toon-city.ts','    fine *= settsSeen;\n','',W)
G='grading.ts'
add('para zdejmuje znak','scene-passes.ts','if (marksScene(materials.cityLook)) keepMarks(scene.getEngine());','','paint-pass')
add('znak trzymany w grze gracza','scene-passes.ts','if (marksScene(materials.cityLook)) keepMarks','keepMarks','paint-pass')
add('własne współczynniki szyldu przegrywają','light-mark.ts','ofMode ? 0 : srcAlpha, ofMode ? 1 : dstAlpha','0, 1','paint-pass light-mark')
add('broń miesza się z tłem','toon-material-factory.ts','if (p.held && marksScene(look)) m.alphaMode = SOLID_MODE;','','paint-pass')
add('broń bez własnego trybu w grze gracza','toon-material-factory.ts','if (p.held && marksScene(look)) m','if (p.held) m','paint-pass')
add('broń w farbie','presets.ts','held: true','held: false','paint-pass')
num('ziarno gry',G,'export const GRAIN = @;','6','paint-pass'); num('ziarno na farbie',G,'export const GRAIN_ON_PAINT = @;','3','paint-pass')
add('ziarno po glitchu pełne',G,'grain.intensity = this.grain + (','grain.intensity = GRAIN + (','paint-pass')
add('ziarno bez farby słabsze','packages/engine/src/renderer/screen-fx.ts','deps.materials.cityLook.paint ? GRAIN_ON_PAINT : GRAIN','GRAIN_ON_PAINT','paint-pass')
have={m['nazwa'] for m in new}
d['mutacje']=[m for m in keep if m['nazwa'] not in have]+new
for m in d['mutacje']:
    c=open(m['plik']).read().count(m['tekst'])
    if c!=1: print('ZŁE',c,m['nazwa'],'|',m['tekst'])
tests={t for m in d['mutacje'] for t in m.get('testy',[])}|set(d['testy']); d['testy']=sorted(tests)
json.dump(d,open(P,'w'),ensure_ascii=False,indent=1); open(P,'a').write('\n')
print(len(d['mutacje']),len(new)); print('usunięte',[m['nazwa'] for m in drop if m['nazwa'] not in have])
