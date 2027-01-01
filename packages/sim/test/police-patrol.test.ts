import { type DomainEvents, GAME_SECONDS_PER_REAL_SECOND, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, type TrafficDensity, pointAt, projectOn } from "../src/content/traffic";
import type { SimContext } from "../src/world/context";
import { PATROL_ID_BASE, patrolAt, patrolBeats, patrolId, patrolPlan } from "../src/world/police-patrol";
import { contentSlotOf } from "../src/world/tile-entity-ids";
import { PASSERBY_ID_BASE } from "../src/world/stream-catalog";
import { POLICE_CAR_ID } from "../src/world/vehicle/police-car";
import { VEHICLE_ID_BASE, VEHICLE_IDS_PER_ROUTE, lanePose, timetable, vehicleCount } from "../src/world/traffic";
import { carToTake } from "../src/world/vehicle/car-boarding";
import { collect, run, teleportPlayer } from "./helpers";

/*
 * Tessen's patrol cars on their beats (ADR-0116 stage 4), in Lublin: two beats in each district with car
 * lanes, off the Rynek and the deptak; their ids clear of the traffic's and the tiles'; where a patrol is,
 * is its timetable, a pure function of the seed and the clock, so a load puts it back where it was and the
 * save holds nothing of it; the traffic keeps its gap behind a patrol; its crew seeing her costs heat 1
 * with Tessen hostile, makes it keep behind her some 10 s with Tessen wary, and does nothing otherwise.
 */

type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const SEED = 3;
const TURYSTYCZNA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Turystyczna")!.unit;
/**
 * Kapucyńska's beat: a residential street turned round at its dead end, one lane each way. Staszica's was till the
 * Czechówka valley (ADR-0114 E5): its dead end at the map's edge now goes on into Świętoduska, a route of no loop.
 */
const KAPUCYNSKA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Kapucyńska")!.unit;

const skipTo = (sim: Simulation, minute: number): void => {
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  const minutes = (minute - now + 1440) % 1440;
  if (minutes > 0) sim.enqueue({ type: "wait", minutes });
  sim.step();
};

/**
 * A game of `seed` with Tessen's standing at `tessen`, saved and loaded with the traffic of `density` (the full
 * by default), past `hour` (8:00) at the first minute its patrol `unit` (Turystyczna's) is mid-lane (a game
 * minute is a second of the timetables).
 */
const game = (tessen: number, seed = SEED, unit = TURYSTYCZNA, room = 250, hour = 8, density: TrafficDensity = "high"): Simulation => {
  const sim = Simulation.create({ seed, crowd: "off", traffic: "off" });
  skipTo(sim, hm(hour));
  const length = TRAFFIC_ROUTES[patrolPlan(seed, unit).route]!.length;
  const mid = (k: number) => patrolAt(seed, unit, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => mid(i) > 40 && mid(i) < length - room)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  const snap = sim.snapshot(null, "test", "");
  return Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, reputation: { ...snap.domain.reputation, tessen } } }, undefined, "off", density);
};

const patrol = (sim: Simulation, unit: number): Vehicle | undefined => [...sim.world].find((e): e is Vehicle => e.id === patrolId(unit) && e.vehicle !== undefined);

/** She stands on a lane `s` m along it, facing `turn` off its way. */
const standOn = (sim: Simulation, route: number, s: number, turn: number): void => {
  const p = lanePose(TRAFFIC_ROUTES[route]!, s);
  teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw + turn);
};

/**
 * She waits for patrol `unit` 60 m ahead of where its timetable puts it, her back to it (a vehicle comes
 * onto the street only out of her sight, and where its lane has room: on Turystyczna's two lanes a car of
 * the lane beside can keep it off for some seconds), then stands `ahead` m before it on its lane, facing
 * `turn` off the lane's way (0: along it, her back to it).
 */
