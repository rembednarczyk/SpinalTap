exec(open('/tmp/claude-0/s/999399459739/scratchpad/testy/e1.py').read().split("# one minute")[0])
f=T+'baked-terrain.test.ts'
sub(f,'import { afterAll, describe,','import { afterAll, beforeAll, describe,')
sub(f,'''  it("is the table the content round the barriers gives", () => {
    const rows = MAP_CHUNKS.filter((c) => (c.barriers ?? []).length > 0).map((c) => `  ${JSON.stringify(c.id)}: [${c.barriers!.map((b) => `[${barrierCuts(b).join(", ")}]`).join(", ")}],`);
''','''  // The city's bake is the table's fixture (G-2118: in the test it took up to 60% of the limit in CI).
  let baked: Map<string, number[][]>;
  beforeAll(() => {
    baked = new Map(MAP_CHUNKS.filter((c) => (c.barriers ?? []).length > 0).map((c) => [c.id, c.barriers!.map(barrierCuts)]));
  }, 60_000);

  it("is the table the content round the barriers gives", () => {
    const rows = [...baked].map(([id, cuts]) => `  ${JSON.stringify(id)}: [${cuts.map((b) => `[${b.join(", ")}]`).join(", ")}],`);
''')
s=open(f).read()
i=s.index('  it("bakes from the content alone, not from the table it writes", async () => {'); j=s.index('\n  });\n',i)+len('\n  });\n')
s=s[:i]+'''  describe("bakes from the content alone, not from the table it writes", () => {
    // The content loaded anew over a table with every cut moved a sample on, once for the tests below.
    let fresh: typeof WorldBarriers;
    let chunks: typeof MAP_CHUNKS;
    beforeAll(async () => {
      const moved = Object.fromEntries(Object.entries(BARRIER_CUTS).map(([id, rows]) => [id, rows.map(([n, ...at]) => [n!, ...at.map((k) => k + 1)])]));
      vi.doMock("../src/content/lublin/barrier-cuts.generated", () => ({ BARRIER_CUTS: moved }));
      vi.resetModules();
      fresh = (await import("../src/content/world-barriers")) as typeof WorldBarriers;
      chunks = ((await import("../src/content/lublin/sites")) as { MAP_CHUNKS: typeof MAP_CHUNKS }).MAP_CHUNKS;
    }, 60_000);
    afterAll(() => {
      vi.doUnmock("../src/content/lublin/barrier-cuts.generated");
      vi.resetModules();
    });

    // Every other chunk a test (G-2118: the whole city in one took up to 64% of the limit in CI).
    it.each([0, 1])("every other chunk of the map from chunk %i", (from) => {
      const mine = <T,>(all: readonly T[]) => all.filter((_, i) => i % 2 === from);
      expect(chunks.length).toBe(MAP_CHUNKS.length);
      expect(mine(chunks).map((c) => (c.barriers ?? []).map(fresh.barrierCuts))).toEqual(mine(MAP_CHUNKS).map((c) => (c.barriers ?? []).map((b) => [...BARRIER_CUTS[c.id]![c.barriers!.indexOf(b)]!])));
    });

    it("the game over the moved table lays other pieces: the table is what the barriers stand by", () => {
      const [id] = Object.entries(BARRIER_CUTS).find(([, rows]) => rows.some((r) => r.length > 1))!;
      expect(JSON.stringify(fresh.WORLD_BARRIERS[id])).not.toBe(JSON.stringify(WORLD_BARRIERS[id]));
    });
  });
'''+s[j:]
open(f,'w').write(s)
f=T+'places-ghosts.test.ts'
sub(f,'''    it(`loads ${path} over ghosts, reads its places as the whole city once their tiles come in, and names a chunk read before`, async () => {
      const city = valuesOf((await import(/* @vite-ignore */ `../src/content/${path}`)) as Record<string, unknown>);
''','''    const cityOf = async () => valuesOf((await import(/* @vite-ignore */ `../src/content/${path}`)) as Record<string, unknown>);

    it(`loads ${path} over ghosts, and reads its places as the whole city once their tiles come in`, async () => {
      const city = await cityOf();
''')
sub(f,'''      expect(valuesOf(m) === city, path).toBe(true);
      if (path === "lublin/places") return;
''','''      expect(valuesOf(m) === city, path).toBe(true);
    });

    if (path === "lublin/places") continue;
    it(`names a chunk of ${path} read before its tile came in, and reads the city's once it does`, async () => {
      const city = await cityOf();
''')
f=T+'w3-sabotage.test.ts'
s=open(f).read()
i=s.index('  it("the hall\'s patrol walks its loop by the clock, and after a save'); j=s.index('\n  });\n',i)+len('\n  });\n')
s=s[:i]+'''  describe("the hall's patrol", () => {
    const patrolIn = (s: Simulation, c: ReturnType<typeof accept>) => crew(s, c).find((g) => g.ai?.route?.points === W3_PATROL_HALL)!;
    const offRoute = (s: Simulation, c: ReturnType<typeof accept>) => {
      const p = patrolIn(s, c);
      const pose = routePose(p.ai!.route!, s.tick / SIM_HZ);
      return Math.hypot(p.position.x - pose.position.x, p.position.z - pose.position.z);
    };
    /** The job taken, the player outside, its first 30 s walked. */
    const walked = () => {
      const sim = Simulation.create({ seed: 3 });
      const c = accept(sim);
      outside(sim);
      sim.step();
      // Out of the zone without the virus nothing ends; the hall stays streamed from the strip.
      const start = { ...patrolIn(sim, c).position };
      run(sim, 30 * SIM_HZ);
      return { sim, c, start };
    };
    /** Ten seconds on, mid-walk to a door, saved and loaded beside the game that plays on. */
    const saved = (from: ReturnType<typeof walked>) => {
      const { sim, c } = from;
      run(sim, 10 * SIM_HZ);
      expect(routePose(patrolIn(sim, c).ai!.route!, sim.tick / SIM_HZ)).toMatchObject({ stop: 1, arrived: false });
      return { sim, c, restored: reload(sim), played: 0 };
    };
    // One game over the tests, each playing it on from where the last left it, or from the start on its own (the whole in
    // one took up to 72% of the limit in CI).
    let first: ReturnType<typeof walked> | undefined;
    let pair: ReturnType<typeof saved> | undefined;

    it("walks its loop by the clock", () => {
      const { sim, c, start } = (first = walked());
      expect(Math.hypot(patrolIn(sim, c).position.x - start.x, patrolIn(sim, c).position.z - start.z)).toBeGreaterThan(5);
      expect(offRoute(sim, c)).toBeLessThan(1.5);
    });

    it.each([25, 50])("after a save mid-walk to a door stands where it would have %i s on", (seconds) => {
      pair ??= saved(first ?? walked());
      const { sim, c, restored } = pair;
      for (const s of [sim, restored]) run(s, (seconds - pair.played) * SIM_HZ);
      pair.played = seconds;
      const a = patrolIn(sim, c).position;
      const b = patrolIn(restored, c).position;
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
      expect(offRoute(restored, c)).toBeLessThan(1.5);
      expect(hash(restored)).toBe(hash(sim));
    });
  });
'''+s[j:]
open(f,'w').write(s)
f='packages/engine/test/model-kurosawa.test.ts'
s=open(f).read()
s=s.replace('import { afterEach, describe,','import { afterEach, beforeAll, describe,')
s=s.replace('''  it("is a VRoid M00 figure with his own face and hair, not Kaito's, in the game's cast", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const views = viewsOn(scene);
    views.setCharacterModels(GAME);
    views.spawn(2, { kind: "npc", preset: "fixer", cast: "kaito" }, STAND);
    views.spawn(3, { kind: "npc", preset: "fixer", cast: "kurosawa" }, STAND);
    await settled(views);
''','''  // Kaito and he dressed from the game's files, once for the two tests that look at them (their files' first load took the
  // first one up to 62% of the limit in CI).
  let scene: Scene;
  let views: CharacterViews;
  beforeAll(async () => {
    serveModels();
    scene = new Scene(new NullEngine());
    views = viewsOn(scene);
    views.setCharacterModels(GAME);
    views.spawn(2, { kind: "npc", preset: "fixer", cast: "kaito" }, STAND);
    views.spawn(3, { kind: "npc", preset: "fixer", cast: "kurosawa" }, STAND);
    await settled(views);
    vi.unstubAllGlobals();
  }, 60_000);

  it("is a VRoid M00 figure with his own face and hair, not Kaito's, in the game's cast", () => {
''',1)
a='''a draw call and an outline each", async () => {
    serveModels();
    const scene = new Scene(new NullEngine());
    const views = viewsOn(scene);
    views.setCharacterModels(GAME);
    views.spawn(2, { kind: "npc", preset: "fixer", cast: "kaito" }, STAND);
    views.spawn(3, { kind: "npc", preset: "fixer", cast: "kurosawa" }, STAND);
    await settled(views);
'''
assert s.count(a)==1
s=s.replace(a,'a draw call and an outline each", () => {\n')
open(f,'w').write(s)
