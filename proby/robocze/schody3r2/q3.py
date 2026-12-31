p='docs/mutacje/schody-zbocza.json'
s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
r('if (d <= FLAT || (t >= 0 && t <= len)) under','if (d <= FLAT || (t >= 0 && t <= len && !near')
r('"zamiana": "under", "oczekiwanie"','"zamiana": "if (true || (!near", "oczekiwanie"')
r('Math.min(onAxis(s, len, t), h + fill(s, len, t))','Math.min(onAxis(s, len, held), h + fill(s, len, t))')
r('"zamiana": "onAxis(s, len, t)"','"zamiana": "onAxis(s, len, held)"')
last='"zamiana": "0, 0", "oczekiwanie": "pada" }\n'
B='packages/sim/src/content/lublin/step-bands.ts'
new=[
("zakręt: bieg nie dziedziczy gruntu sąsiada",B,"(q === s ? more : more + besideBend(l, laidOf(q), x, z))","more"),
("ostry zakręt: sąsiad liczy się i poza swoim pasem",B,"return back && off > q.half ? 0 :","return"),
("grunt nad krawędzią tarasu bez łagodzenia",B,"if (to - from > 1e-6) soften(","if (to - from > 1e6) soften("),
("płot stoi w wykopie schodów","packages/sim/src/content/world-barriers.ts","edge && nearBreakline(x, z), terraceY)","edge && nearBreakline(x, z))"),
("latarnia na samym końcu muru","packages/sim/src/content/lamp-hosts.ts","nearestOn(s, item.x, item.z, s.ends)","nearestOn(s, item.x, item.z)"),
("drobne komórki zawsze w najmniejszych częściach","packages/engine/src/renderer/mapcity/terrain-fine.ts","if (side % 2 === 1 || flat())","if (side % 2 === 1)"),
]
import json
s=s.replace(last,last.rstrip('\n')+''.join(',\n    { '+', '.join(json.dumps(k)+': '+json.dumps(v,ensure_ascii=False) for k,v in zip(("nazwa","plik","tekst","zamiana","oczekiwanie"),n+("pada",)))+' }' for n in new)+'\n')
j=json.loads(s)
for t in ["packages/sim/test/flight-bends-walk.test.ts","packages/sim/test/barriers-by-steps.test.ts","packages/sim/test/lamp-hosts-ends.test.ts"]:
    if t not in j['testy']: s=s.replace('"testy": [','"testy": ["'+t+'", ',1)
j=json.loads(s)
for m in j['mutacje']:
    n=open(m['plik']).read().count(m['tekst'])
    if n!=1: print('ILE',n,m['nazwa'])
open(p,'w').write(s)
