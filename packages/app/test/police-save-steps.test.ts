import { type DomainState, type HeatState, NO_HEAT, type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { findSchemaError } from "@seki/persistence";
import { type Entity, Simulation, ground } from "@seki/sim";
import { beforeAll, describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES } from "../../sim/src/content/traffic";
import { patrolAt, patrolBeats } from "../../sim/src/world/police-patrol";
import { type PoliceStage, callPolice } from "../../sim/src/world/police-unit";
import { lanePose } from "../../sim/src/world/traffic";
import type { CarState } from "../../sim/src/world/vehicle/state";
import { placeEntity } from "../../sim/src/world/vehicle/world-car";
import { carAt, teleportPlayer } from "../../sim/test/helpers";

/*
 * Every step of Tessen's cars out on a call or after her makes a save that loads (G-1873): the state the simulation
 * makes and the state the persistence reads back are written in two packages that do not know each other, so a step
 * apart shows only here. A call driven out, secured and driven back from; a hunt after her car and on foot, given up.
 */

const GRAFA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
const ROUTE = TRAFFIC_ROUTES[GRAFA.route]!;
/** Plac Zamkowy's beat, two kilometres off Grafa's: the units on Grafa's drive with no body. */
const FAR = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Plac Zamkowy")!.route]!;

let morning: SaveSnapshot | null = null;
/** A new game at 10:00, its street's traffic and crowd off, made once: it costs a second or two. */
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};
const load = (seed: number): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify({ ...tenOClock(), seed })) as SaveSnapshot, undefined, "off", "off");

/** What a load of a save made now would refuse (as text, as the store keeps it); null with nothing. */
const refused = (sim: Simulation): string | null => findSchemaError(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as Record<string, unknown>);

type Run = { bad: string[]; stages: Set<string>; crew: number };
const fresh = (): Run => ({ bad: [], stages: new Set(), crew: 0 });
/** A step, and the save of it with a unit out: the stages seen, the steps refused. */
const step = (sim: Simulation, run: Run): void => {
  sim.step();
  const units = sim.session.police.units;
  if (units.length === 0) return;
  for (const u of units) run.stages.add(u.stage);
  const error = refused(sim);
  if (error) run.bad.push(`tick ${sim.tick}: ${error} (${units.map((u) => `${u.stage} ${u.path.length} m`).join(", ")})`);
};

const onGrafa = (s: number, aside: number): Vec3 => {
  const p = lanePose(ROUTE, s, aside);
  return ground(p.x, p.z, 0.05);
};

/** A call 60 m on from Grafa's patrol, secured 1 s; she 20 m past it with her back to it, or two kilometres off; `dead` of its crew (0 the driver) killed once out. Till the unit is back on its beat. */
const call = (seed: number, near: boolean, dead: readonly number[] = []): Run & { back: boolean } => {
  const sim = load(seed);
  const s = (k: number) => patrolAt(seed, GRAFA.unit, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => s(i) > 60 && s(i) < ROUTE.length - 240)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  const at = patrolAt(seed, GRAFA.unit, sim.clock).s;
  const her = near ? lanePose(ROUTE, at + 80, 7) : lanePose(FAR, 30, 6);
  teleportPlayer(sim, ground(her.x, her.z, 0.05), her.yaw);
  sim.step();
  callPolice(sim.session.police, onGrafa(at + 60, 5), 1);
  const run = fresh();
  for (let i = 0; i < 60 * 60 && (i < 5 || sim.session.police.units.length > 0); i++) {
    step(sim, run);
    const u = sim.session.police.units[0];
    if (u?.stage !== "engage" || u.acts.length > 0) continue;
    for (const e of sim.world.with("security").entities)
      if (dead.includes(u.crew.indexOf(`security:${e.security.n}@${e.security.since}`))) e.health = { ...e.health!, current: 0 };
  }
  return { ...run, back: sim.session.police.units.length === 0 };
};

const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const setHeat = (sim: Simulation, heat: HeatState): void => {
  const h = holder(sim);
  h.domain = { ...h.domain, heat };
};

/**
 * Tessen at level 2 after her: her car 6 m/s along Grafa 5 s, then stopped till a car of Tessen's parks by it; she out of it
 * on foot 3 s, its crew out to her; then the hunt given up, she 60 m on with her back to them, till one is on its way back 1 s.
 */
