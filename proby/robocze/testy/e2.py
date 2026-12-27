exec(open('/tmp/claude-0/s/999399459739/scratchpad/testy/e1.py').read().split("# one minute")[0])
f=T+'traffic-wreck.test.ts'
sub(f,''' * aside, its pass (its tail past the wreck's nose), its furthest aside, its horns, and any vehicle in the wreck.
 */
const behindWreck =''',''' * aside, its pass (its tail past the wreck's nose), its furthest aside, its horns, and any vehicle in the wreck.
 * Played on by `to`, to the step the follower is first seen behind the wreck (`"seen"`) or to the end, so two tests can
 * share one run (G-1981: a seed of the narrow street whole took up to 79% of the limit on slow CI runners).
 */
const wreckRun =''')
sub(f,'''  for (; step < seconds / SIM_DT && (out.stop < 0 || step < out.stop + after / SIM_DT); step++) {
    sim.step();''','''  const to = (until: "seen" | "end") => {
    while (step < seconds / SIM_DT && (out.stop < 0 || step < out.stop + after / SIM_DT) && (until === "end" || !out.follower)) {
      one();
      step++;
    }
    out.horns = horns.filter((h) => h.id === out.follower?.id).map((h) => h.step);
    return out;
  };
  const one = (): void => {
    sim.step();''')
sub(f,'''    if (!f) continue;
    if (out.stop''','''    if (!f) return;
    if (out.stop''')
sub(f,'''    out.most = Math.max(out.most, Math.abs(f.aside));
  }
  out.horns = horns.filter((h) => h.id === out.follower?.id).map((h) => h.step);
  return out;
};
''','''    out.most = Math.max(out.most, Math.abs(f.aside));
  };
  return to;
};
const behindWreck = (...scene: Parameters<typeof wreckRun>) => wreckRun(...scene)("end");
''')
sub(f,'''  // Each seed its own test, the median over the three once all are in (`narrow`, run once a seed: on its own the median
  // test runs the three itself).
  const narrowRuns = new Map<number, ReturnType<typeof behindWreck>>();
  const narrow = (seed: number) => narrowRuns.get(seed) ?? narrowRuns.set(seed, behindWreck(seed, PROBOSTWO, 250, 4, 40, 9)).get(seed)!;

  it.each(SEEDS)("on a narrow street of one lane (seed %i): waits''','''  // Each seed two tests over one run (to the vehicle that comes up, then on to the end), the median over the three once all
  // are in (`narrow`, run once a seed: a test on its own plays what it needs itself).
  const narrowRuns = new Map<number, ReturnType<typeof wreckRun>>();
  const narrow = (seed: number, until: "seen" | "end" = "end") =>
    (narrowRuns.get(seed) ?? narrowRuns.set(seed, wreckRun(seed, PROBOSTWO, 250, 4, 40, 9)).get(seed)!)(until);

  it.each(SEEDS)("on a narrow street of one lane (seed %i): a vehicle comes up behind the wreck, none drove or appeared into it", (seed) => {
    const r = narrow(seed, "seen");
    expect(r.follower, "a vehicle came up behind the wreck").not.toBeNull();
    expect(r.into, "none drove or appeared into the wreck").toBe(0);
  });

  it.each(SEEDS)("on a narrow street of one lane (seed %i): waits''')
