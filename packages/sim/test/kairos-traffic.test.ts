import { describe, expect, it } from "vitest";
import { ABILITY_CATALOG, SCAN_TIME_SCALE, SECONDS_PER_DAY, SECONDS_PER_HOUR, type DomainState } from "@seki/core";
import { SIM_DT, Simulation, type Entity, ground } from "../src";
import { input, run, streetSim, teleportPlayer } from "./helpers";

/*
 * The Kairos overclock slows the street's traffic too (G-1015, ADR-0010: the overdrive scales the
 * time of everything but the player). Before the fix the cars drove on at full speed through its
 * window while the guards and passers-by slowed to 0.3. The traffic's own clock falls behind the
 * day's while it is slowed, so a car keeps to its timetable without a jump; after the window it
 * catches up at the pace a car catches up with its timetable (HURRY 1.3) and is the day's again,
 * so the street is then as if nothing had slowed it, a save included. How many cars drive at an
 * hour never follows the traffic's clock.
 */

type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const OVERDRIVE = ABILITY_CATALOG.reflex_overdrive;
/** The pace at which the traffic's clock catches up with the day's (traffic-clock's HURRY). */
const HURRY = 1.3;
/** Seconds after the overdrive's window till the traffic's clock is the day's again. */
const CATCH_UP = (OVERDRIVE.duration * (1 - OVERDRIVE.enemyTimeScale)) / (HURRY - 1);
const steps = (seconds: number) => Math.round(seconds / SIM_DT);

/** Seed 77's street with high traffic, the Kairos overclock fitted or not, warmed up for two seconds. */
const street = (kairos: boolean, patch: (d: DomainState) => DomainState = (d) => d): Simulation => {
  const base = streetSim({ seed: 77, traffic: "high" });
  const snap = base.snapshot(null, "t", "");
  const cyberware = kairos ? { ...snap.domain.character.cyberware, nervous: "kairos_overclock" as const } : snap.domain.character.cyberware;
  const domain = patch({ ...snap.domain, character: { ...snap.domain.character, cyberware } });
  const sim = Simulation.fromSnapshot({ ...snap, domain }, undefined, "high");
  run(sim, 120);
  return sim;
};

const places = (sim: Simulation): Map<number, { x: number; z: number }> =>
  new Map([...sim.world].filter((e): e is Car => e.vehicle !== undefined).map((c) => [c.id, { x: c.position.x, z: c.position.z }]));

/** The way each car there at both ends drove from `from` to now (m). */
const ways = (from: Map<number, { x: number; z: number }>, sim: Simulation): Map<number, number> =>
  new Map(
    [...places(sim)].flatMap(([id, p]) => {
      const was = from.get(id);
      return was ? [[id, Math.hypot(p.x - was.x, p.z - was.z)] as const] : [];
    }),
  );

/**
 * The median over the cars of both runs of the way each drove in `slow` over its way in `plain`.
 * Car by car, as the two runs are the same street up to the press; the median, as a car out of
 * sight may jump back onto its timetable in either run (tens of metres in a step).
 */
const medianRatio = (slow: Map<number, number>, plain: Map<number, number>): { ratio: number; cars: number } => {
  const r = [...slow]
    .flatMap(([id, w]) => {
      const p = plain.get(id) ?? 0;
      return p > 1 ? [w / p] : [];
    })
    .sort((a, b) => a - b);
  return { ratio: r[Math.floor(r.length / 2)] ?? NaN, cars: r.length };
};

/** Steps `n` times with `frame`, the most any car moved in one step (m). */
const longestStep = (sim: Simulation, n: number, frame = input()): number => {
  let most = 0;
  for (let i = 0; i < n; i++) {
    const was = places(sim);
    sim.step(frame);
    for (const [id, p] of places(sim)) {
      const w = was.get(id);
      if (w) most = Math.max(most, Math.hypot(p.x - w.x, p.z - w.z));
    }
  }
  return most;
};

/**
 * The ability pressed, then a second in its window: the way the cars drove; the longest step of a
 * car from then till the traffic has caught up; a second of catching up; a second after it.
 */
