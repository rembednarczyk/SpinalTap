import { type DomainState, type HeatState, NO_HEAT, type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { CALL_REACH } from "../src/content/police-reach";
import { SECURITY_ENTRIES } from "../src/content/devices";
import { patrolBeats } from "../src/world/police-patrol";
import { CHASE_NEAR, CHASE_SECONDS, CHASE_UNITS, chaseLacks, crewsComing, onTheHunt, seenAway } from "../src/world/police-chase";
import { type PoliceDispatch, type PoliceUnit, callPolice, freshDispatch } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { nearestLanePoint } from "../src/world/police-lanes";
import { carAt, teleportPlayer } from "./helpers";
import { placeEntity } from "../src/world/vehicle/world-car";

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
const carOf = (sim: Simulation, u: PoliceUnit): Entity | undefined => [...sim.world].find((e) => e.id === u.id && e.car !== undefined);
const tessenMen = (sim: Simulation): Entity[] => [...sim.world].filter((e) => e.security !== undefined && e.faction === "tessen");
const flat = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.z - b.z);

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

  it("no car goes where she was last seen farther than CHASE_LANE off a lane, or farther than the call's reach from her", () => {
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
      [`she ${CALL_REACH + 5} m on`, onGrafa(240), onGrafa(240 + CALL_REACH + 5), 0],
    ];
    for (const [name, at, her, cars] of cases) {
      const sim = game(3);
      teleportPlayer(sim, her, 0);
      held(sim, tessen(1, at), 90);
      expect(units(sim).length, name).toBe(cars);
    }
  });

  it("on foot: the car parks by the place, its crew gets out, Tessen's men on foot wait for it; it keeps the place while she was seen near (seeds 3, 9)", () => {
    for (const seed of [3, 9]) {
      const sim = game(seed);
      // She was last seen on Grafa 240 m along it; she is 70 m on (within the call's reach), out of the crew's sight.
      teleportPlayer(sim, onGrafa(310, 7), lanePose(GRAFA, 310, 7).yaw);
      const at = onGrafa(240, 3);
      let early = 0;
      const steps = held(sim, tessen(1, at), 90 * 60, () => {
        const u = units(sim)[0];
        if (u && (u.stage === "respond" || u.stage === "arrive")) early = Math.max(early, tessenMen(sim).length);
        return u?.stage === "engage";
      });
      const u = units(sim)[0]!;
      expect(u.stage, `seed ${seed}`).toBe("engage");
      expect(steps * STEP).toBeLessThan(60);
      expect(flat(carOf(sim, u)!.position, at)).toBeLessThan(10);
      expect(u.crew).toHaveLength(2);
      // Nobody on foot of Tessen's came before its crew.
      expect(early, `seed ${seed}`).toBe(0);
      held(sim, tessen(1, at), (CHASE_SECONDS + 5) * 60);
      expect(u.stage).toBe("engage");
    }
  });

  it("seen farther than CHASE_NEAR from its place, it goes after her; the hunt over, it goes back to its beat CHASE_SECONDS after", () => {
    const sim = game(3);
    teleportPlayer(sim, onGrafa(310, 7), lanePose(GRAFA, 310, 7).yaw);
    const at = onGrafa(240, 3);
    held(sim, tessen(1, at), 90 * 60, () => units(sim)[0]?.stage === "engage");
    const u = units(sim)[0]!;
    // Seen 40 m on, within its reach: it keeps the place.
    held(sim, tessen(1, onGrafa(280, 3)), 120);
    expect(u.stage).toBe("engage");
    // Seen 80 m on: its crew back in (or left behind, `CREW_WAIT`), it drives there with its siren. She 60 m past that, out of its crew's sight.
    const away = onGrafa(320, 3);
    teleportPlayer(sim, onGrafa(380, 7), lanePose(GRAFA, 380, 7).yaw);
    held(sim, tessen(1, away), 40 * 60, () => u.stage === "respond");
    expect(u.stage).toBe("respond");
    expect(flat(u.call.at, away)).toBeLessThan(1e-9);
    held(sim, tessen(1, away), 90 * 60, () => u.stage === "engage");
    expect(u.stage).toBe("engage");
    // The hunt over: CHASE_SECONDS more at the place, then back in.
    holder(sim).domain = { ...holder(sim).domain, heat: NO_HEAT };
    let t = 0;
    for (; t < 30 * 60 && u.stage === "engage"; t++) sim.step();
    expect(u.stage).toBe("remount");
    // `CHASE_SECONDS`: 10 s.
    expect(t * STEP).toBeGreaterThan(10 - 0.05);
    expect(t * STEP).toBeLessThan(10 + 0.05);
  });

  it("by W-3's entries, Tessen's men on foot wait for the crew of the car on its way to her", () => {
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

  it("after her in a car, the crew stays in", () => {
    const sim = game(3);
    const p = lanePose(GRAFA, 300, 4);
    const car = carAt(sim, "sedan", p.x, p.z, p.yaw);
    const e = sim.world.add({ id: 9_990_001, position: { x: p.x, y: 0, z: p.z }, prevPosition: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car });
    placeEntity(e as Entity & { car: typeof car }, car);
    teleportPlayer(sim, onGrafa(300, 7), p.yaw);
    sim.session.driving = e.id;
    const at = onGrafa(240, 3);
    let crew = 0;
    held(sim, tessen(1, at), 90 * 60, () => {
      crew = Math.max(crew, units(sim)[0]?.crew.length ?? 0);
      return units(sim)[0]?.stage === "engage";
    });
    expect(units(sim)[0]?.stage).toBe("engage");
    expect(crew).toBe(0);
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

  it("the rules: the level's cars once a second, its place kept within CHASE_NEAR, the crews on their way", () => {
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
    const coming = { ...freshDispatch(), units: [{ ...unit, stage: "respond" } as PoliceUnit, { ...unit, stage: "engage" } as PoliceUnit] };
    expect(crewsComing(coming, tessen(1, at), false)).toBe(2);
    expect(crewsComing(coming, tessen(1, at), true)).toBe(0);
    expect(crewsComing(coming, tessen(1, ground(CHASE_NEAR + 1, 0)), false)).toBe(0);
  });
});
