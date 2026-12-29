import { type DomainState, type HeatState, NO_HEAT, type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { CALL_REACH } from "../src/content/police-reach";
import { SECURITY_ENTRIES } from "../src/content/devices";
import { patrolBeats } from "../src/world/police-patrol";
import { CHASE_NEAR, CHASE_SECONDS, CHASE_UNITS, chaseLacks, joinedUnits, onTheHunt, seenAway } from "../src/world/police-chase";
import { type PoliceDispatch, type PoliceUnit, callPolice, freshDispatch } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { lanePointsNear, nearestLanePoint } from "../src/world/police-lanes";
import { poseOn } from "../src/world/police-driver";
import { carAt, run, teleportPlayer } from "./helpers";
import { placeEntity } from "../src/world/vehicle/world-car";
import { securityKey } from "../src/world/reinforcements";

/*
 * Tessen's hunt by its patrol cars (ADR-0116 stage 6b), on Grafa on the Nabrzeże: while Tessen hunts her the
 * level sends its number of cars (1, 2, 3) to where she was last seen, with the siren on the way; on foot the
 * crew gets out there, after her in a car they stay in; Tessen's men on foot wait for the crews on their way;
 * a unit keeps the place while she was last seen near it, goes after her once seen farther, and, the hunt
 * over, goes back to its beat `CHASE_SECONDS` after. Traffic off: a unit's driver gives way to it, and the
 * patrols drive at any density (G-1147).
 */

const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;
const STEP = 1 / 60;

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

const load = (save: SaveSnapshot): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(save)) as SaveSnapshot, undefined, "off", "off");

/** `s` m along Grafa's lane, `aside` m right of it. */
const onGrafa = (s: number, aside = 0): Vec3 => {
  const p = lanePose(GRAFA, s, aside);
  return ground(p.x, p.z, 0.05);
};

/** A game of seed `seed`, she on foot 7 m right of Grafa's lane 240 m along it, facing along it. */
const game = (seed: number): Simulation => {
  const sim = load({ ...tenOClock(), seed });
  teleportPlayer(sim, onGrafa(240, 7), lanePose(GRAFA, 240, 7).yaw);
  sim.step();
  return sim;
};

const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const tessen = (level: HeatState["level"], at: Vec3): HeatState => ({ level, faction: "tessen", searching: false, lastKnown: at, searchLeft: 60, cooldown: 0 });
/** The heat held at `heat` (her escape is not this test's), for `steps` steps or till `until`; the steps taken. */
const held = (sim: Simulation, heat: HeatState, steps: number, until: () => boolean = () => false): number => {
  for (let i = 1; i <= steps; i++) {
    holder(sim).domain = { ...holder(sim).domain, heat };
    sim.step();
    if (until()) return i;
  }
  return steps;
};

const units = (sim: Simulation): PoliceUnit[] => sim.session.police.units;
/** The level's first unit: not a patrol that joined on seeing her (stage 8b; seed 9 on foot, unit 5 on Grafa). */
const levelUnit = (sim: Simulation): PoliceUnit | undefined => units(sim).find((u) => !joinedUnits(sim.domain.flags).includes(u.id));
// The world's queries, not a walk over all of it every step (the tests' time, ADR-0046).
const carOf = (sim: Simulation, u: PoliceUnit): Entity | undefined => sim.world.with("car", "police").entities.find((e) => e.id === u.id);
const tessenMen = (sim: Simulation): Entity[] => sim.world.with("security").entities.filter((e) => e.faction === "tessen");
/** Tessen's men not of a car's crew: on foot from its entries (a car that joined on seeing her has its crew out early, stage 8b). */
const onFootMen = (sim: Simulation): Entity[] => tessenMen(sim).filter((e) => !units(sim).some((u) => u.crew.includes(securityKey(e.security!))));
const flat = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Tessen's car's half width and half length (m, `bodySpec("tessen-hover")`). */
const HALF = { w: 1.12, l: 2.3 };
/** The gap between two cars' footprints (m; below 0 they overlap), by the separating axes of the two boxes. */
const boxGap = (a: Entity, b: Entity): number => {
  const axes = [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2].map((t) => [Math.sin(t), Math.cos(t)] as const);
  const reach = (e: Entity, [x, z]: readonly [number, number]) => {
    const [fx, fz] = [Math.sin(e.yaw), Math.cos(e.yaw)];
    return HALF.l * Math.abs(fx * x + fz * z) + HALF.w * Math.abs(fz * x - fx * z);
  };
  return Math.max(...axes.map((ax) => Math.abs((b.position.x - a.position.x) * ax[0] + (b.position.z - a.position.z) * ax[1]) - reach(a, ax) - reach(b, ax)));
};
/** The least gap between two of Tessen's cars on calls now (m; Infinity with fewer than two). */
const closest = (sim: Simulation): number => {
  const cars = sim.world.with("car", "police").entities;
  let least = Infinity;
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) least = Math.min(least, boxGap(cars[i]!, cars[j]!));
  return least;
};

