exec(open('/tmp/claude-0/s/999399459739/scratchpad/testy/e1.py').read().split("# one minute")[0])
f=T+'street-content-tiles.test.ts'
s=open(f).read()
i=s.index('  it("answers from the cells near a place as from the whole map\'s lists", () => {'); j=s.index('\n  });\n',i)+len('\n  });\n')
b='''  describe("answers from the cells near a place as from the whole map's lists", () => {
    // The references: each function over the whole map's list, in its order, as before B3b2. Read once for the tests below
    // (one test asked all of them of the whole lattice and took up to 87% of the limit in CI).
    const listed = () => {
      const kerbs = MAP_CHUNKS.flatMap((c) => KERB_PARKS_LISTED.own(c));
      return {
        strips: kerbs.filter((p) => p.kind === "lane" || p.kind === "street_side").map(stripOf),
        ways: MAP_CHUNKS.flatMap((c) => keptWaysOf(c)),
        rings: kerbs.map(kerbRingOf),
      };
    };
    let kept: ReturnType<typeof listed> | undefined;
    const whole = () => (kept ??= listed());
    /** A lattice of points 4.1 m apart over the whole map, 1.1 m past every chunk's bounds. */
    const lattice = (at: (x: number, z: number) => void): void => {
      for (const { bounds: b } of MAP_CHUNKS) for (let x = b.minX - 1.1; x <= b.maxX + 1.1; x += 4.1) for (let z = b.minZ - 1.1; z <= b.maxZ + 1.1; z += 4.1) at(x, z);
    };
    /** At (x, z) both functions of the kerb strips give what the whole list gives. */
    const strip = (x: number, z: number): { on: boolean; pushed: boolean } => {
      const { strips } = whole();
      const on = onKerbParkAmong(x, z, strips);
      if (onKerbPark(x, z) !== on) expect(onKerbPark(x, z), `${x},${z}`).toBe(on);
      const loop: [number, number][] = [[x, z], [x + 0.3, z + 0.1], [x, z + 0.3]];
      const want = offKerbParks(loop, (p) => pushOffAmong(p, strips));
      expect(offKerbParks(loop), `${x},${z}`).toEqual(want);
      return { on, pushed: want[0]![0] !== x || want[0]![1] !== z };
    };

    it("the kerb strips, over the whole map", () => {
      let [onStrip, pushed] = [0, 0];
      lattice((x, z) => {
        const at = strip(x, z);
        if (at.on) onStrip++;
        if (at.pushed) pushed++;
      });
      // The lattice meets the strips and pushes points off them.
      expect([onStrip > 100, pushed > 100]).toEqual([true, true]);
    });

    it("the kept ways, over the whole map", () => {
      const { ways } = whole();
      let byWay = 0;
      lattice((x, z) => {
        const yaw = (x * 7 + z * 13) % 6.28;
        const clear = clearOfWaysAmong(x, z, yaw, "delivery", ways);
        if (!clear) byWay++;
        if (clearOfKeptWays(x, z, yaw, "delivery") !== clear) expect(clearOfKeptWays(x, z, yaw, "delivery"), `${x},${z}`).toBe(clear);
      });
      // It stands cars across the ways.
      expect(byWay).toBeGreaterThan(1000);
    });

    it("the kerb strips round their corners, and the roads' shift by the parking", () => {
      const { strips, rings } = whole();
      // Out to its reach: the points a cell finds the strip for by its margin, not its outline.
      for (const s of strips) for (const [vx, vz] of s.ring) for (const d of [0.5, 0.95, 1.5, 1.95]) for (const [x, z] of [[vx + d, vz], [vx - d, vz], [vx, vz + d], [vx, vz - d]] as const) strip(x, z);
      let shifted = 0;
      for (const r of ROAD_CHAINS) {
        const want = shiftAmong(r.points, 3, 2.5, rings);
        if (want !== 0) shifted++;
        expect(parkingShift(r.points, 3, 2.5), r.name).toBe(want);
      }
      expect(shifted).toBeGreaterThan(3);
    });
  });
'''
s=s[:i]+b+s[j:]
open(f,'w').write(s)
f='packages/app/test/alchemia-market.test.ts'
s=open(f).read()
s=s.replace('''  it("each keeper answers at his or her counter, walked to from T1; Oyaji's and Fumiko's counters trade", () => {
    const { session, ui } = setup();
    session.newGame();
    // A new game is in the evening (21:00): Oyaji's shop is open till 22, Fumiko's bar from 16, the hall till midnight.
    // Up from T1 to P3 once (ADR-0093 O3: the climb takes a game half-hour), then from counter to counter along P3, Oyaji's first.
    const expected: Readonly<Record<Keeper, RegExp>> = { oyaji: /Oyaji's stall/, sachiko: /Sachiko/, kenta: /Kenta/, goro: /Goro/, fumiko: /Fumiko/ };
    walkToKeeper(session, "oyaji");
    let from: Keeper | undefined;
    for (const key of Object.keys(expected) as Keeper[]) {
''','''  describe("each keeper answers at his or her counter, walked to from T1; Oyaji's and Fumiko's counters trade", () => {
    // A new game is in the evening (21:00): Oyaji's shop is open till 22, Fumiko's bar from 16, the hall till midnight.
    // Up from T1 to P3 once (ADR-0093 O3: the climb takes a game half-hour), then from counter to counter along P3, Oyaji's
    // first, one game over the tests (all in one took up to 69% of the limit in CI): each goes on from the counter the last
    // one left her at, or climbs itself when it runs alone.
    const climb = () => {
      const game = setup();
      game.session.newGame();
      walkToKeeper(game.session, "oyaji");
      return { ...game, from: undefined as Keeper | undefined };
    };
    let hall: ReturnType<typeof climb> | undefined;

    it("climbs from T1 to P3", () => {
      hall = climb();
      const p = hall.session.sim.player()!.position;
      expect(Math.hypot(p.x - beforeKeeper("oyaji").x, p.z - beforeKeeper("oyaji").z)).toBeLessThan(0.5);
    });

    it.each<[Keeper, RegExp]>([["oyaji", /Oyaji's stall/], ["sachiko", /Sachiko/], ["kenta", /Kenta/], ["goro", /Goro/], ["fumiko", /Fumiko/]])("%s", (key, prompt) => {
      hall ??= climb();
      const { session, ui, from } = hall;
''')
s=s.replace('''      from = key;
      face(session, key);''','''      hall.from = key;
      face(session, key);''')
s=s.replace('toMatch(expected[key]);\n      if (key !== "oyaji" && key !== "fumiko") continue;','toMatch(prompt);\n      if (key !== "oyaji" && key !== "fumiko") return;')
a='''      steps(session, 2);
      expect(session.inControl, key).toBe(true);
    }
  });
'''
assert s.count(a)==1
s=s.replace(a,a.replace('    }\n  });','    });\n  });'))
open(f,'w').write(s)
f='packages/app/test/vehicle-look-session.test.ts'
sub(f,'import { describe, expect, it }','import { beforeAll, describe, expect, it }')
sub(f,'import { FakeRender, teleport }','import { CITY_BUILD_MS, FakeRender, buildCity, teleport }')
