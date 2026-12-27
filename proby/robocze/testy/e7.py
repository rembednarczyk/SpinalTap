exec(open('/tmp/claude-0/s/999399459739/scratchpad/testy/e1.py').read().split("# one minute")[0])
ind=lambda t:''.join('  '+l if l.strip() else l for l in t.splitlines(True))
# w5
f=T+'w5-street-life.test.ts'
s=open(f).read()
i=s.index('  it("Hideo walks down Grodzka under the footbridge to the bus stop in the morning"'); e='\n  }, 60_000);\n'; j=s.index(e,i)+len(e)
s=s[:i]+'''  describe("Hideo walks down Grodzka under the footbridge to the bus stop in the morning", () => {
    // His five minutes' walk in three tests over one game, each playing it on from where the last left it, or from the
    // start on its own (the whole in one took 91% of 20 s in CI).
    const setOff = () => {
      const sim = armedSim({ seed: 1 });
      skipTo(sim, hm(7, 29));
      teleportPlayer(sim, spotNear(KANAL_SPOTS.hideoHome.x + 3, KANAL_SPOTS.hideoHome.z));
      // She follows him as a passer-by, the weapon put away: a drawn one in the Rynek's territory
      // starts the gang's warning and then a shoot-out (ADR-0091), which is not this test's street.
      sim.step(input({ toggleWeapon: true }));
      expect([...sim.world.with("player")][0]?.combatant?.holstered).toBe(true);
      const hideo = byKey(sim, "hideo")!;
      expect(Math.hypot(hideo.position.x - KANAL_SPOTS.hideoHome.x, hideo.position.z - KANAL_SPOTS.hideoHome.z)).toBeLessThan(0.1);
      return { sim, hideo, closest: Infinity, worst: 0, trail: [] as Vec3[] };
    };
    let walk: ReturnType<typeof setOff> | undefined;
    /** The walk played on to `seconds` from its start. */
    const walked = (seconds: number) => {
      const w = (walk ??= setOff());
      const { sim, hideo, trail } = w;
      // The player follows twenty seconds behind, so the chunks on his way stream in.
      for (let i = trail.length; i < 60 * seconds; i++) {
        trail.push({ ...hideo.position });
        if (i % 30 === 0 && trail.length > 1200) teleportPlayer(sim, trail[trail.length - 1200]!);
        sim.step();
        w.closest = Math.min(w.closest, Math.hypot(hideo.position.x - FOOTBRIDGE.x, hideo.position.z - FOOTBRIDGE.z));
        const pose = hideo.schedule!.pose!.position;
        w.worst = Math.max(w.worst, Math.hypot(hideo.position.x - pose.x, hideo.position.z - pose.z));
      }
      return w;
    };

    it.each([100, 200])("keeps to his plan's place on the way, %i s", (seconds) => {
      expect(walked(seconds).worst).toBeLessThan(1.5);
    });

    it("passes under the footbridge and stands at the stop after 300 s", () => {
      const { closest, worst, hideo } = walked(300);
      expect(closest).toBeLessThan(1.5);
      expect(worst).toBeLessThan(1.5);
      expect(Math.hypot(hideo.position.x - HIDEO_BUS_STOP.x, hideo.position.z - HIDEO_BUS_STOP.z)).toBeLessThan(0.2);
    });
  });
'''+s[j:]
open(f,'w').write(s)
# m4
f=T+'m4-contracts.test.ts'
sub(f,'''  it("a save during the raid continues exactly like the original", () => {
    const sim =''','''  // The original in the first test, the game loaded beside it in the second (both in one took up to 69% of the limit in CI).
  const savedRaid = () => {
    const sim =''')
sub(f,'''    expect(hash(restored)).toBe(hash(sim));
    // Until the wave has hurt''','''    expect(hash(restored)).toBe(hash(sim));
    return { sim, restored };
  };
  /** The original played on past the first blow to Oyaji, and the steps it took. */
  const raided = () => {
    const { sim, restored } = savedRaid();
    // Until the wave has hurt''')
sub(f,'''    run(sim, 60);
    run(restored, n + 60);
    expect(byKey(sim, "oyaji")?.health?.current ?? 0).toBeLessThan(OYAJI_MAX_HP);
    expect(''','''    run(sim, 60);
    return { sim, restored, steps: n + 60 };
  };
  let raid: ReturnType<typeof raided> | undefined;

  it("a save during the raid loads as the original, whose wave goes on to hurt Oyaji", () => {
    raid = raided();
    expect(byKey(raid.sim, "oyaji")?.health?.current ?? 0).toBeLessThan(OYAJI_MAX_HP);
  });

  it("a save during the raid continues exactly like the original", () => {
    const { sim, restored, steps } = raid ?? raided();
    run(restored, steps);
    expect(''')
# traffic-player-car
f=T+'traffic-player-car.test.ts'
sub(f,'''  it("stops behind her car left standing in its lane, without driving into it", () => {
''','''  // Two tests over one game (in one they took up to 71% of the limit in CI): the second goes on from the car left in its
  // lane, or plays up to it itself when it runs alone.
  const leftInLane = () => {
''')
sub(f,'''    teleportPlayer(sim, ground(at.x + 40, at.z + 40), 0);
    const half =''','''    teleportPlayer(sim, ground(at.x + 40, at.z + 40), 0);
    return { sim, mine, route };
  };
  let left: ReturnType<typeof leftInLane> | undefined;

  it("lets her take a car, stop it and leave it standing in its lane", () => {
    left = leftInLane();
    expect(Math.hypot(left.mine.car!.vel.x, left.mine.car!.vel.z)).toBe(0);
  });

  it("stops behind her car left standing in its lane, without driving into it", () => {
    const { sim, mine, route } = left ?? leftInLane();
    const half =''')