/**
 * The lanes across a car of Tessen's (more than 30° off its heading) within 4 m of its middle (`CROSS_ROOM`): its half
 * length and a car of the traffic's half width. None where one parks: the traffic stops before it for good (v1742c).
 */
const crossings = (sim: Simulation): string[] =>
  sim.world.with("car", "police").entities.flatMap((c) =>
    lanePointsNear(c.position.x, c.position.z, 4)
      .filter((q) => {
        const r = TRAFFIC_ROUTES[q.route]!;
        const [a, b] = [pointAt(r.points, Math.max(0, q.s - 0.5)), pointAt(r.points, Math.min(r.length, q.s + 0.5))];
        return Math.abs((b.x - a.x) * Math.sin(c.yaw) + (b.z - a.z) * Math.cos(c.yaw)) / Math.hypot(b.x - a.x, b.z - a.z) < Math.cos(Math.PI / 6);
      })
      .map((q) => `${c.id}: ${TRAFFIC_ROUTES[q.route]!.street}#${q.route} ${q.d.toFixed(1)} m`),
  );

/** She at the wheel of a sedan standing `aside` m right of Grafa's lane `s` m along it (the rule reads only that she drives, `session.driving`). */
const atTheWheel = (sim: Simulation, s: number, aside = 4): void => {
  const p = lanePose(GRAFA, s, aside);
  const car = carAt(sim, "sedan", p.x, p.z, p.yaw);
  const e = sim.world.add({ id: 9_990_001, position: { x: p.x, y: 0, z: p.z }, prevPosition: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car });
  placeEntity(e as Entity & { car: typeof car }, car);
  teleportPlayer(sim, onGrafa(s, Math.max(aside, 7)), p.yaw);
  sim.session.driving = e.id;
};

