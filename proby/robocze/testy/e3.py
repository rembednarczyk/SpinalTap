exec(open('/tmp/claude-0/s/999399459739/scratchpad/testy/e1.py').read().split("# one minute")[0])
f=T+'bank-between.test.ts'
sub(f,'''  it("gives what the slope at every sample gives, over the city, its bridges, flights, shafts and vaults", () => {
    const results = { bank: 0, free: 0 };
    for (const [a, b] of fan()) {
      for (const reach of [Infinity, -Infinity]) {
        const want = everySample(ground, a, b, reach);
        expect(bankBetween(ground, a, b, reach), `${a.x}, ${a.z} to ${b.x}, ${b.z}, reach ${reach}`).toBe(want);
        results[want ? "bank" : "free"]++;
      }
    }
''','''  // The same fan from above and from below, each its own test (both in one took up to 76% of the limit in CI).
  let ways: [Vec3, Vec3][] | undefined;
  it.each([Infinity, -Infinity])("gives what the slope at every sample gives, over the city, its bridges, flights, shafts and vaults, reach %f", (reach) => {
    const results = { bank: 0, free: 0 };
    for (const [a, b] of (ways ??= fan())) {
      const want = everySample(ground, a, b, reach);
      expect(bankBetween(ground, a, b, reach), `${a.x}, ${a.z} to ${b.x}, ${b.z}, reach ${reach}`).toBe(want);
      results[want ? "bank" : "free"]++;
    }
''')
f=T+'flight-ramps.test.ts'
sub(f,'''    const near = (x: number, z: number) =>
      FLIGHTS.some((r) => {''','''    const near = (flights: typeof FLIGHTS, x: number, z: number) =>
      flights.some((r) => {''')
sub(f,'''      const after = FLIGHTS_SHAPED.get(c.id)!;
''','''      const after = FLIGHTS_SHAPED.get(c.id)!;
      // Only the flights that reach into the chunk can be near a point of it (asked of all, the points took up to 88% of the limit in CI).
      const b = c.bounds;
      const here = FLIGHTS.filter((r) => {
        const m = reach(r);
        return Math.min(r.a.x, r.b.x) - m <= b.maxX && Math.max(r.a.x, r.b.x) + m >= b.minX && Math.min(r.a.z, r.b.z) - m <= b.maxZ && Math.max(r.a.z, r.b.z) + m >= b.minZ;
      });
''')
sub(f,'if (!near(x, z) && !dug(x, z)) worst','if (!near(here, x, z) && !dug(x, z)) worst')
f=T+'bridge-edges-ai.test.ts'
sub(f,'''  it("gets from the lower bridge of Mełgiewska down to the street south of it", () => {
    const D = BRIDGE_DECKS.get("nabrzeze-0-1")![0]!;
    for (const [t, to] of [
      [0.1, { x: 2447, z: 319 }],
      [0.2, { x: 2449, z: 318 }],
      [0.6, { x: 2449, z: 318 }],
    ] as const) {
      const from = { x: D.a.x + (D.b.x - D.a.x) * t, z: D.a.z + (D.b.z - D.a.z) * t };
      expect(chase(from, Infinity, to, -Infinity, "nabrzeze-0-1", 30), `deck at ${t} → (${to.x}, ${to.z})`).not.toBeNull();
    }
  }, 120_000);
''','''  it.each([
    [0.1, 2447, 319],
    [0.2, 2449, 318],
    [0.6, 2449, 318],
  ])("gets from the lower bridge of Mełgiewska, %f of the way along it, down to the street south of it (%i, %i)", (t, x, z) => {
    const D = BRIDGE_DECKS.get("nabrzeze-0-1")![0]!;
    const from = { x: D.a.x + (D.b.x - D.a.x) * t, z: D.a.z + (D.b.z - D.a.z) * t };
    expect(chase(from, Infinity, { x, z }, -Infinity, "nabrzeze-0-1", 30)).not.toBeNull();
  });
''')
f=T+'player-car-p1-ramp.test.ts'
sub(f,'''describe("the player's car on Alchemia's ramp and P-1 (G-1016)", () => {
''','''describe("the player's car on Alchemia's ramp and P-1 (G-1016)", () => {
  // The city's first build round her is the file's fixture, not the first drive's (ADR-0083, 6.12).
  beforeAll(() => {
    atTheWheel();
  }, 60_000);

''')
sub(f,'''  it("drives up the ramp from P-1 onto the street, and her car left on P-1 stands on its floor", () => {''','''  it("drives up the ramp from P-1 onto the street", () => {''')
sub(f,'''groundY(car.car.pos.x, car.car.pos.z))).toBeLessThan(0.5);
    // On P-1's deck''','''groundY(car.car.pos.x, car.car.pos.z))).toBeLessThan(0.5);
  });

  it("stands on P-1's floor where she leaves it", () => {
    const { sim, car } = atTheWheel();
    // On P-1's deck''')