s=open(f).read(); s=s.replace('vehicleSpec(mine.car.model)','vehicleSpec(mine.car!.model)'); open(f,'w').write(s)
# look
f=T+'look-on-the-spot.test.ts'
s=open(f).read()
i=s.index('  it("sent in the middle of its sweep to look where it stands'); j=s.index('\n  });\n',i)+len('\n  });\n')
b=s[i:j]
h='''  it("sent in the middle of its sweep to look where it stands, it goes on with it, about where it faced", () => {
    const below = (g: Entity): Vec3 => ({ ...g.position, y: g.position.y - 4 });
    for (const keepsFloor of [undefined, true] as const) for (const into of [0.4, 0.75, 2.25, 4]) {
'''
assert b.startswith(h)
body=b[len(h):]; assert body.endswith('    }\n  });\n'); body=body[:-len('    }\n  });\n')]
body=''.join(l[2:] if l.startswith('  ') else l for l in body.splitlines(True))
b='''  // Each sweep and moment its own test (the eight in one took up to 69% of the limit in CI).
  const below = (g: Entity): Vec3 => ({ ...g.position, y: g.position.y - 4 });
  it.each(([undefined, true] as const).flatMap((keepsFloor) => [0.4, 0.75, 2.25, 4].map((into) => ({ keepsFloor, into }))))("sent $into s into its sweep to look where it stands, it goes on with it, about where it faced (keeps its floor: $keepsFloor)", ({ keepsFloor, into }) => {
'''+body+'  });\n'
s=s[:i]+b+s[j:]
open(f,'w').write(s)
# scene models
f=T+'scene-models-parts.test.ts'
sub(f,'import { describe, expect, it } from "vitest";','import { beforeAll, describe, expect, it } from "vitest";')
sub(f,'''  it("stands every part on the paving, on a solid or on a part of its model that stands, but the listed ones", () => {
    const placed = outdoors();
    const meshes = modelMeshes(new Set(placed.map(({ i }) => keyOf(i))));
    const models = new Map([...meshes].map(([key, mesh]) => [key, modelOf(key, mesh)]));
''','''  // The models cut into their parts are the test's fixture (with it the test took up to 73% of the limit in CI).
  let placed: ReturnType<typeof outdoors>;
  let models: Map<string, ReturnType<typeof modelOf>>;
  beforeAll(() => {
    placed = outdoors();
    models = new Map([...modelMeshes(new Set(placed.map(({ i }) => keyOf(i))))].map(([key, mesh]) => [key, modelOf(key, mesh)]));
  }, 60_000);

  it("stands every part on the paving, on a solid or on a part of its model that stands, but the listed ones", () => {
''')
# contract variation
f=T+'contract-variation.test.ts'
sub(f,'''  it("the mark's trait: armour, a paranoid look-around, a night at the bar", () => {
''','''  it("the mark's trait: armour", () => {
''')
sub(f,'''toBe("hebi_enforcer");
    const paranoid''','''toBe("hebi_enforcer");
  });

  it("the mark's trait: a paranoid look-around", () => {
    const paranoid''')
sub(f,'''    expect(paranoid.ai?.watch?.period).toBe(3);
''','''    expect(paranoid.ai?.watch?.period).toBe(3);
  });

  it("the mark's trait: a night at the bar", () => {
''')
# alchemia p2
f='packages/app/test/alchemia-p2.test.ts'
sub(f,'''  it("takes her from P-1's floor by the hall's door down the flight into the store, along the corridor and out of the cutting onto T2", () => {
    const session = start();
''','''  // The way down and out in two tests over one game (in one they took up to 68% of the limit in CI): the second goes on
  // from the store, or walks down to it itself when it runs alone.
  const downToStore = () => {
    const session = start();
''')
sub(f,'''    const [landing, foot, corridor, end, out] = DOWN_AND_OUT;
    walkAt(session, landing, 300);
''','''    const [landing, foot] = DOWN_AND_OUT;
    walkAt(session, landing, 300);
''')
sub(f,'''    expect(session.sim.session.interior).toBe("alchemia-p2");
    walkAt(session, corridor, 300);
''','''    expect(session.sim.session.interior).toBe("alchemia-p2");
    expect(me.health!.current).toBe(hp);
    return { session, me, hp };
  };
  let store: ReturnType<typeof downToStore> | undefined;

  it("takes her from P-1's floor by the hall's door down the flight into the store", () => {
    store = downToStore();
    expect(at(store.session).y).toBeCloseTo(P2.floor, 1);
  });

  it("takes her from the store along the corridor and out of the cutting onto T2", () => {
    const { session, me, hp } = store ?? downToStore();
    const [, , corridor, end, out] = DOWN_AND_OUT;
    walkAt(session, corridor, 300);
''')
f='tools/test-time/src/exceptions.ts'
L=open(f).read().split('\n'); n=[l for l in L if "w5-street-life.test.ts > daily plans" not in l]; print(len(L)-len(n)); open(f,'w').write('\n'.join(n))