describe("the hunt by Tessen's patrol cars (ADR-0116 stage 6b)", () => {
  it("each level sends its number of cars to where she was last seen, their sirens on", () => {
    for (const level of [1, 2, 3] as const) {
      const sim = game(3);
      const at = onGrafa(240);
      held(sim, tessen(level, at), 90);
      const out = units(sim);
      expect(out.length, `level ${level}`).toBe(CHASE_UNITS[level]);
      expect(out.every((u) => u.stage === "respond" && flat(u.call.at, at) < 1e-9)).toBe(true);
    }
  });

  it("no car goes where she was last seen farther than CHASE_LANE off a lane", () => {
    // Within 70 m of her (240 m along Grafa), the point nearest her as far from the nearest lane (any) as wanted: 2 m short of it and past it.
    const off = (d: number): Vec3 => {
      const her = onGrafa(240, 7);
      for (let r = 0; r <= 70; r++)
        for (let k = 0; k < 64; k++) {
          const [x, z] = [her.x + r * Math.sin((k * Math.PI) / 32), her.z + r * Math.cos((k * Math.PI) / 32)];
          if (Math.abs(nearestLanePoint(x, z)!.d - d) < 0.5) return ground(x, z, 0.05);
        }
      throw new Error(`no point ${d} m off the lanes`);
    };
    const cases: [string, Vec3, Vec3, number][] = [
      ["on the lane", onGrafa(240), onGrafa(240, 7), 1],
      // `CHASE_LANE` (30 m) between them.
      ["28 m off the lanes", off(28), onGrafa(240, 7), 1],
      ["32 m off the lanes", off(32), onGrafa(240, 7), 0],
    ];
    for (const [name, at, her, cars] of cases) {
      const sim = game(3);
      teleportPlayer(sim, her, 0);
      held(sim, tessen(1, at), 90);
      expect(units(sim).length, name).toBe(cars);
    }
  });

  /** On foot, seed `seed`: the car parks by the place, its crew gets out, Tessen's men on foot wait for it; it keeps the place past `CHASE_SECONDS` while she was seen near. */
  const onFoot = (seed: number): void => {
    {
      const sim = game(seed);
      // She was last seen on Grafa 240 m along it; she is 70 m on (within the call's reach), out of the crew's sight.
      teleportPlayer(sim, onGrafa(310, 7), lanePose(GRAFA, 310, 7).yaw);
      const at = onGrafa(240, 3);
      let early = 0;
      const steps = held(sim, tessen(1, at), 90 * 60, () => {
        const u = levelUnit(sim);
        if (u && (u.stage === "respond" || u.stage === "arrive")) early = Math.max(early, onFootMen(sim).length);
        return u?.stage === "engage";
      });
      const u = levelUnit(sim)!;
      expect(u.stage, `seed ${seed}`).toBe("engage");
      expect(steps * STEP).toBeLessThan(60);
      expect(flat(carOf(sim, u)!.position, at)).toBeLessThan(10);
      expect(u.crew).toHaveLength(2);
      // Nobody on foot of Tessen's came before its crew.
      expect(early, `seed ${seed}`).toBe(0);
      held(sim, tessen(1, at), (CHASE_SECONDS + 1) * 60);
      expect(u.stage).toBe("engage");
    }
  };

  it("on foot: the car parks by the place, its crew gets out, Tessen's men on foot wait for it; it keeps the place while she was seen near (seed 3)", () => onFoot(3));
  it("on foot: the same with seed 9", () => onFoot(9));

  /** Seed 3, she at the wheel 70 m on (within the call's reach: no crew gets out, none is waited for at `remount`); the car at its place on Grafa 240 m along it. */
  const atItsPlace = (): { sim: Simulation; u: PoliceUnit } => {
    const sim = game(3);
    atTheWheel(sim, 310, 7);
    held(sim, tessen(1, onGrafa(240, 3)), 90 * 60, () => units(sim)[0]?.stage === "engage");
    const u = units(sim)[0]!;
    expect(u.stage).toBe("engage");
    return { sim, u };
  };

  // Two tests, not one: one was 10.6 s on CI, over half its limit (#1742).
  it("seen farther than CHASE_NEAR from its place, it goes after her with its siren; seen nearer, it keeps the place", () => {
    const { sim, u } = atItsPlace();
    // Seen 40 m on, within its reach: it keeps the place.
    held(sim, tessen(1, onGrafa(280, 3)), 120);
    expect(u.stage).toBe("engage");
    // Seen 80 m on: it drives there.
    const away = onGrafa(320, 3);
    held(sim, tessen(1, away), 40 * 60, () => u.stage === "respond");
    expect(u.stage).toBe("respond");
    expect(flat(u.call.at, away)).toBeLessThan(1e-9);
  });

  it("the hunt over, it keeps its place CHASE_SECONDS more, then goes back to its beat", () => {
    const { sim, u } = atItsPlace();
    holder(sim).domain = { ...holder(sim).domain, heat: NO_HEAT };
    let t = 0;
    for (; t < 30 * 60 && u.stage === "engage"; t++) sim.step();
    expect(u.stage).toBe("remount");
    // `CHASE_SECONDS`: 10 s.
    expect(t * STEP).toBeGreaterThan(10 - 0.05);
    expect(t * STEP).toBeLessThan(10 + 0.05);
  });

  it("by W-3's entries, where a car gets to her, no man of Tessen's comes on foot: its support is the car's crew (the user's decision of 13.12)", () => {
    const sim = game(3);
    // The entry of the security's by W-3 nearest a lane of cars (past the 12 m the men keep from her): she on the lane's point nearest it, her back to it.
    const [entry, lane] = SECURITY_ENTRIES.filter((p) => p.x > 2000)
      .map((p) => [p, nearestLanePoint(p.x, p.z)!] as const)
      .filter(([, l]) => l.d > 14)
      .sort((a, b) => a[1].d - b[1].d)[0]!;
    const her = lanePose(TRAFFIC_ROUTES[lane.route]!, lane.s, 0);
    teleportPlayer(sim, ground(her.x, her.z, 0.05), Math.atan2(her.x - entry.x, her.z - entry.z));
    const heat = tessen(1, sim.player()!.position);
    held(sim, heat, 120, () => units(sim).length > 0);
    expect(units(sim)).toHaveLength(1);
    for (const e of tessenMen(sim)) sim.world.remove(e);
    sim.session.watch.reinforce = 0;
    let foot = 0;
    held(sim, heat, 60 * 60, () => {
      const u = units(sim)[0];
      if (u?.stage === "respond" || u?.stage === "arrive") foot = Math.max(foot, tessenMen(sim).length);
      return u?.stage === "dismount";
    });
    expect(units(sim)[0]?.stage).toBe("dismount");
    expect(foot).toBe(0);
  });

  it("by W-3, she last seen 93 and 124 m off along her lane (past the call's reach): Tessen's support comes by car to the reach's edge, none on foot (seeds 2 and 3, v1742c)", () => {
    for (const seed of [2, 3])
      for (const off of [93, 124]) {
        const name = `seed ${seed}, ${off} m`;
        const sim = game(seed);
        const [entry, lane] = SECURITY_ENTRIES.filter((p) => p.x > 2000)
          .map((p) => [p, nearestLanePoint(p.x, p.z)!] as const)
          .filter(([, l]) => l.d > 14)
          .sort((a, b) => a[1].d - b[1].d)[0]!;
        const r = TRAFFIC_ROUTES[lane.route]!;
        const her = lanePose(r, lane.s, 0);
        teleportPlayer(sim, ground(her.x, her.z, 0.05), Math.atan2(her.x - entry.x, her.z - entry.z));
        const seen = lanePose(r, lane.s + off <= r.length ? lane.s + off : lane.s - off, 0);
        const at = ground(seen.x, seen.z, 0.05);
        expect(flat(at, sim.player()!.position), name).toBeGreaterThan(CALL_REACH);
        let foot = 0;
        held(sim, tessen(3, at), 3 * 60, () => {
          foot = Math.max(foot, tessenMen(sim).length);
          return false;
        });
        // Before: 4 of Tessen's on foot at once, no car (the call was farther than `CALL_REACH` from her).
        expect(foot, name).toBe(0);
        expect(units(sim).length, name).toBeGreaterThan(0);
        // Each to the lane by the reach's edge, within the ring of lanes the searches read, its crew to walk on to the place.
        for (const u of units(sim)) {
          expect(flat(u.call.at, at), name).toBeLessThan(1e-9);
          const end = poseOn(u.path, u.path.length);
          expect(Math.hypot(end.x - her.x, end.z - her.z), name).toBeLessThan(CALL_REACH + 3);
        }
      }
  });

  it("after her in a car, the crew stays in", () => {
    const sim = game(3);
    atTheWheel(sim, 300);
    const at = onGrafa(240, 3);
    let crew = 0;
    held(sim, tessen(1, at), 90 * 60, () => {
      crew = Math.max(crew, units(sim)[0]?.crew.length ?? 0);
      return units(sim)[0]?.stage === "engage";
    });
    expect(units(sim)[0]?.stage).toBe("engage");
    expect(crew).toBe(0);
  });

  /** The games of the hunts below by seed: on their way to the place (`steps` of the hunt played, the least gap so far), at it, and off it. */
  const coming = new Map<number, { readonly sim: Simulation; steps: number; worst: number }>();
  const [placed, left] = [new Map<number, Simulation>(), new Map<number, Simulation>()];
  const allAt = (sim: Simulation, level: 2 | 3): boolean => units(sim).length === CHASE_UNITS[level] && units(sim).every((u) => u.stage === "engage");
  /** The hunt's cars of `level` on their way to her place on Grafa (seed `seed`), till `seconds` of it or all are at it. */
  const drive = (seed: number, level: 2 | 3, seconds: number) => {
    let way = coming.get(seed);
    if (!way) {
      // She at the wheel 60 m on: the cars and their places are this test's, not their crews (none gets out).
      const sim = game(seed);
      atTheWheel(sim, 300, 7);
      coming.set(seed, (way = { sim, steps: 0, worst: Infinity }));
    }
    const { sim } = way;
    const now = way;
    now.steps += held(sim, tessen(level, onGrafa(240)), seconds * 60 - now.steps, () => {
      now.worst = Math.min(now.worst, closest(sim));
      return allAt(sim, level);
    });
    return now;
  };
  /** All at it within 60 s, never one through another. */
  const drivenTo = (seed: number, level: 2 | 3): void => {
    const name = `seed ${seed}, heat ${level}`;
    const { sim, steps, worst } = drive(seed, level, 75);
    coming.delete(seed);
    expect(allAt(sim, level), name).toBe(true);
    expect(steps * STEP, name).toBeLessThan(60);
    // No two bodies overlap (their boxes' gap below 0): parked in a row, metres apart (before: 0.00 m, on one spot).
    // Stage 6c: one stops `SEPARATION` (6 m) behind another of Tessen's, so none comes within 5 m (before: 3.26 m with seeds 1 and 3).
    expect(worst, name).toBeGreaterThan(5);
    // None on the crossing with Mełgiewska 8 m short of the place (before: the second at 232-233 m, its lanes 0.8-1.6 m off).
    expect(crossings(sim), name).toEqual([]);
    placed.set(seed, sim);
  };
  /** The hunt over, all of them off the place `CHASE_SECONDS` after. */
  const leave = (seed: number, level: 2 | 3): void => {
    if (!placed.has(seed)) drivenTo(seed, level);
    const sim = placed.get(seed)!;
    placed.delete(seed);
    holder(sim).domain = { ...holder(sim).domain, heat: NO_HEAT };
    run(sim, (CHASE_SECONDS + 1) * 60);
    expect(units(sim)).toHaveLength(CHASE_UNITS[level]);
    expect(units(sim).map((u) => u.stage), `seed ${seed}, heat ${level}`).toEqual(units(sim).map(() => "remount"));
    left.set(seed, sim);
  };
  /** And back to their beats once she is gone. */
  const goHome = (seed: number, level: 2 | 3): void => {
    if (!left.has(seed)) leave(seed, level);
    const sim = left.get(seed)!;
    left.delete(seed);
    // She gone two kilometres off: none of them left out.
    sim.session.driving = null;
    const far = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Plac Zamkowy")!.route]!;
    const p = lanePose(far, 30, 6);
    teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
    for (let t = 0; t < 90 * 60 && units(sim).length > 0; t++) sim.step();
    expect(units(sim), `seed ${seed}, heat ${level}`).toHaveLength(0);
  };

  // One run a seed over three or four tests, the next going on with the simulation of the one before, or playing it from the
  // start when it runs alone (G-2248: whole, seed 2's took 15 s of 20 on CI).
  describe.each([[1, 2], [2, 3], [3, 3]] as const)("with her in a car, seed %i, heat %i", (seed, level) => {
    it("for its first 20 s its cars keep apart, not all at the place yet", () => {
      expect(drive(seed, level, 20).worst).toBeGreaterThan(5);
      expect(coming.get(seed)!.steps).toBe(20 * 60);
    });
    it("they get to the place apart", () => drivenTo(seed, level));
    it("they leave it after the hunt", () => leave(seed, level));
    if (seed === 2) it("and all go back to their beats", () => goHome(seed, level));
  });

  /**
   * On foot at the end of Grafa (seed `seed`, heat 3), she 57 m short of where she was seen, facing the place: the
   * three on their way, held at heat 3 till all are at it, at most a minute, the least gap between two of them so
   * far. Played on to `seconds` and kept in memory (G-1816): each run is split over two tests, the second going
   * on with the first's simulation, or playing it from the start when it runs alone; the steps are the run's.
   */
  const ends = new Map<number, { sim: Simulation; seen: number; steps: number; worst: number; done: boolean }>();
  const toTheEnd = (seed: number, seconds: number) => {
    let r = ends.get(seed);
    if (!r) {
      const sim = game(seed);
      const seen = GRAFA.length - 3;
      teleportPlayer(sim, onGrafa(seen - 57, 7), lanePose(GRAFA, seen - 57, 7).yaw);
      ends.set(seed, (r = { sim, seen, steps: 0, worst: Infinity, done: false }));
    }
    const run = r;
    const all = () => units(run.sim).length === 3 && units(run.sim).every((u) => u.stage === "engage");
    const left = Math.min(seconds, 60) * 60 - run.steps;
    if (!run.done && left > 0) {
      run.steps += held(run.sim, tessen(3, onGrafa(run.seen)), left, () => {
        run.worst = Math.min(run.worst, closest(run.sim));
        return all();
      });
      run.done = all();
    }
    if (seconds >= 60) ends.delete(seed);
    return run;
  };

  /** The three get there in a row in the order they come, none through another. */
  const atTheEnd = (seed: number): void => {
    const { sim, worst } = toTheEnd(seed, 60);
    expect(units(sim).map((u) => u.stage), `seed ${seed}`).toEqual(["engage", "engage", "engage"]);
    expect(worst, `seed ${seed}`).toBeGreaterThan(0.5);
    expect(crossings(sim), `seed ${seed}`).toEqual([]);
  };

  // Seed 3 comes in about 41 s (2486 steps): its first 25 s apart (G-1816: the whole went past 75% of the limit on CI;
  // the steps grow dearer as the cars come in, so 25 s is about half the time).
  it.each([2, 3])("on foot at the end of Grafa, seed %i, its first 25 s: none of the three through another", (seed) => {
    expect(toTheEnd(seed, 25).worst).toBeGreaterThan(0.5);
  });
  it.each([2, 3])("on foot at the end of Grafa, three cars at heat 3 park in a row in the order they come (seed %i)", (seed) => atTheEnd(seed));

  it("heat 3 dropped to 1: of the three cars at the place the one of the lowest id keeps it and goes after her, the other two go back", () => {
    // She at the wheel 90 m on (within the call's reach): no crew gets out, so none is waited for at `remount`.
    const sim = game(3);
    atTheWheel(sim, 330);
    const at = onGrafa(260);
    held(sim, tessen(3, at), 75 * 60, () => units(sim).length === 3 && units(sim).every((u) => u.stage === "engage"));
    expect(units(sim).map((u) => u.stage)).toEqual(["engage", "engage", "engage"]);
    const first = Math.min(...units(sim).map((u) => u.id));
    // The two past the level's one finish their call (`CHASE_SECONDS`) and go back to their beats.
    held(sim, tessen(1, at), (CHASE_SECONDS + 1) * 60);
    expect(units(sim).filter((u) => u.stage === "engage").map((u) => u.id)).toEqual([first]);
    // Seen 80 m on meanwhile, before her car: the level's one goes after her, the two do not.
    const away = onGrafa(340, 3);
    expect(units(sim).filter((u) => u.stage === "remount" || u.stage === "return")).toHaveLength(2);
    const going = () => units(sim).filter((u) => u.stage !== "return");
    held(sim, tessen(1, away), 40 * 60, () => going().length === 1 && going()[0]!.stage === "respond");
    const out = going();
    expect(out.map((u) => u.id)).toEqual([first]);
    expect(flat(out[0]!.call.at, away)).toBeLessThan(1e-9);
  });

  it("saved on the way to her, the loaded hunt goes on as the one played on (seed 3, heat 2 left to run down)", () => {
    const sim = game(3);
    holder(sim).domain = { ...holder(sim).domain, heat: tessen(2, onGrafa(240, 3)) };
    for (let i = 0; i < 60; i++) sim.step();
    expect(units(sim).map((u) => u.stage)).toEqual(["respond", "respond"]);
    const loaded = load(sim.snapshot(null, "t", ""));
    const trace = (s: Simulation): string => JSON.stringify({ police: s.snapshot(null, "t", "").police ?? null, heat: s.domain.heat });
    for (let i = 1; i <= 600; i++) {
      sim.step();
      loaded.step();
      if (i % 120 === 0) expect(trace(loaded), `step ${i}`).toBe(trace(sim));
    }
  });

  it("the rules: the level's cars once a second, its place kept within CHASE_NEAR", () => {
    const at = ground(0, 0);
    const d: PoliceDispatch = freshDispatch();
    expect(chaseLacks(d, tessen(3, at), 120, STEP)).toBe(3);
    expect(chaseLacks(d, tessen(3, at), 121, STEP)).toBe(0);
    expect(chaseLacks(d, { ...tessen(3, at), faction: "hebi" }, 120, STEP)).toBe(0);
    callPolice(d, at, CHASE_SECONDS);
    expect(onTheHunt(d)).toBe(1);
    expect(chaseLacks(d, tessen(2, at), 60, STEP)).toBe(1);
    const unit = { call: { at, kind: "secure" as const, seconds: CHASE_SECONDS } };
    expect(seenAway(unit, tessen(1, ground(CHASE_NEAR - 0.1, 0)))).toBe(false);
    expect(seenAway(unit, tessen(1, ground(CHASE_NEAR + 0.1, 0)))).toBe(true);
    expect(seenAway(unit, { ...tessen(1, ground(CHASE_NEAR + 0.1, 0)), faction: "hebi" })).toBe(false);
  });
});
