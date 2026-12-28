import json
def ed(f,ps):
    s=open(f).read()
    for a,b in ps:
        assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
    open(f,'w').write(s)
ed('packages/ui/src/menus/use-screen-nav.ts',[(''' however their lines lie. A part without a box of its own is its element.
''',''' however their lines lie.
'''),('''  const [p, q] = [[a, b], [b, a]].map(([el, other]) => {
    const box = partOf(el!, other!).getBoundingClientRect();
    return box.width > 0 ? box : el!.getBoundingClientRect();
  }) as [DOMRect, DOMRect];
''','''  const [p, q] = [partOf(a, b).getBoundingClientRect(), partOf(b, a).getBoundingClientRect()];
''')])
ed('packages/ui/test/pad-rows.test.tsx',[('''    const { go } = layOut(`<div><div>${buttons("line", "next")}</div>${buttons("back")}</div>`, {''','''    const { region, go } = layOut(`<div><div id="list">${buttons("line", "next")}</div>${buttons("back")}</div>`, {'''),
('''    expect(go("line", "down")).toBe("next");''','''    put(region.querySelector("#list")!, [124, 40, 544, 292]);
    expect(go("line", "down")).toBe("next");''')])
f='docs/mutacje/okna-pad-klawiatura.json'; d=json.load(open(f)); m=d['mutacje']
m[:]=[x for x in m if x['nazwa']!="G-2048: część bez własnego miejsca"]
x=next(x for x in m if x['nazwa'].startswith("G-2048: obok siebie tylko")); x['tekst']="[partOf(a, b).getBoundingClientRect(), partOf(b, a).getBoundingClientRect()]"; x['zamiana']="[a.getBoundingClientRect(), b.getBoundingClientRect()]"
json.dump(d,open(f,'w'),ensure_ascii=False,indent=2); open(f,'a').write("\n")
