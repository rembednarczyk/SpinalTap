p='packages/engine/test/steps-run.test.ts'
s=open(p).read()
old='''    expect(foot(0)).toEqual([0, 0, 2.1, 2.1]);
'''
new='''    // Along z too.
    for (const on of [ground, (z: number) => 2.1 - ground(z)]) {
      const sink = new MeshSink();
      planSteps(sink, strip(0, 1.5).map(({ x, z }) => ({ x: z, z: x })), (x, z) => on(z) - (x > 1 ? 0.6 : 0), never, undefined, { a: run.a, b: { x: 0, z: 6 } });
      const faces = Array.from({ length: sink.vertexCount }, (_, i) => i).flatMap((i) => (sink.uvs2[i * 2] === STEP_LOOK.code.cheek && Math.abs(sink.normals[i * 3 + 2]!) > 0.99 ? [`${sink.positions[i * 3 + 2]!.toFixed(0)} ${Math.sign(sink.normals[i * 3 + 2]!)}`] : []));
      expect([...new Set(faces)].sort()).toEqual(["0 -1", "6 1"]);
    }
'''+old
assert s.count(old)==1
s=s.replace(old,new)
open(p,'w').write(s)
p='packages/sim/test/step-landings.test.ts'
s=open(p).read()
s=s.replace('bendGround, runHeight } from','bendGround, outerCorner, runHeight } from')
s=s.replace('import { MAX_WALK_SLOPE } from "../src/world/ground";','import { groundY } from "../src/content/lublin/terrain";\nimport { MAX_WALK_SLOPE } from "../src/world/ground";')
old='''describe("a run's ground between its bends (G-2278)", () => {
'''
new='''describe("the outer corner of a landing (G-2278)", () => {
  const corner = (...p: Parameters<typeof way>) => outerCorner(...(way(...p) as [StepRun, StepRun]));

  it("fills the notch between two flights' square ends, on the outer side whichever way they turn", () => {
    expect(corner([0, 0], [8, 0], [8, 8])).toEqual([{ x: 8, z: 0 }, { x: 8, z: -1.5 }, { x: 9.5, z: -1.5 }, { x: 9.5, z: 0 }]);
    expect(corner([0, 0], [8, 0], [8, -8])).toEqual([{ x: 8, z: 0 }, { x: 8, z: 1.5 }, { x: 9.5, z: 1.5 }, { x: 9.5, z: 0 }]);
    expect(corner([0, 0], [0, 8], [8, 8])).toEqual([{ x: 0, z: 8 }, { x: -1.5, z: 8 }, { x: -1.5, z: 9.5 }, { x: 0, z: 9.5 }]);
    // As far out as the narrower of the two.
    const [p, q] = way([0, 0], [8, 0], [8, 8]) as [StepRun, StepRun];
    for (const pair of [[p, { ...q, half: 2 }], [{ ...p, half: 2 }, q]] as const) expect(outerCorner(...pair)![1]).toEqual({ x: 8, z: -1.5 });
  });

  /** Two flights that turn by `deg`, and how far their corner sticks out of the bend, over half their width. */
  const turned = (deg: number) => corner([0, 0], [8, 0], [8 + 8 * Math.cos((deg * Math.PI) / 180), 8 * Math.sin((deg * Math.PI) / 180)]);
  const out = (deg: number) => { const c = turned(deg)![2]!; return Math.hypot(c.x - 8, c.z) / 1.5; };

  it("is where their sides meet, no farther out than 1.6 of half their width, and none where they go on nearly straight", () => {
    expect(turned(11)).toBeNull();
    expect(turned(12)).not.toBeNull();
    expect(out(100)).toBeCloseTo(1 / Math.cos((50 * Math.PI) / 180), 2);
    expect([out(104), out(120)]).toEqual([expect.closeTo(1.6, 2), expect.closeTo(1.6, 2)]);
  });
});

describe("the ground by the bends of the map's flights (G-2278)", () => {
  /** The steepest half a metre of the ground walked along the way through `p`, `v` m off its line. */
  const steepest = (p: readonly (readonly [number, number])[], v: number): number => {
    const runs = way(...p).map(({ a, b }) => ({ a, b, l: Math.hypot(b.x - a.x, b.z - a.z) }));
    const dirs = runs.map(({ a, b, l }) => [(b.x - a.x) / l, (b.z - a.z) / l] as const);
    const off = p.map(([x, z], i) => {
      const [m, n] = [dirs[Math.max(0, i - 1)]!, dirs[Math.min(dirs.length - 1, i)]!];
      const [nx, nz] = [-(m[1] + n[1]), m[0] + n[0]];
      const l = Math.hypot(nx, nz);
      const c = Math.max(0.5, (nz * n[0] - nx * n[1]) / l);
      return [x + (nx / l) * (v / c), z + (nz / l) * (v / c)] as const;
    });
    return Math.max(...way(...off).flatMap(({ a, b }) => {
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      const y = (t: number) => groundY(a.x + ((b.x - a.x) * t) / l, a.z + ((b.z - a.z) * t) / l);
      return Array.from({ length: Math.max(1, Math.floor((l - 0.5) / 0.1) + 1) }, (_, i) => Math.abs(y(Math.min(l, i * 0.1 + 0.5)) - y(i * 0.1)) / 0.5);
    }));
  };

  it("lets a walker round the bends of w294098693 on every line across it, where half of it stopped them at a ledge", () => {
    const lines = Array.from({ length: 14 }, (_, i) => +(-1.3 + i * 0.2).toFixed(1));
    const got = lines.map((v) => [v, +steepest([[730.801, 155.009], [734.243, 148.456], [735.821, 143.238], [738.998, 141.736]], v).toFixed(2)]);
    expect(got.filter(([, s]) => s! >= MAX_WALK_SLOPE)).toEqual([]);
  });
});

'''+old
assert s.count(old)==1
s=s.replace(old,new)
open(p,'w').write(s)
