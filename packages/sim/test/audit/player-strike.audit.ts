import { afterAll, describe, expect, it } from "vitest";
import { EMPTY_INPUT } from "@seki/core";
import type { Entity } from "../../src";
import { THROW_FROM, type Hit, hpOf, pointsOf, strikesOf, watchStrikes } from "./strike-probe";
import { KMH, type Kind, type Meeting, type Run, STEP, type Slow, type Target, type Way, crowdedSpot, fullStop, game, kerb, onTheStreet, policeMeeting, policeMoments, standBefore, trafficMeeting, FAST, walkInto, type Scene } from "./strike-scenes";

/**
 * ADR-0136 stage 0: how often and how hard cars would hit Seki on foot, read off the game as it is (`strike-probe.ts`; the
 * scenes: `strike-scenes.ts`). The five points of the ADR's "Bramka etapu 0", seeds 3, 5 and 9; a report to the console, no gate.
 * Run from the repository's root, one point at a time, the self-check first; the times are of a machine shared with
 * other runs (load 5 to 20), all of it some two hours:
 *   VITEST_MAX_WORKERS=2 pnpm exec vitest run --config packages/sim/test/audit/player-strike.config.ts -t "the probe itself"  (0.5 min)
 *   ... -t "punkt 1,"                      11 min      ... -t "15 s po skanerze"               12-23 min
 *   ... -t "punkt (2|5).*police"            1.5 min    ... -t "punkt 3"                        17 min
 *   ... -t "punkt (2|5).*traffic.*cross"   30-48 min   ... -t "punkt 4"                        12-18 min
 *   ... -t "punkt (2|5).*traffic.*stand"   30-48 min
 * Points 2 and 5 share their entries, so they go together. Stage 15 (the strikes on): the same with `PLAYER_STRIKES=1`;
 * the hits are then the game's events and her real loss of health. It reads the cars' driving as it finds it: after
 * stage 4 (patrol cars slowed too) only `paceOf` in `strike-scenes.ts` changes.
 */
const SEEDS = [3, 5, 9] as const;
/** Tries of each kind a seed (the gate's "100"). */
const TRIES = 100;
const MINUTES = 10;
const host = globalThis as { console?: { info(s: string): void } };
const say = (s: string): void => host.console?.info(s);
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)] ?? NaN;
const kmh = (v: number): string => (Number.isNaN(v) ? "-" : (v * KMH).toFixed(0));

/** Lines of the report by their name: a number a seed, then the median and the range over the seeds run. */
const lines = new Map<string, Map<number, number>>();
const note = (name: string, seed: number, value: number): void => {
  const l = lines.get(name) ?? new Map<number, number>();
  lines.set(name, l.set(seed, value));
};
const show = (x: number): string => (Number.isInteger(x) ? String(x) : x.toFixed(1));
afterAll(() => {
  const rows = [...lines].map(([name, by]) => `${name} | ${[...by].map(([s, v]) => `${s}: ${show(v)}`).join(", ")} | ${show(median([...by.values()]))}`);
  if (rows.length > 0) say(["", "miara | ziarna | mediana", ...rows].join("\n"));
});

/** Gaps spread evenly over [from, to), in an order that mixes the near and the far over the tries. */
const spread = (k: number, from: number, to: number): number => from + ((((k * 37) % TRIES) + 0.5) / TRIES) * (to - from);

