import json,sys
R=sys.argv[1]+'/'
P='packages/engine/src/'
T='packages/engine/test/wet-'
al=[T+x+'.test.ts' for x in('mirror','trace','mix','ground','light','sources','wiring')]
L=[]
def m(n,f,a,b):
    s=open(R+P+f).read(); c=s.count(a)
    if c!=1: print('!!',n,c)
    L.append(dict(nazwa=n,plik=P+f,tekst=a,zamiana=b,oczekiwanie='pada',testy=al))
W='npr/wet-mirror.ts'
m('znak wody przed znakiem farby','npr/toon-shader.ts','${PAINT_MARKS_GLSL}${WET_MARK_GLSL}}','${WET_MARK_GLSL}${PAINT_MARKS_GLSL}}')
m('szyld pod ulicą oddaje światło','renderer/prop-views.ts','if (prop.light && !buried) this.giveLight(name, view, prop.light, at);','if (prop.light) this.giveLight(name, view, prop.light, at);')
m('szyld zakopany po terenie: deska zostaje','renderer/prop-views.ts','if (buried) this.forgetLight(u.name);','if (buried) this.deps.materials.neon.field?.give(u.name, []);')
m('szyld zakopany po terenie: światło zostaje','renderer/prop-views.ts','if (buried) this.forgetLight(u.name);','if (buried) this.deps.materials.wet.givePanes(u.name, []);')
m('szyba telefonu: barwa nieliniowa','renderer/mapcity/neon-sources.ts','nx: w.nx, nz: w.nz, color: linear(light), seed: i % 97 }','nx: w.nx, nz: w.nz, color: light, seed: i % 97 }')
m('dwa otwory drzwi na siebie','renderer/mapcity/neon-sources.ts','u = Math.max(u, o.u1);','u = o.u1;')
m('telefon: błona wody zgubiona',W,'  standing = wetFilm(p.xz, standing);\n','')
m('telefon: nierówność w dali x3',W,'standing) / (1.0 + dist * 0.035);','standing) / (1.0 + dist * 0.105);')
m('telefon: nierówność w dali x0,5',W,'standing) / (1.0 + dist * 0.035);','standing) / (1.0 + dist * 0.0175);')
m('telefon: kamień pod odbiciem bez ściemnienia',W,'(1.0 - ${f(L.under * 0.7)} * share) + mirrored','(1.0 - 0.0 * share) + mirrored')
m('telefon: latarnia: szerokość w dali x3',W,'0.12 + 0.02 * dist + 0.1 * roll','0.12 + 0.06 * dist + 0.1 * roll')
m('telefon: promień w dół',W,'''vec3 r = reflect(-v, normalize(vec3(lean.x, 1.0, lean.y)));
  r.y = max(r.y, 0.01);''','''vec3 r = reflect(-v, normalize(vec3(lean.x, 1.0, lean.y)));''')
m('front ucięty: miejsce bez drugiego przybliżenia',W,'    leaves.x = onPicture(at + rv * on).x;\n','')
m('marsz: kadr z boku urwany o 10%',W,'u.x < -0.02 || u.x > 1.02','u.x < 0.1 || u.x > 0.9')
m('marsz: dół kadru jak środek',W,'vec2(min(uv.x, 1.0 - uv.x), uv.y));','vec2(min(uv.x, 1.0 - uv.x), 1.0));')
m('siatka: czytana bez kwadratu',W,'l *= l * ${f(F.most)}; sum += l.rgb','l *= ${f(F.most)}; sum += l.rgb')
m('fuga liczona z pełnego obrazu',W,'dot(wetUnpack(texture2D(smallSampler, vUV).rgb), vec3(1.0))','dot(stone, vec3(1.0))')
m('nowy materiał gruntu bez smug latarń','npr/toon-wet-ground.ts','    this.applyStreaks(m);\n    if (m.options','    if (m.options')
m('siatka przebiegu: mgła zamiast ścian','npr/toon-neon.ts','return field && this.gl ? (this.texture ??= this.made("neon-field", field.data, field.cells, field.high)) : null;','return field && this.gl ? (this.texture ??= this.made("neon-field", field.mist, field.cells, field.high)) : null;')
json.dump(dict(opis='v2-mokro: mutacje weryfikatora P1c',testy=al,mutacje=L),open(R+'docs/mutacje/v2-mokro.json','w'),ensure_ascii=False,indent=1)
print(len(L))
