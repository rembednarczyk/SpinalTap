t='packages/sim/test/police-solids.test.ts'; s=open(t).read()
a='''    expect(overAt(north(), 20, post(1.12 + 0.01, 20))).toBeCloseTo(-0.3, 6);
'''
assert a in s
s=s.replace(a,a+'''    expect(overAt(north(), 20, post(1.12 + 0.07, 20))).toBeCloseTo(-0.3, 6);
''')
a='''/** The way of a unit over the link'''
assert a in s
s=s.replace("""toEqual([true, true, true, false]);
  });
});
""","""toEqual([true, true, true, false]);
  });

  it("knows each one 3 m off its face, the thickest too", () => {
    const walls = Object.values(WORLD_BARRIERS).flat().filter((b) => ["wall", "city_wall"].includes(barrierLayout(b.variant).kind));
    const thickest = Math.max(...walls.map((b) => BARRIER_THICKNESS[barrierLayout(b.variant).kind])) / 2;
    expect(thickest).toBeCloseTo(0.45, 6);
    const missed = walls.filter((b) => {
      const off = BARRIER_THICKNESS[barrierLayout(b.variant).kind] / 2 + 2.98;
      return [-off, off].some((d) => !barrierPiecesNear(b.x + d * Math.cos(b.yaw), b.z - d * Math.sin(b.yaw)).some((p) => p.item.x === b.x && p.item.z === b.z));
    });
    expect(missed).toEqual([]);
  });
});
""",1)
s=s.replace('import { describe, expect, it } from "vitest";\n','import { BARRIER_THICKNESS, barrierLayout } from "@seki/core";\nimport { describe, expect, it } from "vitest";\n',1)
s=s.replace('import { barrierPiecesNear } from "../src/content/barrier-index";\n','import { barrierPiecesNear } from "../src/content/barrier-index";\nimport { WORLD_BARRIERS } from "../src/content/world-barriers";\n')
open(t,'w').write(s)