describe("the probe itself", () => {
  /**
   * A car of the traffic's kind moved by the scene at exactly `v` m/s past her, she `lat` m off its middle line; it comes
   * `born` s before it reaches her (past §1.9's 1.5 s without), and she walks away from its line at `walk` m/s
   * meanwhile. `put`: just then she is set that deep into its front (m) between two steps.
   */
  const known = (o: { v: number; own?: number; lat?: number; walk?: number; born?: number; up?: number; put?: number }) => {
    const { sim, probe } = game(3, 0, "off");
    kerb(sim, 0);
    sim.step();
    const p = sim.player()!;
    const yaw = p.yaw;
    const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
    const half = { w: 0.9, l: 2.2 };
    const born = o.born ?? 3;
    const back = half.l + 0.38 + o.v * born;
    const lat = (o.lat ?? 0) - (o.walk ?? 0) * born;
    const at = { x: p.position.x - tx * back - tz * lat, y: p.position.y + (o.up ?? 0), z: p.position.z - tz * back + tx * lat };
    const vehicle = { route: 0, index: 0, guest: false, half, s: 0, v: o.own ?? o.v, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage: 0, signal: 0, bend: null } as unknown as Entity["vehicle"];
    const car = sim.world.add({ id: 9_990_002, position: at, prevPosition: at, yaw, prevYaw: yaw, pitch: 0, vehicle } as Entity);
    const systems = (sim as unknown as { systems: { name: string; run(): void }[] }).systems;
    systems.splice(systems.findIndex((s) => s.name === "traffic"), 0, {
      name: "known-car",
      run: () => {
        car.position = { x: car.position.x + tx * o.v * STEP, y: car.position.y, z: car.position.z + tz * o.v * STEP };
      },
    });
    systems.splice(systems.findIndex((s) => s.name === "strike-probe:her"), 0, {
      name: "known-walk",
      run: () => {
        p.position = { x: p.position.x + tz * (o.walk ?? 0) * STEP, y: p.position.y, z: p.position.z - tx * (o.walk ?? 0) * STEP };
      },
    });
    for (let i = 0; i < born * 60 + 40; i++) {
      // Less the way it drives in the step to come: `put` is how deep she is as that step reads her.
      const d = half.l + 0.38 - (o.put ?? 0) + o.v * STEP;
      if (o.put !== undefined && i === born * 60) p.position = { x: car.position.x + tx * d, y: p.position.y, z: car.position.z + tz * d };
      sim.step();
    }
    return probe;
  };

  it("a car at 50 km/h into her standing 2 m before it: one throw at 50 km/h, 26 HP", () => {
    const { contacts } = known({ v: 50 / KMH });
    expect(contacts).toHaveLength(1);
    expect(contacts[0]!.kind).toBe("throw");
    expect(contacts[0]!.speed * KMH).toBeCloseTo(50, 6);
    expect(contacts[0]!.hp).toBe(26);
  });

  it("slowed by the scanner it throws her at the seen 30 km/h, 16 HP; catching up its clock it hits at its own 50, not 65; slowed to 15 it only stops", () => {
    const seen = (v: number) => known({ v: v / KMH, own: 50 / KMH }).contacts.map((c) => [c.kind, Math.round(c.speed * KMH), c.hp]);
    expect(seen(30)).toEqual([["throw", 30, 16]]);
    expect(seen(65)).toEqual([["throw", 50, 26]]);
    expect(seen(15)).toEqual([["touch", 15, 0]]);
  });

  it("no hit: past her 0.1 m beside, a floor above; under 18 km/h it only stops, over it she stumbles", () => {
    const kinds = (o: Parameters<typeof known>[0]) => known(o).contacts.map((c) => c.kind);
    expect(kinds({ v: 50 / KMH, lat: 0.9 + 0.38 + 0.1 })).toEqual([]);
    expect(kinds({ v: 50 / KMH, lat: 0.9 + 0.38 - 0.1 })).toEqual(["throw"]);
    expect(kinds({ v: 50 / KMH, up: 1.9 })).toEqual([]);
    expect(kinds({ v: 50 / KMH, up: 1.7 })).toEqual(["throw"]);
    expect(kinds({ v: 17.8 / KMH })).toEqual(["touch"]);
    expect(kinds({ v: 18.2 / KMH })).toEqual(["stumble"]);
    expect(kinds({ v: 29.8 / KMH })).toEqual(["stumble"]);
    expect(kinds({ v: 30.2 / KMH })).toEqual(["throw"]);
  });

  it("no hit from a car in the world under 1.5 s (§1.9), nor walking off its corner with 0.5 m or less of her in (§5.1)", () => {
    const first = (o: Parameters<typeof known>[0]) => known(o).contacts[0]?.kind;
    expect(first({ v: 50 / KMH, born: 1.4 })).toBe("young");
    expect(first({ v: 50 / KMH, born: 1.6 })).toBe("throw");
    // She is `lat` off the middle line as it reaches her; the car's half width and hers are 1.28 m.
    expect(first({ v: 50 / KMH, lat: 1.28 - 0.4, walk: 1.1 })).toBe("dodge");
    expect(first({ v: 50 / KMH, lat: 1.28 - 0.6, walk: 1.1 })).toBe("throw");
    expect(first({ v: 50 / KMH, lat: 1.28 - 0.4, walk: 0.9 })).toBe("throw");
  });

  it("no hit from her walking into its flank, nor put 0.8 m deep into its front between two steps (§1.6, §1.7)", () => {
    expect(new Set(known({ v: 20 / KMH, lat: 1.28 + 0.1, walk: -1.5 }).contacts.map((c) => c.kind))).toEqual(new Set(["side"]));
    expect(known({ v: 50 / KMH, lat: 6, put: 0.8 }).contacts[0]?.kind).toBe("deep");
    expect(known({ v: 50 / KMH, lat: 6, put: 0.3 }).contacts[0]?.kind).toBe("throw");
  });

  it("a patrol car on a call hits her at 2 m; hit by another car just before, it does not (§1.10)", () => {
    const save = policeMoments(3, 1)[0]!;
    const into = (hit: boolean): string[] => {
      const { scene, target } = policeMeeting(save);
      if (hit) scene.sim.bus.emit("VehicleHit", { vehicleId: target.id, other: 1, energy: 1, at: { x: 0, y: 0, z: 0 } });
      walkInto(scene, target, 2, "stand", "none", 1);
      return scene.probe.contacts.map((c) => c.kind);
    };
    expect(into(false)).toEqual(["throw"]);
    expect(into(true)).toEqual(["shoved"]);
  });

  it("with `playerStrikes` on the hits are the game's events of her, not the probe's own reading", () => {
    const { sim } = game(3, 0, "off");
    const probe = watchStrikes(sim, true);
    const at = { x: 0, y: 0, z: 0 };
    const id = sim.player()!.id;
    sim.bus.emit("VehicleRanOver", { vehicleId: 1, victim: id, speed: 12, kind: "wrap", at });
    sim.bus.emit("VehicleRanOver", { vehicleId: 1, victim: id + 1, speed: 12, kind: "wrap", at });
    (sim.bus as unknown as { emit(type: string, e: object): void }).emit("VehicleBumped", { vehicleId: 1, victim: id, speed: 6, at });
    expect(probe.hits().map((h) => [h.kind, h.speed])).toEqual([["throw", 12], ["stumble", 6]]);
  });

  it("the points of ADR-0136 §6: 24, 30, 50, 65 and 80 km/h cost 9, 16, 26, 39 and 57 HP", () => {
    expect([24, 30, 50, 65, 80].map((v) => hpOf(v / KMH, v >= 30))).toEqual([9, 16, 26, 39, 57]);
    expect(pointsOf(5, false)).toBe(5);
    expect(pointsOf(20 / KMH, true)).toBe(19);
  });

  it("a car of the street at 45 km/h and more she steps in 2 m before hits her; 40 m before it, it stops", () => {
    const near = trafficMeeting(3, 1, FAST, () => 6)!;
    const met = walkInto(near.scene, near.target, 2, "stand", "none", 1)!;
    say(`sprawdzian: ${kmh(near.target.v)} km/h, odstęp ${met.gap.toFixed(1)} m, uderzenie ${kmh(met.hit?.speed ?? NaN)} km/h`);
    expect(met.gap).toBeGreaterThan(1.5);
    expect(met.gap).toBeLessThan(2.5);
    // §5.3: v² - 2 · 9 · gap, a step or two either way.
    const by = Math.sqrt(met.v ** 2 - 2 * 9 * met.gap);
    expect(Math.abs(met.hit!.speed - by) * KMH).toBeLessThan(4);
    const far = trafficMeeting(3, 1, FAST, () => 40)!;
    expect(standBefore(far.scene, far.target, 40, 8)).toEqual([]);
  });
});

