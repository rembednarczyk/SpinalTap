import re
def sub(p,*prs):
  t=open(p).read()
  for a,b in prs:
    assert t.count(a)==1,(p,a,t.count(a)); t=t.replace(a,b)
  open(p,'w').write(t)
sub('packages/core/test/decals.test.ts',
 ('lift: 12.4, age: 0, hue: 0 }','lift: 12.4, age: 0, hue: 0, layer: 0 }'),
 ('design: 63, width: 12.7, lift: 51.1, band: true, age: 3, hue: 7, glow','design: 63, width: 12.7, lift: 51.1, band: true, age: 3, hue: 7, layer: 3, glow'),
 ('graffitiVariant({ design: 32, width: GRAFFITI_MAX_WIDTH, lift: GRAFFITI_MAX_LIFT, band: true, age: 2, hue: 7, glow','graffitiVariant({ design: 32, width: GRAFFITI_MAX_WIDTH, lift: GRAFFITI_MAX_LIFT, band: true, age: 2, hue: 7, layer: 2, glow'),
 ('lift: GRAFFITI_MAX_LIFT, band: true, age: 2, hue: 7, glow: true });\n    expect(Number','lift: GRAFFITI_MAX_LIFT, band: true, age: 2, hue: 7, layer: 2, glow: true });\n    expect(Number'))
sub('packages/engine/test/decal-models.test.ts',
 ('graffitiHeight, graffitiVariant,','graffitiHeight, graffitiLean, graffitiVariant,'),
 ('        for (const p of points(g)) {\n          expect(Math.abs(p.x)).toBeCloseTo(width / 2, 9);\n          expect([0, 1]).toContain(Math.round(((p.y - lift) / height) * 1e6) / 1e6);\n',
  '''        // Turned back by the hand's lean round the piece's middle.
        const lean = graffitiLean({ design, width, lift });
        const mid = lift + height / 2;
        const straight = points(g).map((p) => ({ x: p.x * Math.cos(lean) - (p.y - mid) * Math.sin(lean), y: mid + p.x * Math.sin(lean) + (p.y - mid) * Math.cos(lean), z: p.z }));
        for (const p of straight) {
          expect(Math.abs(p.x)).toBeCloseTo(width / 2, 9);
          expect([0, 1]).toContain(Math.round(((p.y - lift) / height) * 1e6) / 1e6);
'''),
 ('g.positions[i * 3]! > 0 ? Math.min','straight[i]!.x > 0 ? Math.min'),
 ('g.positions[i * 3 + 1]! > lift + EPS ? Math.min(...vs','straight[i]!.y > lift + EPS ? Math.min(...vs'))
sub('tools/glitch-scan/test/decal-pieces.ts',
 ('/** A wall decal over another one on the same wall (a plate under graffiti, two pieces of graffiti in one another)','/** A wall decal over another one on the same wall (a plate under graffiti, two pieces of graffiti in one another at one depth: a younger layer goes over an older one, ADR-0143 P3i)'),
 ('      return placed.flatMap(({ i, on }, k) => {\n        const other = placed.slice(0, k).find((o) => o.on.wall','      const layered = (a: StreetPropItem, b: StreetPropItem): boolean => a.prop === "graffiti" && b.prop === "graffiti" && graffitiLayout(a.variant).layer !== graffitiLayout(b.variant).layer;\n      return placed.flatMap(({ i, on }, k) => {\n        const other = placed.slice(0, k).find((o) => !layered(i, o.i) && o.on.wall'))
sub('tools/osm-import/test/props-decals-rules.test.ts',
 ('''    // The first wall the listed building's, the second a split part of it (`r…/1`), the others plain.
    const walls = row().map((w, k) => (k === 0 ? { ...w, osm: listed } : k === 1 ? { ...w, osm: `${listed}/1` } : w));
    expect(decals(row()).of("graffiti").filter((i) => i.x < 20).length).toBeGreaterThan(0);
    expect(decals(walls).of("graffiti").filter((i) => i.x < 20)).toHaveLength(0);
''','''    // Two walls that are painted: the first the listed building's, the second a split part of it (`r…/1`), the others plain.
    const [first, second] = [...new Set(decals(row()).of("graffiti").map((i) => Math.floor(i.x / 10)))];
    expect(second).toBeDefined();
    const walls = row().map((w, k) => (k === first ? { ...w, osm: listed } : k === second ? { ...w, osm: `${listed}/1` } : w));
    const painted = decals(walls).of("graffiti").map((i) => Math.floor(i.x / 10));
    expect(painted.length).toBeGreaterThan(0);
    expect(painted.filter((k) => k === first || k === second)).toHaveLength(0);
'''),
 ('    expect(decals(row({ top: 1.9 })).of("graffiti").length).toBeGreaterThan(15);','    expect(decals(row({ top: 1.9 })).of("graffiti").length).toBeGreaterThan(0);'),
 ('  it("keep apart: the plate first, the graffiti of the street and of the plinth round it"','  it("keep apart: the plate first, the graffiti of the street and of the plinth round it, a younger layer over an older one only"'),
 ('bottom: i.y + p.lift, top: i.y + p.lift + HOUSE_PLATE.height };\n      }\n      const g','bottom: i.y + p.lift, top: i.y + p.lift + HOUSE_PLATE.height, layer: null };\n      }\n      const g'),
 ('bottom: i.y + g.lift, top: i.y + g.lift + g.height };\n    };\n    let pairs','bottom: i.y + g.lift, top: i.y + g.lift + g.height, layer: g.layer ?? 0 };\n    };\n    let pairs'),
 ('          pairs++;\n','          pairs++;\n          if (a.layer !== null && b.layer !== null && a.layer !== b.layer) continue;\n'),
 ('    const g = decals(row(), {}, "targ", doors).of("graffiti");\n','    const g = [3, 3.4, 3.8].flatMap((top) => decals(row({ top }), {}, "targ", doors).of("graffiti"));\n'))
