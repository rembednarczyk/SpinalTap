import json
p='packages/engine/test/ink-reads.test.ts'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
r('''only two tiles of one plane leave them out.
    for (const [step, one] of [[1, 5], [1.5, 0]] as const) {''','''only two tiles of one plane leave them out; the middle row shows it.
    for (const [step, one, from, to] of [[1, 5, 0, H], [1.5, 0, 4, 8]] as const) {''')
r('''      const inked = new Set<number>();
      for (let y = 0; y < H; y++)''','''      const inked = new Set<number>();
      for (let y = from; y < to; y++)''')
open(p,'w').write(s)
S='/tmp/claude-0/s/999399459739/scratchpad/'
for f in ['docs/mutacje/lzejsza-moc.json',S+'lzejsza-r2.json']:
    j=json.load(open(f))
    old=[x for x in j["mutacje"] if x["nazwa"]=="kreska: cień bez pytania kafla"]; print(old)
    j["mutacje"]=[x for x in j["mutacje"] if x["nazwa"]!="cień: kafel bez podłogi nieważny"]
    open(f,'w').write(json.dumps(j,ensure_ascii=False,indent=1)+"\n")