const line = (seed: number, name: string, ms: readonly Meeting[], from: number, to: number): Meeting[] => {
  const of = ms.filter((m) => m.gap >= from && m.gap < to);
  const hits = of.flatMap((m) => (m.hit ? [m.hit] : []));
  note(`${name}, odstęp ${from}-${to} m: wejść`, seed, of.length);
  note(`${name}, odstęp ${from}-${to} m: % uderzeń od 5 m/s`, seed, (100 * hits.length) / Math.max(1, of.length));
  if (hits.length > 0) note(`${name}, odstęp ${from}-${to} m: mediana km/h`, seed, median(hits.map((h) => h.speed * KMH)));
  return of;
};

/** The saved moments of the patrol cars, made once a seed. */
const saved = new Map<number, ReturnType<typeof policeMoments>>();
const moments = (seed: number) => saved.get(seed) ?? saved.set(seed, policeMoments(seed, TRIES)).get(seed)!;

/** The first tries of a seed that find a car for `far` or near gaps, fixed by the first run: every other way and pace meets the same cars. */
const chosen = new Map<string, number[]>();
/** `TRIES` ways into the road before a car at 45 km/h or more, 2 to 6 m or (`far`) 6 to 25 m before it, the world slowed or not. */
const entries = (seed: number, kind: Kind, way: Way, slow: Slow, far: boolean): Meeting[] => {
  const key = [seed, kind, far].join();
  const known = chosen.get(key);
  const ks = known ?? Array.from({ length: 3 * TRIES }, (_, k) => k);
  const met: number[] = [];
  const out: Meeting[] = [];
  for (const k of ks) {
    if (out.length >= TRIES) break;
    const gap = far ? spread(k, 6, 25) : spread(k, 2, 6);
    const save = kind === "police" ? moments(seed)[k] : undefined;
    const at: { scene: Scene; target: Target } | null = kind === "traffic" ? trafficMeeting(seed, k, FAST, () => gap + 3) : save ? policeMeeting(save) : null;
    const m = at && walkInto(at.scene, at.target, gap, way, slow, k % 2 === 0 ? 1 : -1);
    if (!m) {
      if (known) throw new Error(`seed ${seed}, try ${k}: the same car was not met again`);
      continue;
    }
    met.push(k);
    out.push(m);
  }
  if (!known) chosen.set(key, met);
  return out;
};
const ran = new Map<string, Meeting[]>();
const entered = (seed: number, kind: Kind, way: Way, slow: Slow, far = false): Meeting[] => {
  const key = [seed, kind, way, slow, far].join();
  return ran.get(key) ?? ran.set(key, entries(seed, kind, way, slow, far)).get(key)!;
};
const PL = { traffic: "ruch", police: "radiowóz", cross: "przechodzi", stand: "staje na pasie", none: "bez zwolnienia", scanner: "skaner", overdrive: "przyspieszenie" } as const;