const before = (sim: Simulation, unit: number, ahead: number, turn = 0): Vehicle => {
  const at = patrolAt(sim.seed, unit, sim.clock);
  standOn(sim, at.route, at.s + 60, 0);
  for (let i = 0; i < 900 && !patrol(sim, unit); i++) sim.step();
  const p = patrol(sim, unit)!;
  standOn(sim, at.route, p.vehicle.s + ahead, turn);
  return p;
};
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const vehicles = (sim: Simulation): Vehicle[] => [...sim.world].filter((e): e is Vehicle => e.vehicle !== undefined);

describe("Tessen's patrol cars on their beats (ADR-0116 stage 4)", () => {
  it("two beats in each district with car lanes, on two streets, none in the Old Town; off the Rynek and the pedestrian streets", () => {
    const beats = patrolBeats();
    const by = (d: string) => beats.filter((b) => b.district === d).map((b) => TRAFFIC_ROUTES[b.route]!.street);
    expect(by("shinsekai-7")).toHaveLength(2);
    expect(by("targ")).toHaveLength(2);
    expect(by("doki")).toHaveLength(2);
    expect(by("kanal")).toEqual([]);
    for (const d of ["shinsekai-7", "targ", "doki"]) expect(new Set(by(d)).size).toBe(2);
    const deliveries = TRAFFIC_ROUTES.filter((r) => r.use === "deliveries");
    for (const b of beats) {
      const r = TRAFFIC_ROUTES[b.route]!;
      expect(r.use, r.id).toBe("cars");
      // Never into the deptak's ring (G-1008); one whose end turns into the next street drives on along that in her sight (G-2288).
      expect(r.ownWay ?? (r.then && TRAFFIC_ROUTES[r.then.route]!.ring), r.id).toBeUndefined();
      expect(r.length).toBeGreaterThanOrEqual(150);
      // The Rynek and the deptak by the clinic (the car lanes' own test), and no stretch down a pedestrian street:
      // within 3 m of a delivery van's lane for no longer than a crossing.
      expect(projectOn(r.points, 575, -65).d, r.id).toBeGreaterThan(100);
      expect(projectOn(r.points, 321, -80).d, r.id).toBeGreaterThan(100);
      let along = 0;
      for (let s = 0; s <= r.length; s += 1) {
        const p = pointAt(r.points, s);
        along = deliveries.some((d) => projectOn(d.points, p.x, p.z).d < 3) ? along + 1 : 0;
        expect(along, `${r.id} at ${s}`).toBeLessThanOrEqual(8);
      }
    }
  });

  it("their ids lie in their own range: above every lane's of the traffic, below Tessen's parked car and the passers-by, off the tiles' slots", () => {
    const ids = patrolBeats().map((b) => patrolId(b.unit));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toBeGreaterThanOrEqual(PATROL_ID_BASE);
      expect(id).toBeGreaterThan(VEHICLE_ID_BASE + TRAFFIC_ROUTES.length * VEHICLE_IDS_PER_ROUTE);
      expect(id).toBeLessThan(POLICE_CAR_ID);
      expect(id).toBeLessThan(PASSERBY_ID_BASE);
      expect(contentSlotOf(id)).toBeNull();
    }
  });

  it("where a patrol is, is its timetable: the same after a load, and the save holds nothing of it", () => {
    // The game, and the same game with no traffic at all, step by step alike.
    const [sim, quiet] = [game(0), Simulation.fromSnapshot(game(0).snapshot(null, "test", ""))];
    const start = patrolAt(SEED, TURYSTYCZNA, sim.clock);
    for (const g of [sim, quiet]) standOn(g, start.route, start.s + 60, 0);
    for (let i = 0; i < 900 && !patrol(sim, TURYSTYCZNA); i++) for (const g of [sim, quiet]) g.step();
    const p = patrol(sim, TURYSTYCZNA)!;
    expect(p.view).toMatchObject({ kind: "vehicle", model: "tessen-hover" });
    const plan = patrolPlan(SEED, TURYSTYCZNA);
    // On it, but for the step it drove since it came: the traffic's own (11 m/s, 0.19 m a step).
    expect(Math.abs(p.vehicle.s - timetable(plan, sim.clock).s)).toBeLessThan(0.25);
    for (const g of [sim, quiet]) standOn(g, start.route, p.vehicle.s + 70, 0);
    for (const g of [sim, quiet]) run(g, 30);
    // It saves the same bytes: nothing of the patrol (nor of the traffic) is in the save.
    const save = sim.snapshot(null, "test", "");
    expect(JSON.stringify(save)).toBe(JSON.stringify(quiet.snapshot(null, "test", "")));
    // Loaded, it comes back where the game it was saved from has it.
    const loaded = Simulation.fromSnapshot(save, undefined, "off", "high");
    for (let i = 0; i < 300 && !patrol(loaded, TURYSTYCZNA); i++) for (const g of [sim, loaded]) g.step();
    const [mine, again] = [patrol(sim, TURYSTYCZNA)!, patrol(loaded, TURYSTYCZNA)!];
    expect(again.position.x).toBeCloseTo(mine.position.x, 3);
    expect(again.position.z).toBeCloseTo(mine.position.z, 3);
    // Away from her it is its timetable: the pure function of the seed and the clock.
    const at = patrolAt(SEED, TURYSTYCZNA, loaded.clock);
    expect(Math.abs(again.vehicle.s - at.s)).toBeLessThan(0.25);
    const later = patrolAt(SEED, TURYSTYCZNA, { seconds: loaded.clock.seconds + 10 * GAME_SECONDS_PER_REAL_SECOND });
    expect(later.s).toBeCloseTo((at.s + plan.speed * 10) % TRAFFIC_ROUTES[plan.route]!.length, 6);
  });

  it("Tessen hostile, a patrol seeing her: heat 1 with Tessen hunting, no crime", () => {
    const sim = game(-60);
    const heat = collect<DomainEvents["HeatChanged"]>(sim, "HeatChanged");
    const crimes = collect<DomainEvents["CrimeReported"]>(sim, "CrimeReported");
    before(sim, TURYSTYCZNA, 30);
    for (let i = 0; i < 360 && sim.domain.heat.level === 0; i++) sim.step();
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen", searching: false });
    expect(heat).toHaveLength(1);
    expect(heat[0]).toMatchObject({ level: 1, previous: 0, faction: "tessen" });
    expect(crimes).toEqual([]);
    // Still in its sight, the hunt keeps its contact: no search, no other change of the heat.
    run(sim, 60);
    expect(sim.domain.heat).toMatchObject({ level: 1, searching: false });
    expect(heat).toHaveLength(1);
  });

  it("Tessen hostile, her behind the patrol out of its sight: nothing", () => {
    const sim = game(-60);
    const p = before(sim, TURYSTYCZNA, -12, Math.PI);
    run(sim, 300);
    expect(sim.domain.heat.level).toBe(0);
    expect(p.vehicle.patrol?.seen).toBe(0);
  });

  it("Tessen wary: the patrol slows down and keeps behind her some 10 s with no heat, then drives on, back on its timetable out of sight", () => {
    // On a street of one lane each way: on Turystyczna's two lanes a car of the lane beside drives level with
    // where its timetable has it, and it lands there (RESYNC) only once that one has gone on (the traffic's own rule).
    const sim = game(-30, SEED, KAPUCYNSKA, 150);
    const p = before(sim, KAPUCYNSKA, 30);
    const tt = () => timetable(patrolPlan(SEED, KAPUCYNSKA), sim.clock).s;
    const her = projectOn(TRAFFIC_ROUTES[p.vehicle.route]!.points, sim.player()!.position.x, sim.player()!.position.z).s;
    let steps = 0;
    let lag = 0;
    for (let i = 0; i < 1200; i++) {
      sim.step();
      const w = p.vehicle.patrol!;
      if (w.follow <= 0 && steps > 0) break;
      if (w.follow <= 0) continue;
      // Following, she looks aside: at its end she sees neither it nor where its timetable has it.
      if (steps++ === 0) teleportPlayer(sim, sim.player()!.position, sim.player()!.yaw + Math.PI / 2);
      lag = tt() - p.vehicle.s;
      // It keeps behind her (her standing on its way): it never goes round her as it would after 2.5 s.
      expect(her - p.vehicle.s).toBeGreaterThan(p.vehicle.half.l);
    }
    expect(steps / 60).toBeCloseTo(10, 0);
    expect(sim.domain.heat.level).toBe(0);
    expect(lag).toBeGreaterThan(40);
    for (let i = 0; i < 120 && Math.abs(tt() - p.vehicle.s) > 1; i++) sim.step();
    expect(Math.abs(tt() - p.vehicle.s)).toBeLessThan(1);
    expect(p.vehicle.patrol).toMatchObject({ follow: 0, cap: Infinity });
  });

  it("keeps its beat at night, when its lane's own vehicles have gone for the hour (1:00 on Kapucyńska)", () => {
    const sim = game(0, SEED, KAPUCYNSKA, 150, 1);
    // At 1:00 Kapucyńska's lane drives none of its own: a lane's vehicle past the hour's count goes out of sight.
    expect(vehicleCount(SEED, patrolPlan(SEED, KAPUCYNSKA).route, "high", sim.clock)).toBe(0);
    // Her back to it: out of her sight, a lane's spare vehicle would go at the next look and come back new.
    const p = before(sim, KAPUCYNSKA, 30);
    for (let i = 0; i < 300; i++) {
      sim.step();
      expect(patrol(sim, KAPUCYNSKA)).toBe(p);
    }
  });

  it("Tessen neutral: a patrol seeing her does nothing, and its crew takes no fright at a shot", () => {
    const sim = game(0);
    const p = before(sim, TURYSTYCZNA, 30);
    let capped = 0;
    for (let i = 0; i < 360; i++) {
      sim.step();
      if (p.vehicle.patrol!.cap < Infinity) capped++;
    }
    expect(capped).toBe(0);
    expect(p.vehicle.patrol?.seen).toBe(0);
    expect(sim.domain.heat.level).toBe(0);
    // A shot 10 m off: a car of the street stops dead or speeds off (ADR-0050), the patrol drives on.
    sim.bus.emit("Disturbance", { kind: "gunshot", at: { ...p.position, x: p.position.x + 10 }, radius: 60, sourceId: 1 });
    sim.step();
    expect(p.vehicle.panic).toBeNull();
  });

  /** Seeds whose Turystyczna patrol comes onto the street within a few seconds (with 7 a car of the lane beside keeps it off for 16 s). */
  const SEEDS = [3, 5, 9];

  /**
   * Six seconds of the patrol keeping behind her in `seed`'s game: the least gap of the traffic behind it on its lane
   * and the steps a car of it stood queued (the car behind it comes up and queues within three). Standing, its crew in
   * it: she by its side takes no car of it.
   */
  const keptBehind = (seed: number): { least: number; queued: number } => {
    const sim = game(-30, seed);
    const p = before(sim, TURYSTYCZNA, 30);
    let least = Infinity;
    let queued = 0;
    for (let i = 0, kept = 0; i < 900 && kept < 360; i++) {
      sim.step();
      if (!(p.vehicle.patrol!.follow > 0)) continue;
      kept++;
      for (const v of vehicles(sim)) {
        if (v === p || v.vehicle.route !== p.vehicle.route || v.vehicle.s > p.vehicle.s || p.vehicle.s - v.vehicle.s > 40) continue;
        least = Math.min(least, p.vehicle.s - v.vehicle.s - p.vehicle.half.l - v.vehicle.half.l);
        if (v.vehicle.v < 0.1) queued++;
      }
      if (p.vehicle.v > 0.1) continue;
      const [tx, tz] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      const side = { ...p.position, x: p.position.x + tz * (p.vehicle.half.w + 0.5), z: p.position.z - tx * (p.vehicle.half.w + 0.5) };
      expect(carToTake({ world: sim.world } as SimContext, { ...sim.player()!, position: side })).not.toBe(p);
    }
    return { least, queued };
  };
  // One test a seed and the median after them (G-1845): the three seeds in one test took 14.7-15.8 s on CI's AMD EPYC
  // 7763 runners (20.12), up to 75% of the 20 s limit, before stage 6f as after it: 1650 steps of the full traffic. Each
  // seed's run is kept for the median; a test run alone (`-t`) runs the seeds it lacks itself.
  const runs = new Map<number, { least: number; queued: number }>();
  const runOf = (seed: number): { least: number; queued: number } => {
    let r = runs.get(seed);
    if (!r) runs.set(seed, (r = keptBehind(seed)));
    return r;
  };

  it.each(SEEDS)("the traffic queues behind a patrol keeping behind her, and nobody takes a patrol car (seed %i)", (seed) => {
    expect(runOf(seed).queued).toBeGreaterThan(0);
  });

  it("the traffic keeps its gap behind a patrol keeping behind her (median of seeds 3, 5, 9)", () => {
    expect(median(SEEDS.map(runOf).map((r) => r.least))).toBeGreaterThanOrEqual(1.5);
  });

  it("drives its beat with the traffic off: it comes onto the street and on along its lane (G-1147, median of three seeds)", () => {
    // The density of the traffic is a setting of the graphics; Tessen's patrols are the game's (decision of 6.12).
    const driven = SEEDS.map((seed) => {
      const sim = game(0, seed, TURYSTYCZNA, 250, 8, "off");
      const at = patrolAt(seed, TURYSTYCZNA, sim.clock);
      standOn(sim, at.route, at.s + 60, 0);
      for (let i = 0; i < 900 && !patrol(sim, TURYSTYCZNA); i++) sim.step();
      const p = patrol(sim, TURYSTYCZNA);
      if (!p) return 0;
      const from = { ...p.position };
      run(sim, 60);
      // Still on the street, a second further along its lane: the lane's pace, 0.88 to 1 of the street's 11-12 m/s.
      return patrol(sim, TURYSTYCZNA) === p ? Math.hypot(p.position.x - from.x, p.position.z - from.z) : 0;
    });
    expect(median(driven), `driven ${driven.join(", ")} m`).toBeGreaterThan(0.5 * patrolPlan(SEED, TURYSTYCZNA).speed);
  });

  it("its crew sees her with the traffic off as with the full traffic: heat 1 with Tessen hostile (G-1147, median of three seeds)", () => {
    // Steps till the heat, she 30 m before the patrol, her back to it; none within 6 s counts as never.
    const until = (seed: number, density: TrafficDensity): number => {
      const sim = game(-60, seed, TURYSTYCZNA, 250, 8, density);
      const at = patrolAt(seed, TURYSTYCZNA, sim.clock);
      standOn(sim, at.route, at.s + 60, 0);
      for (let i = 0; i < 900 && !patrol(sim, TURYSTYCZNA); i++) sim.step();
      const p = patrol(sim, TURYSTYCZNA);
      if (!p) return Infinity;
      standOn(sim, at.route, p.vehicle.s + 30, 0);
      for (let i = 0; i < 360; i++) {
        sim.step();
        if (sim.domain.heat.level > 0) return sim.domain.heat.faction === "tessen" ? i : Infinity;
      }
      return Infinity;
    };
    const [off, full] = [SEEDS.map((seed) => until(seed, "off")), SEEDS.map((seed) => until(seed, "high"))];
    expect(median(full), `full traffic ${full.join(", ")}`).toBeLessThan(360);
    expect(median(off), `off ${off.join(", ")}`).toBeLessThan(360);
  });
});