const hunt = (seed: number): Run => {
  const sim = load(seed);
  const run = fresh();
  const p = lanePose(ROUTE, 200, 0);
  teleportPlayer(sim, onGrafa(200, 7), p.yaw);
  const car = carAt(sim, "sedan", p.x, p.z, p.yaw);
  const at = { x: p.x, y: 0, z: p.z };
  const e = sim.world.add({ id: 9_990_001, position: at, prevPosition: at, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Entity & { car: CarState };
  placeEntity(e, car);
  sim.session.driving = e.id;
  const seenAt = (lastKnown: Vec3): void => setHeat(sim, { level: 2, faction: "tessen", searching: false, lastKnown, searchLeft: 60, cooldown: 0 });
  const out = (stage: PoliceStage): boolean => sim.session.police.units.some((u) => u.stage === stage);
  const drive = (s: number, v: number): void => {
    const q = lanePose(ROUTE, s, 0);
    car.pos = { ...car.pos, x: q.x, z: q.z };
    car.vel = { x: Math.sin(q.yaw) * v, y: 0, z: Math.cos(q.yaw) * v };
    seenAt(ground(q.x, q.z, 0.05));
    step(sim, run);
  };
  for (let i = 0; i < 5 * 60; i++) drive(200 + i / 10, 6);
  for (let i = 0; i < 15 * 60 && !out("engage"); i++) drive(230, 0);
  sim.session.driving = null;
  for (let i = 0; i < 3 * 60; i++) {
    seenAt({ ...sim.player()!.position });
    step(sim, run);
  }
  run.crew = Math.max(0, ...sim.session.police.units.map((u) => u.crew.length));
  setHeat(sim, NO_HEAT);
  for (const u of sim.session.police.units) u.left = Math.min(u.left, 0);
  teleportPlayer(sim, onGrafa(290, 8), p.yaw);
  for (let i = 0; i < 15 * 60 && !out("return"); i++) step(sim, run);
  for (let i = 0; i < 60; i++) step(sim, run);
  return run;
};

/**
 * Grafa's unit, its crew just back in from a call 70 m off where it stands, goes after her last seen right by it (`recall`):
 * its way is to where it stands, and it keeps it for the whole of the call. Its steps till it goes back.
 */
const recalled = (): Run => {
  const [from, here] = [lanePose(ROUTE, 200, 0), lanePose(ROUTE, 280, 0)];
  const unit = {
    unit: GRAFA.unit,
    call: { at: ground(here.x - 70, here.z, 0), kind: "secure", seconds: 1 },
    stage: "remount",
    path: { points: [[from.x, from.z], [here.x, here.z]], speeds: [10, 10], cost: 8 },
    along: Math.hypot(here.x - from.x, here.z - from.z),
    ...{ left: 0.001, stuck: 0, ghost: 5, unseen: 0, aside: 0, blocked: 0 },
    input: { throttle: 0, brake: 1, steer: 0, handbrake: true },
  };
  const sim = Simulation.fromSnapshot(JSON.parse(JSON.stringify({ ...tenOClock(), police: { calls: [], units: [unit] } })) as SaveSnapshot, undefined, "off", "off");
  const her = lanePose(ROUTE, 280, 7);
  teleportPlayer(sim, ground(her.x, her.z, 0.05), her.yaw);
  // Half a millimetre on along its lane: one point with where it stands (`JOIN_GAP`), as two places by one corner of a lane are.
  const seen = lanePose(ROUTE, 280.0005, 0);
  setHeat(sim, { level: 1, faction: "tessen", searching: true, lastKnown: ground(seen.x, seen.z, 0), searchLeft: 60, cooldown: 0 });
  const run = fresh();
  for (let i = 0; i < 6 * 60; i++) step(sim, run);
  return run;
};

beforeAll(() => void tenOClock());

describe("every step of Tessen's cars out makes a save that loads (G-1873)", () => {
  for (const [seed, near] of [[3, true], [404, false]] as const)
    it(`a call ${near ? "by her" : "far from her"}, from the way there to the way back (seed ${seed})`, () => {
      const run = call(seed, near);
      expect(run.back).toBe(true);
      expect([...run.stages]).toEqual(["respond", "arrive", "dismount", "engage", "remount", "return"]);
      expect(run.bad).toEqual([]);
    });

  it("a call whose crew is dead, or one of the two, till its car is off the street (G-1391, seed 3)", () => {
    for (const dead of [[0, 1], [0], [1]]) {
      const run = call(3, true, dead);
      expect(run.back, dead.join()).toBe(true);
      expect([...run.stages]).toEqual(["respond", "arrive", "dismount", "engage", "remount", "return"]);
      expect(run.bad, dead.join()).toEqual([]);
    }
  });

  it("a unit sent after her where it stands already, its crew back in its car", () => {
    const run = recalled();
    for (const stage of ["respond", "arrive", "engage"]) expect([...run.stages]).toContain(stage);
    expect(run.bad).toEqual([]);
  });

  it("a hunt after her car, on foot and given up (seed 3)", () => {
    const run = hunt(3);
    for (const stage of ["respond", "engage", "remount", "return"]) expect([...run.stages]).toContain(stage);
    expect(run.crew).toBeGreaterThan(0);
    expect(run.bad).toEqual([]);
  });
});