describe.each(["traffic", "police"] as const)("punkt 1, widoczna z daleka: %s", (kind) => {
  it.each(SEEDS)("ziarno %i", (seed) => {
    let [tries, hits] = [0, 0];
    for (let k = 0; k < TRIES * 3 && tries < TRIES; k++) {
      const more = ((k * 7) % 15) + 0.5;
      let met: ReturnType<typeof trafficMeeting>;
      if (kind === "police") {
        const save = moments(seed)[k];
        if (!save) break;
        met = policeMeeting(save);
      } else met = trafficMeeting(seed, k, 5, (v) => fullStop("traffic", v) + more);
      if (!met) continue;
      const gap = fullStop(kind, met.target.v) + more;
      if (crowdedSpot(met.scene.sim, met.target, gap)) continue;
      const got = standBefore(met.scene, met.target, gap, 10);
      if (!got) continue;
      tries++;
      hits += got.length;
      for (const h of got) say(`punkt 1 ${kind} ziarno ${seed} próba ${k}: ${kmh(h.speed)} km/h z ${gap.toFixed(1)} m, auto ${h.car === met.target.id ? "to" : "inne"}`);
    }
    note(`1. ${PL[kind]}: prób`, seed, tries);
    note(`1. ${PL[kind]}: uderzeń od 5 m/s`, seed, hits);
  });
});

describe.each(["traffic", "police"] as const)("punkt 2, wejście pod auto: %s", (kind) => {
  describe.each(["cross", "stand"] as const)("%s", (way) => {
    it.each(SEEDS)("ziarno %i", (seed) => {
      const name = `2. ${PL[kind]}, ${PL[way]}`;
      const near = entered(seed, kind, way, "none");
      line(seed, name, near, 0, 6.5);
      const far = entered(seed, kind, way, "none", true);
      for (const [a, b] of [[6.5, 10], [10, 15], [15, 26]] as const) line(seed, name, far, a, b);
      note(`${name}: uderzeń innych aut`, seed, [...near, ...far].reduce((n, m) => n + m.others, 0));
      note(`${name}: prędkość auta przy wejściu, km/h`, seed, median(near.map((m) => m.v * KMH)));
    });
  });
});

describe.each(["traffic", "police"] as const)("punkt 5, zwolniony czas: %s", (kind) => {
  describe.each(["cross", "stand"] as const)("%s", (way) => {
    it.each(SEEDS)("ziarno %i", (seed) => {
      const plain = entered(seed, kind, way, "none");
      const thrown = plain.flatMap((m, k) => (m.hit?.kind === "throw" ? [k] : []));
      for (const slow of ["scanner", "overdrive"] as const) {
        const name = `5. ${PL[kind]}, ${PL[way]}, ${PL[slow]}`;
        const slowed = entered(seed, kind, way, slow);
        const still = thrown.filter((k) => slowed[k]!.hit?.kind === "throw");
        note(`${name}: rzutów bez zwolnienia`, seed, thrown.length);
        note(`${name}: % z nich dalej rzutem`, seed, (100 * still.length) / Math.max(1, thrown.length));
        // Where the rest went: past her with no contact, a stumble, or a contact with no harm (slow, a dodge, its side).
        const lost = thrown.filter((k) => !still.includes(k)).map((k) => slowed[k]!.met);
        note(`${name}: % minęło ją bez styku`, seed, (100 * lost.filter((m) => m === "none").length) / Math.max(1, thrown.length));
        note(`${name}: % potknięciem`, seed, (100 * lost.filter((m) => m === "stumble").length) / Math.max(1, thrown.length));
        const hp = (of: readonly Meeting[], ks: readonly number[]) => median(ks.map((k) => of[k]!.hit!.hp));
        note(`${name}: mediana HP bez zwolnienia`, seed, hp(plain, thrown));
        if (still.length > 0) note(`${name}: mediana HP w zwolnieniu`, seed, hp(slowed, still));
        const off = thrown.flatMap((k) => [Math.abs(slowed[k]!.gap - plain[k]!.gap)]).filter((d) => !Number.isNaN(d));
        note(`${name}: różnica odstępu, mediana m`, seed, median(off));
      }
    });
  });
});

