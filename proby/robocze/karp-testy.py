import json
T='packages/engine/test/'
def sub(p,pairs):
    t=open(p,encoding='utf8').read()
    for a,b in pairs:
        assert t.count(a)==1,(p,a[:60],t.count(a)); t=t.replace(a,b)
    open(p,'w',encoding='utf8').write(t)
sub(T+'koi-carp-flight.test.ts',[('''    expect(new Set(gaps.map((g) => g.toFixed(2))).size).toBeGreaterThan(100);
  });
''','''    expect(new Set(gaps.map((g) => g.toFixed(2))).size).toBeGreaterThan(100);
    // One and not two: over an hour there are as many waves begun as there are minutes.
    const there = Array.from({ length: 60 * 60 * 5 }, (_, i) => flightAt(i / 5, false) !== null);
    expect(there.filter((on, i) => on && !there[i - 1])).toHaveLength(60);
  });
''')])
sub(T+'koi-carp-hologram.test.ts',[
('''  it("faces outwards once the shader''','''  it("has red patches and fins on its ice, and knows the middle of each of its scales", () => {
    const color = (i: number): string => plan.color.slice(4 * i, 4 * i + 3).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
    const skins = Array.from({ length: COUNT }, (_, i) => i).filter((i) => kind(i) === 0);
    expect(new Set(skins.map(color))).toEqual(new Set(["ff5a2a", "8fe8ff", "ff9a4a"]));
    // The four corners of a scale of its body lie round its middle.
    for (const i of skins.filter((k) => k % 4 === 0).slice(0, 22 * 14)) {
      const mean = [0, 1, 2].map((c) => [0, 1, 2, 3].reduce((s, k) => s + at(i + k)[c]! / 4, 0));
      expect(plan.mid.slice(4 * i, 4 * i + 3)).toEqual(mean.map((v) => near(v, 6)));
    }
  });

  it("faces outwards once the shader'''),
('''    const dark = along[l.indexOf(Math.min(...l))]!;
''','''    const dark = along[l.indexOf(Math.min(...l))]!;
    // One dark line in a step, not two: half a step on it is light.
    expect([strength({ along: 4, far: 10 }), strength({ along: 4.085, far: 10 })]).toEqual([near(0.09), near(0.36)]);
'''),
('''    // The red of its patches and fins is red everywhere.
''','''    // Its coral ends over 0.4 of how far up the skin looks, 0.4 below its flanks: a sixth of it there halfway to the end.
    const ends = [-0.6, -0.5, -0.4, -0.3, -0.2].map((high) => paint({ far: 90, high, over: 0, power: [0.1, 0, 0] })[2]!);
    const share = ends.map((v) => (ends[0]! - v) / (ends[0]! - ends[4]!));
    const blue = (k: number): number => {
      const [c, a] = [1 + (0.42 - 1) * k, 0.1 * 1.9 * 0.61 * 0.775];
      return c * c * a * 1.25 + c * a * 0.12;
    };
    expect(share).toEqual([0, 0.15625, 0.5, 0.84375, 1].map((k) => near((blue(0) - blue(k)) / (blue(0) - blue(1)), 3)));
    // The red of its patches and fins is red everywhere.
'''),
('''  it("is never pale from 50 m on''','''  it("has a weaker edge far away than close by: half as much again as its skin, not nearly thrice", () => {
    const edge = (far: number): number => strength({ far, facing: 0.12, along: 0.1, power: [0.1, 0, 0] }) - strength({ far, facing: 1, along: 0.1, power: [0.1, 0, 0] });
    expect([edge(20), edge(90)]).toEqual([near(0.095, 4), near(0.1 * 1.9 * 0.5, 4)]);
  });

  it("is never pale from 50 m on'''),
])
sub(T+'koi-carp-sculpture.test.ts',[
('''  it("costs under 2000 triangles''','''  it("is plain metal for the fronts' paint: no windows, no plaster and no roof of theirs on it", () => {
    const { uvs2 } = plan.metal.sink;
    expect(uvs2).toHaveLength(2 * plan.metal.sink.vertexCount);
    expect(new Set(uvs2)).toEqual(new Set(plainMeta(0.3)));
  });

  it("costs under 2000 triangles'''),
('''  it("carries the tubes on its fins''','''  it("bends the skin of its tail's root with the fin on it", () => {
    const root = plan.metal.joints.filter((j, i) => j && hex(plan.metal.paint[i]!.c) === PAINT["ink"]).map((j) => j!.sway);
    expect(Math.max(...root)).toBeCloseTo(swayAt(LONG), 6);
    expect(root.length).toBeGreaterThan(50);
  });

  it("carries the tubes on its fins'''),
('''import { planKoiSign }''','''import { plainMeta } from "../src/renderer/mapcity/facade-frame";
import { planKoiSign }'''),
])
sub(T+'koi-carp.test.ts',[
('import { KoiCarp, KoiCarpPlace }','import { LONG, REST } from "../src/renderer/koi-carp/carp-shape";\nimport { KoiCarp, KoiCarpPlace }'),
('neonAt } from','neonAt, waveAt } from'),
('''describe("the hours of the hologram"''','''describe("its meshes", () => {
  it("are made to be written again, white until their first light, and only the metal has the fronts' own marks", () => {
    const { scene, materials } = (worlds.high ??= world("high"));
    last?.dispose();
    last = new KoiCarp(scene, materials, false);
    const [metal, tubes] = [mesh(scene, "koi-carp-metal"), mesh(scene, "koi-carp-tubes")];
    for (const m of [metal, tubes]) expect([m.getVertexBuffer("position")!.isUpdatable(), m.getVertexBuffer("color")!.isUpdatable()]).toEqual([true, true]);
    expect(data(tubes, "color")).toEqual(new Array(4 * tubes.getTotalVertices()).fill(1));
    expect([metal.isVerticesDataPresent("uv2"), tubes.isVerticesDataPresent("uv2")]).toEqual([true, false]);
  });
});

describe("the hours of the hologram"'''),
('''    expect(now.slice(4 * i, 4 * i + 3)).toEqual([[2.1''','''    // Each scale has the wave's light of its own place between the nose and the tail.
    const [nose, tail] = [REST.point(0)[0], REST.point(LONG)[0]];
    const off = Array.from({ length: p.length / 3 }, (_, v) => {
      const k = waveAt(flightAt(LEFT - 1.2, false), (nose - data(c.metal, "position")[3 * v]!) / (nose - tail));
      return k > 0.02 ? Math.abs(now[4 * v]! - still[4 * v]! * (1 + 1.1 * k) - 0.16 * k) : 0;
    });
    expect(Math.max(...off)).toBeLessThan(1e-4);
    expect(now.slice(4 * i, 4 * i + 3)).toEqual([[2.1'''),
('''    expect(apart(data(c.metal, "color"), day)).toBe(0);
  });
''','''    expect(apart(data(c.metal, "color"), day)).toBe(0);
  });

  it("writes the scales' paint for the wave by night, and by day not at all", () => {
    const writes = (daylight: number): number => {
      const c = made();
      c.carp.setDaylight(daylight);
      let n = 0;
      const own = c.metal.updateVerticesData.bind(c.metal);
      c.metal.updateVerticesData = ((kind: string, d: Float32Array) => (kind === "color" && n++, own(kind, d))) as Mesh["updateVerticesData"];
      c.run(-1.2);
      return n;
    };
    expect([writes(0), writes(1)]).toEqual([1, 0]);
  });
'''),
('''    r.despawn(7 as EntityId);
''','''    // Without the look's marks of light its tubes have none: nothing would read it.
    const bare = spawn({ rooms: true });
    expect(bare.materials.cityLook.neons).toBeFalsy();
    expect(mesh(bare.scene, "koi-carp-tubes").material!.pluginManager?.getPlugin("LightMark") ?? null).toBeNull();
    r.despawn(7 as EntityId);
'''),
('''  it("is ice by its head and coral''','''  it("has every number of its shader's text written as the card wants it, with a point", () => {
    const calls = [...KOI_GLOW_GLSL.matchAll(/(?:koiGlowBy|vec3|vec4)\\(([^;]*)\\)/g)].flatMap(([, own]) => [...own!.matchAll(/(?<![\\w.])\\d+(?![\\w.])/g)].map(([n]) => n));
    expect(calls).toEqual([]);
    expect(KOI_GLOW_GLSL).toContain("15.0, 5.0, vec3(1.0, 0.26, 0.2)");
  });

  it("is ice by its head and coral'''),
('''    const log: Record<string, { w: number; x: number }[]> = { a: [], b: [] };
    const m = (k: "a" | "b") => ({ setVector4: (name: string, v: { w: number; x: number }) => void (name === "koiGlowFrom" && log[k]!.push({ ...v })) }) as unknown as ShaderMaterial;
''','''    const log: Record<string, { w: number; x: number }[]> = { a: [], b: [] };
    const ends: number[] = [];
    const m = (k: "a" | "b") => ({ setVector4: (name: string, v: { w: number; x: number }) => void (name === "koiGlowFrom" ? log[k]!.push({ ...v }) : name === "koiGlowTo" && ends.push(v.x)) }) as unknown as ShaderMaterial;
'''),
('''[[[0, 0], [0.7, 1], [0, 1]], [0.7, 0]]);
''','''[[[0, 0], [0.7, 1], [0, 1]], [0.7, 0]]);
    expect(ends).toEqual([0, 4, 4, 4, 4]);
'''),
('''    const facade = c.materials.get("facade") as unknown as { _vectors4: Record<string, { w: number }> };
''','''    const facade = c.materials.get("facade") as unknown as { _vectors4: Record<string, { w: number }> };
    // A program with the neons' light and without the carp's is told nothing of it.
    const other = world("high", { ...FULL!, rooms: false }).materials.get("facade") as unknown as typeof facade;
    expect([other._vectors4["neonAt"] !== undefined, other._vectors4["koiGlowFrom"]]).toEqual([true, undefined]);
'''),
])