f=T+'crowd.test.ts'
s=open(f).read()
i=s.index('  it("a shot sends them running; calm again'); j=s.index('  it("thins out by the hour, and nobody')
s=s[:i]+'''  describe("a shot", () => {
    // One run over three tests, each playing it on from where the last left it, or from the start on its own (the whole
    // in one took 93% of 20 s in CI). Measured: all calm within 8 s, all back on their routes within 16 s.
    const scene = () => {
      const sim = armedSim({ seed: 8, crowd: "high" });
      teleportPlayer(sim, DEPTAK, Math.PI / 2);
      run(sim, 2);
      const reacted: DomainEvents["CrowdReacted"][] = [];
      sim.bus.on("CrowdReacted", (e) => reacted.push(e));
      sim.player()!.pitch = -0.6;
      sim.step(input({ fire: true }));
      run(sim, 2);
      // The shooter walks off, so nobody stays pinned down by a gun pointed at them.
      teleportPlayer(sim, ground(266, -73), -Math.PI / 2);
      return { sim, reacted, played: 0 };
    };
    let shot: ReturnType<typeof scene> | undefined;
    const after = (seconds: number) => {
      shot ??= scene();
      run(shot.sim, (seconds - shot.played) * SIM_HZ);
      shot.played = seconds;
      return shot;
    };

    it("sends them running", () => {
      const { sim, reacted } = after(0);
      const near = residents(sim, S7).filter((r) => flat(r.position, DEPTAK) < 15);
      expect(near.length).toBeGreaterThan(0);
      const ids = residentIds(sim);
      expect(reacted.some((e) => ids.has(e.entityId))).toBe(true);
      expect(near.some((r) => r.civilian?.crowd?.state !== "calm")).toBe(true);
    });

    it("leaves them calm again 10 s later", () => {
      const { sim } = after(10);
      const all = residents(sim, S7);
      expect(all.length).toBeGreaterThan(0);
      for (const r of all) expect(r.civilian?.crowd?.state ?? "calm").toBe("calm");
    });

    it("20 s later they are back on their routes and carry on", () => {
      const { sim } = after(20);
      let walking = 0;
      for (const r of residents(sim, S7)) {
        expect(r.civilian?.crowd?.state ?? "calm").toBe("calm");
        const w = r.passerby!.lane;
        if (!w) continue;
        walking++;
        const lane = CROWD_LANES.find((l) => l.id === w.lane)!;
        expect(flat(r.position, laneTarget(lane, w, sim.clock, w.avoid))).toBeLessThan(1.2);
      }
      expect(walking).toBeGreaterThan(0);
    });
  });

'''+s[j:]
open(f,'w').write(s)
f=T+'determinism-cars.test.ts'
sub(f,'''  it("a whole PIT on Grafa, the two bodies' crash in it, ends the same twice and at the recorded hash", () => {
    const a = pitRun();
''','''  // The first run is both tests', the second only of the one that compares them (the two in one test took up to 81% of the limit in CI).
  let first: PitRun | undefined;
  const firstRun = (): PitRun => (first ??= pitRun());

  it("a whole PIT on Grafa, the two bodies' crash in it, ends at the recorded hash", () => {
    const a = firstRun();
''')
sub(f,'''    const b = pitRun();
    expect(b.hash).toBe(a.hash);
''','')
sub(f,'''toMatchInlineSnapshot(`"82bcf976"`);
  });
''','''toMatchInlineSnapshot(`"82bcf976"`);
  });

  it("ends the same twice", () => {
    expect(pitRun().hash).toBe(firstRun().hash);
  });
''')
f=T+'vehicle-carjack.test.ts'
s=open(f).read()
i=s.index('  it("hurts someone it strikes by the risk'); j=s.index('\n  });\n',i)+len('\n  });\n')
b=s[i:j]
b=b.replace('''  it("hurts someone it strikes by the risk at the speed (ADR-0118): slow, a little; fast, much, and the blow is hers", () => {
    const runInto = (ahead: number) => {''','''  describe("hurts someone it strikes by the risk at the speed (ADR-0118)", () => {
    const strike = (ahead: number) => {''')
b=b.replace('''    // The harm of a blow whose''','''    // Each run-up once, in the first test that asks for it (the two in one took up to 83% of the limit in CI).
    const struck = new Map<number, ReturnType<typeof strike>>();
    const runInto = (ahead: number) => struck.get(ahead) ?? struck.set(ahead, strike(ahead)).get(ahead)!;
    // The harm of a blow whose''')
a1=b.index('    const slow = runInto(9);'); a2=b.index('    const fast = runInto(45);')
ind=lambda t:''.join('  '+l if l.strip() else l for l in t.splitlines(True))
end=b.index('\n  });\n',a2)+1
b=b[:a1]+'''
    it("slow, a little", () => {
'''+ind(b[a1:a2])+'''    });

    it("fast, much, and the blow is hers", () => {
'''+ind(b[a2:end]).replace('slow.harm[0]!','runInto(9).harm[0]!')+'''    });
  });
'''
s=s[:i]+b+s[j:]
open(f,'w').write(s)