const overdrive = (kairos: boolean) => {
  const sim = street(kairos);
  const from = places(sim);
  sim.step(input({ ability: true }));
  run(sim, 59);
  const inWindow = ways(from, sim);
  const active = sim.domain.ability.activeTime;
  const jump = longestStep(sim, steps(OVERDRIVE.duration - 1));
  const caught = places(sim);
  run(sim, steps(1));
  const catching = ways(caught, sim);
  run(sim, steps(CATCH_UP));
  const tail = places(sim);
  run(sim, steps(1));
  return { inWindow, active, jump, catching, afterWindow: ways(tail, sim) };
};

/** Where every car of `a` stands off where it stands in `b` (m), and how many there are in each. */
const offsets = (a: Simulation, b: Simulation): { most: number; a: number; b: number; both: number } => {
  const pa = places(a);
  const pb = places(b);
  const both = [...pa].flatMap(([id, p]) => {
    const q = pb.get(id);
    return q ? [Math.hypot(p.x - q.x, p.z - q.z)] : [];
  });
  return { most: Math.max(0, ...both), a: pa.size, b: pb.size, both: both.length };
};

describe("the Kairos overclock and the street's traffic (G-1015)", () => {
  const plain = overdrive(false);
  const slowed = overdrive(true);

  it("slows the cars to the overdrive's time scale in its window", () => {
    expect(slowed.active).toBeGreaterThan(0);
    expect(plain.active).toBe(0);
    const { ratio, cars } = medianRatio(slowed.inWindow, plain.inWindow);
    expect(cars).toBeGreaterThan(10);
    // A car speeding up or braking (a queue, a turn) at the press drives a little off the scale.
    expect(ratio).toBeGreaterThan(OVERDRIVE.enemyTimeScale * 0.95);
    expect(ratio).toBeLessThan(OVERDRIVE.enemyTimeScale * 1.05);
  });

  it("holds a car's fright at a shot longer, by as much as the world is slowed (G-2036)", () => {
    /** What is left of each frightened car's panic at the shot and a second after it, the overdrive pressed just before or not. */
    const frights = (press: boolean) => {
      const sim = street(true);
      // To the kerb by the car nearest to her, so the shot is in its earshot (45 m).
      const her = sim.player()!.position;
      const cars = [...sim.world].filter((e): e is Car => e.vehicle !== undefined && !e.vehicle.patrol);
      const car = cars.reduce((a, b) => (Math.hypot(b.position.x - her.x, b.position.z - her.z) < Math.hypot(a.position.x - her.x, a.position.z - her.z) ? b : a));
      teleportPlayer(sim, ground(car.position.x + 15 * Math.cos(car.yaw), car.position.z - 15 * Math.sin(car.yaw)), car.yaw);
      sim.step(input({ ability: press }));
      const panics = () => new Map([...sim.world].flatMap((e) => (e.vehicle?.panic ? [[e.id, { ...e.vehicle.panic }] as const] : [])));
      for (let i = 0; i < 30 && panics().size === 0; i++) sim.step(input({ fire: true }));
      const from = panics();
      run(sim, steps(1));
      expect(sim.domain.ability.activeTime > 0).toBe(press);
      const to = panics();
      return [...from].map(([id, was]) => was.left - to.get(id)!.left);
    };
    const [plainFrights, slowFrights] = [frights(false), frights(true)];
    expect(plainFrights.length).toBeGreaterThan(0);
    expect(slowFrights.length).toBeGreaterThan(0);
    for (const spent of plainFrights) expect(spent).toBeCloseTo(1, 6);
    for (const spent of slowFrights) expect(spent).toBeCloseTo(OVERDRIVE.enemyTimeScale, 6);
  });

  it("jumps no car, catches up at a car's hurry and then drives at the day's pace", () => {
    // A step at a main road's 50 km/h is 0.23 m, at its hurry 0.30; a jump back onto the timetable is metres.
    expect(slowed.jump).toBeLessThan(0.5);
    const catching = medianRatio(slowed.catching, plain.catching);
    expect(catching.ratio).toBeGreaterThan(HURRY * 0.95);
    expect(catching.ratio).toBeLessThan(HURRY * 1.05);
    const after = medianRatio(slowed.afterWindow, plain.afterWindow);
    expect(after.cars).toBeGreaterThan(10);
    expect(after.ratio).toBeGreaterThan(0.95);
    expect(after.ratio).toBeLessThan(1.05);
  });

  it("is after the catching up as if nothing had slowed it, after a load too", () => {
    // Without the overdrive a load already puts a car held up (a queue, a junction) back on its
    // timetable, metres off where it would have driven on; so each is held to the plain game.
    const [plainGame, kairosGame] = [false, true].map((kairos) => {
      const sim = street(kairos);
      sim.step(input({ ability: true }));
      run(sim, steps(OVERDRIVE.duration + CATCH_UP + 0.5));
      const loaded = Simulation.fromSnapshot(sim.snapshot(null, "t", ""), undefined, "high");
      run(sim, 120);
      run(loaded, 120);
      return { sim, loaded };
    });
    const loaded = offsets(kairosGame!.loaded, plainGame!.loaded);
    expect(loaded.a).toBeGreaterThan(10);
    expect([loaded.both, loaded.b]).toEqual([loaded.a, loaded.a]);
    expect(loaded.most).toBeLessThan(1e-6);
    // Played on, the cars stand within centimetres of the plain game's: a car's lag closes in
    // shorter and longer steps through the window and the catching up than in the plain game, and
    // what that leaves fades as a lag does (GAIN 0.5/s): at most 0.11 m two seconds on, 0.001 m twelve.
    const played = offsets(kairosGame!.sim, plainGame!.sim);
    expect([played.both, played.b]).toEqual([played.a, played.a]);
    expect(played.most).toBeLessThan(0.25);
  });

  it("slows the cars to the scanner's time scale all through a long hold (G-1018)", () => {
    // Past the most the traffic's clock falls behind (4 s, 10 s of the scanner) the timetable runs
    // on at the day's pace: before the fix a car hurried after it (HURRY) and drove at 0.78.
    const [plainRun, scanRun] = [false, true].map((scan) => {
      const sim = street(false);
      const windows: Map<number, number>[] = [];
      for (let w = 0; w < 5; w++) {
        const from = places(sim);
        run(sim, steps(4), input({ scan }));
        windows.push(ways(from, sim));
      }
      return windows;
    });
    const windows = scanRun!.map((slow, w) => medianRatio(slow, plainRun![w]!));
    const ratios = windows.map((r) => r.ratio.toFixed(3)).join(", ");
    for (const { ratio, cars } of windows) {
      expect(cars).toBeGreaterThan(10);
      expect(Math.abs(ratio - SCAN_TIME_SCALE), ratios).toBeLessThan(0.02);
    }
  });

  it("keeps the hour's number of cars through a long hold of the scanner (the day's clock)", () => {
    // From 06:34 (06:36 after the warm-up) 25 s of the scanner take the day into 07:01, the morning's
    // busier hour, and would leave a clock behind it by the time lost (10 min) in the quieter one,
    // still there at the last count (06:59 at the hurry's 1.3). 50 s from 06:20 tested the same and
    // took most of the 20 s limit on CI (G-1191).
    const at634 = (d: DomainState): DomainState => ({ ...d, clock: { seconds: Math.floor(d.clock.seconds / SECONDS_PER_DAY) * SECONDS_PER_DAY + 6 * SECONDS_PER_HOUR + 34 * 60 } });
    /** The mean number of cars round the player, once a second for six seconds after the scanner. */
    const cars = (scan: boolean): number => {
      const sim = street(false, at634);
      run(sim, steps(25), input({ scan }));
      let sum = 0;
      for (let i = 0; i < 6; i++) {
        run(sim, steps(1));
        sum += places(sim).size;
      }
      return sum / 6;
    };
    expect(SCAN_TIME_SCALE).toBeLessThan(1);
    const plainCars = cars(false);
    expect(plainCars).toBeGreaterThan(20);
    // Cars come and go round the player by a few either way from second to second.
    expect(cars(true) / plainCars).toBeGreaterThan(0.9);
  });
});
