import json
p='packages/engine/test/ink-reads.test.ts'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
r('''  const normal = [0.6, 0, -0.8];
''','''  /** The last column faces another way: a corner in the last tile. */
  const normal = (x: number) => (x < W - 1 ? [0.6, 0, -0.8] : [-0.8, 0, -0.6]);
  /** As `decodeNormal` reads it. */
  const decoded = (n: readonly number[]) => n.map((c) => (c + 1e-5) / Math.hypot(...n.map((v) => v + 1e-5)));
''')
r("at: () => normal, linear","at: normal, linear")
r("[under, alpha, normal, depth","[under, alpha, decoded(normal(x)), depth")
open(p,'w').write(s)
p='packages/app/test/city-cost-start.test.ts'; s=open(p).read()
r('''    // The short windows of the card's run: with eight loadings of 14 s it is over within five minutes.
    expect(took).toBeGreaterThan(POWER_RUN.length * (CARD_TIMES.settle + CARD_TIMES.measure));
    expect(took + 8 * 14_000).toBeLessThan(310_000);
''','''    // The short windows of the card's run, each phase half a second over at most.
    expect(took).toBeGreaterThan(POWER_RUN.length * (CARD_TIMES.settle + CARD_TIMES.measure));
    expect(took).toBeLessThan(POWER_RUN.length * (CARD_TIMES.settle + CARD_TIMES.measure + 2 * 520));
''')
open(p,'w').write(s)
IR="packages/engine/test/ink-reads.test.ts"; LA="packages/engine/src/npr/line-art.ts"
call="paintedInk(shaded, base.a, normalAt(vUV), d, reach.x)"
def m(n,f,a,b,t): return {"nazwa":n,"plik":f,"tekst":a,"zamiana":b,"oczekiwanie":"pada","testy":[t]}
new=[
 m("kreska: pyta zły kafel",LA,"reach = reachHere(texel);","reach = reachHere(texel * 2.0);",IR),
 m("kreska: kafel bez podłogi zamiast płaskiego",LA,call,call.replace("reach.x","reach.y * 9.0"),IR),
 m("kreska: każdy kafel płaski",LA,call,call.replace("reach.x","9.0"),IR),
 m("kreska: nie pyta kafla",LA,"reach = reachHere(texel);","",IR),
 m("kreska: normalna sąsiedniego piksela",LA,call,call.replace("normalAt(vUV)","normalAt(vUV + texel)"),IR),
 m("kreska: na scenie bez cienia",LA,call,call.replace("shaded","base.rgb"),IR),
 m("kreska: znak postaci i światła nieważny",LA,call,call.replace("base.a","1.0"),IR),
 m("cień: kafel bez podłogi nieważny",LA,"if (reach.y > 0.0) return 0.0;","",IR),
 m("cień: kafel płaski zamiast bez podłogi",LA,"if (reach.y > 0.0) return 0.0;","if (reach.x > 0.0) return 0.0;",IR),
 m("kreska: pierścienie średniej ręki zamiast najcięższej","packages/engine/src/npr/painted-ink.ts","inkWeight(d, 1.0)","inkWeight(d, 0.5)","packages/engine/test/painted-ink.test.ts"),
 m("koszt=moc: długie okna","packages/app/src/city-cost.ts",'params.run === "card" || params.run === "power" ? CARD_TIMES','params.run === "card" ? CARD_TIMES',"packages/app/test/city-cost-start.test.ts"),
]
p='docs/mutacje/lzejsza-moc.json'; raw=open(p).read(); j=json.loads(raw)
print([x["nazwa"] for x in j["mutacje"] if x["plik"]==LA])
j["mutacje"]+=new
open(p,'w').write(json.dumps(j,ensure_ascii=False,indent=1)+"\n")
json.dump({**j,"mutacje":new},open('/tmp/claude-0/s/999399459739/scratchpad/lzejsza-r2.json','w'),ensure_ascii=False,indent=1)
