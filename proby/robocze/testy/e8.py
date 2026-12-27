exec(open('/tmp/claude-0/s/999399459739/scratchpad/testy/e1.py').read().split("# one minute")[0])
f=T+'scene-models-parts.test.ts'
s=open(f).read()
s=s.replace('import { beforeAll, describe,','import { describe,')
i=s.index("  // The models cut into their parts are the test's fixture"); j=s.index('\n  });\n',s.index('  it("stands every part on the paving'))+len('\n  });\n')
s=s[:i]+'''  // The placements in two halves, each a test, read once for the lists' own test after them (all in one took up to 73% of
  // the limit in CI).
  type Worst = Map<string, { hang: number; gap: number; at: string }>;
  const HALVES = [0, 1] as const;
  const read = new Map<number, { worst: Worst; feet: Map<string, number>; placed: number; models: Map<string, ReturnType<typeof modelOf>> }>();
  const half = (from: number) => {
    const known = read.get(from);
    if (known) return known;
    const placed = outdoors().filter((_, k) => k % 2 === from);
    const meshes = modelMeshes(new Set(placed.map(({ i }) => keyOf(i))));
    const models = new Map([...meshes].map(([key, mesh]) => [key, modelOf(key, mesh)]));
    const [worst, feet]: [Worst, Map<string, number>] = [new Map(), new Map()];
    for (const { scene, i } of placed) {
      for (const { name, hang, gap, stands } of standing(i, models.get(keyOf(i))!)) {
        feet.set(name, Math.max(feet.get(name) ?? -Infinity, hang));
        const id = `${scene}/${name}`;
        if (stands || hang <= (worst.get(id)?.hang ?? -Infinity)) continue;
        worst.set(id, { hang, gap, at: `${i.x.toFixed(1)},${i.z.toFixed(1)}` });
      }
    }
    return read.set(from, { worst, feet, placed: placed.length, models }).get(from)!;
  };

  it.each(HALVES)("stands every part on the paving, on a solid or on a part of its model that stands, but the listed ones (every other model from %i)", (from) => {
    const hung = [...half(from).worst]
      .filter(([id, { hang }]) => hang > (PART_DEBT.get(id) ?? -Infinity))
      .map(([id, { hang, gap, at }]) => `${id} at ${at}: its foot ${(hang * 100).toFixed(1)} cm over what is under it, ${(gap * 100).toFixed(0)} cm off a solid`);
    expect(hung).toEqual([]);
  });

  it("lists no part that stands now or no longer hangs past `HANG` anywhere", () => {
    const all = HALVES.map(half);
    const hangs = (name: string) => Math.max(...all.map(({ feet }) => feet.get(name) ?? -Infinity));
    const stale = [...[...PART_DEBT.keys()].filter((id) => !all.some(({ worst }) => worst.has(id))), ...[...HANG_OFF.keys()].filter((n) => !(hangs(n) > HANG))];
    expect(stale).toEqual([]);
    expect(all.reduce((n, { placed }) => n + placed, 0)).toBeGreaterThan(350);
    const models = new Map(all.flatMap((h) => [...h.models]));
    expect([...models.values()].reduce((n, m) => n + m.parts.length, 0)).toBeGreaterThan(2500);
  });
'''+s[j:]
open(f,'w').write(s)
f=T+'contract-variation.test.ts'
s=open(f).read()
i=s.index('  it("the mark\'s trait: a night at the bar", () => {'); j=s.index('\n  });\n',i)+len('\n  });\n')
s=s[:i]+'''  describe("the mark's trait: a night at the bar", () => {
    // Along the deptak from Plac Litewski (ADR-0045): a walk of three minutes, in two tests over one game (in one they took
    // up to 72% of the limit in CI); the second plays the first half itself when it runs alone.
    const setOff = () => {
      const sim = withJob(job({ modifiers: [], security: "standard", trait: "drinker" }), far, 23);
      const mark = byKey(sim, "c3-g0")!;
      const left = () => Math.hypot(mark.position.x - BAR_SPOT.x, mark.position.z - BAR_SPOT.z);
      const start = left();
      run(sim, 90 * SIM_HZ);
      return { sim, mark, start, left };
    };
    let walk: ReturnType<typeof setOff> | undefined;

    it("sets off for it", () => {
      walk = setOff();
      expect(walk.mark.schedule?.def.stops.map((s) => s.label)).toEqual(["posterunek", "bar"]);
      expect(walk.left()).toBeLessThan(walk.start - 30);
    });

    it("stands there after three minutes", () => {
      const { sim, left } = walk ?? setOff();
      run(sim, 90 * SIM_HZ);
      expect(left()).toBeLessThan(1.5);
    });
  });
'''+s[j:]
open(f,'w').write(s)