describe("punkt 5, 15 s po skanerze", () => {
  it.each(SEEDS)("ziarno %i", (seed) => {
    let [tries, hits] = [0, 0];
    for (let k = 0; k < TRIES * 3 && tries < TRIES; k++) {
      const after = (k % 14) * 60;
      const met = trafficMeeting(seed, k, 5, (v) => fullStop("traffic", v) + 1, ({ sim }) => {
        // 8 s of the scanner leave the traffic's clock 3.2 s behind: it makes them up over the next 11 s.
        for (let i = 0; i < 480; i++) sim.step({ ...EMPTY_INPUT, scan: true });
        for (let i = 0; i < after; i++) sim.step();
      });
      if (!met) continue;
      const gap = fullStop("traffic", met.target.v) + 1;
      if (crowdedSpot(met.scene.sim, met.target, gap)) continue;
      const got = standBefore(met.scene, met.target, gap, 8);
      if (!got) continue;
      tries++;
      hits += got.length;
      for (const h of got) say(`punkt 5 po skanerze ziarno ${seed} próba ${k}: ${kmh(h.speed)} km/h`);
    }
    note("5. ruch po skanerze: prób", seed, tries);
    note("5. ruch po skanerze: uderzeń od 5 m/s", seed, hits);
  });
});

const tell = (name: string, seed: number, hits: readonly Hit[]): void => {
  note(`${name}: uderzeń`, seed, hits.length);
  note(`${name}: w tym rzutów (od 30 km/h)`, seed, hits.filter((h) => h.own >= THROW_FROM).length);
  if (hits.length > 0) say(`${name}, ziarno ${seed}: ${hits.map((h) => `${kmh(h.speed)} km/h (${h.hp} HP, ${(h.tick / 60).toFixed(0)} s)`).join(", ")}`);
};
const RUN_PL = { lane: "środkiem pasa", weave: "zygzakiem co 8 s", block: "zygzakiem na 80 m" } as const;

describe.each(["lane", "weave", "block"] as const)("punkt 3, pościg pieszo: %s", (run: Run) => {
  it.each(SEEDS)("ziarno %i", (seed) => {
    const r = onTheStreet(seed, MINUTES, run, "hunt");
    const name = `3. ${RUN_PL[run]}`;
    tell(`${name}, radiowozy`, seed, strikesOf(r.hits.filter((h) => h.police)));
    tell(`${name}, ruch`, seed, strikesOf(r.hits.filter((h) => !h.police)));
    note(`${name}, radiowozy: dojechań zderzakiem poniżej 5 m/s`, seed, r.touches);
    note(`${name}: s z radiowozem od 5 m/s do 30 m od niej`, seed, r.near);
    note(`${name}: najbliżej (środek auta), m`, seed, r.least);
    note(`${name}: s jazdy radiowozów do niej (suma), z bryłą`, seed, r.driving);
    note(`${name}: s jazdy radiowozów do niej (suma), bez bryły`, seed, r.bodiless);
    note(`${name}: przestawień po zaklinowaniu`, seed, r.stuck);
  });
});

describe.each(["lane", "weave", "block"] as const)("punkt 4, strzelanina: %s", (run: Run) => {
  it.each(SEEDS)("ziarno %i", (seed) => {
    const r = onTheStreet(seed, MINUTES, run, "shoot");
    const name = `4. ${RUN_PL[run]}`;
    tell(`${name}, auta spłoszone`, seed, strikesOf(r.hits.filter((h) => h.fleeing)));
    tell(`${name}, pozostałe`, seed, strikesOf(r.hits.filter((h) => !h.fleeing)));
    note(`${name}: ucieczek aut`, seed, r.fled);
    note(`${name}: przestawień po zaklinowaniu`, seed, r.stuck);
  });
});
