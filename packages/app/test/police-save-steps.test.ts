import { type DomainState, type HeatState, NO_HEAT, type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { findSchemaError } from "@seki/persistence";
import { type Entity, Simulation, ground } from "@seki/sim";
import { beforeAll, describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES } from "../../sim/src/content/traffic";
import { patrolAt, patrolBeats } from "../../sim/src/world/police-patrol";
import { callPolice } from "../../sim/src/world/police-unit";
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

type Run = { bad: string[]; stages: Set<string>; steps: number };
const fresh = (): Run => ({ bad: [], stages: new Set(), steps: 0 });
/** A step, and the save of it with a unit out: the stages seen, the steps refused. */
const step = (sim: Simulation, run: Run): void => {
  sim.step();
  const units = sim.session.police.units;
  if (units.length === 0) return;
  run.steps++;
  for (const u of units) run.stages.add(u.stage);
  const error = refused(sim);
  if (error) run.bad.push(`tick ${sim.tick}: ${error} (${units.map((u) => `${u.stage} ${u.path.length} m`).join(", ")})`);
};

const onGrafa = (s: number, aside: number): Vec3 => {
  const p = lanePose(ROUTE, s, aside);
  return ground(p.x, p.z, 0.05);
};

/** A call 60 m on from Grafa's patrol, secured 1 s; she 20 m past it with her back to it, or two kilometres off. Till the unit is back on its beat. */
const call = (seed: number, near: boolean): Run & { back: boolean } => {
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
  for (let i = 0; i < 60 * 60 && (i < 5 || sim.session.police.units.length > 0); i++) step(sim, run);
  return { ...run, back: sim.session.police.units.length === 0 };
};

const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const setHeat = (sim: Simulation, heat: HeatState): void => {
  const h = holder(sim);
  h.domain = { ...h.domain, heat };
};

/** Tessen at level 3 after her: her car 10 m/s along Grafa 10 s, stopped, she out of it on foot 4 s, then the hunt given up and the cars on their ways back 8 s. */
const hunt = (seed: number): Run => {
  const sim = load(seed);
  const run = fresh();
  const p = lanePose(ROUTE, 150, 0);
  const car = carAt(sim, "sedan", p.x, p.z, p.yaw);
  const at = { x: p.x, y: 0, z: p.z };
  const e = sim.world.add({ id: 9_990_001, position: at, prevPosition: at, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Entity & { car: CarState };
  sim.session.driving = e.id;
  const tessen = (lastKnown: Vec3): HeatState => ({ level: 3, faction: "tessen", searching: false, lastKnown, searchLeft: 60, cooldown: 0 });
  const drive = (s: number, v: number): void => {
    const q = lanePose(ROUTE, s, 0);
    const spot = ground(q.x, q.z, 0.05);
    Object.assign(car.pos, { x: q.x, z: q.z });
    Object.assign(car.vel, { x: Math.sin(q.yaw) * v, y: 0, z: Math.cos(q.yaw) * v });
    placeEntity(e, car);
    teleportPlayer(sim, spot, q.yaw);
    setHeat(sim, tessen(spot));
    step(sim, run);
  };
  for (let i = 0; i < 600; i++) drive(150 + i / 6, 10);
  for (let i = 0; i < 240; i++) drive(250, 0);
  sim.session.driving = null;
  const foot = onGrafa(250, 4);
  for (let i = 0; i < 240; i++) {
    teleportPlayer(sim, foot, 0);
    setHeat(sim, tessen(foot));
    step(sim, run);
  }
  setHeat(sim, NO_HEAT);
  for (const u of sim.session.police.units) u.left = Math.min(u.left, 0);
  teleportPlayer(sim, onGrafa(320, 8), 0);
  for (let i = 0; i < 480; i++) step(sim, run);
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

  it("a hunt after her car, on foot and given up (seed 3)", () => {
    const run = hunt(3);
    for (const stage of ["respond", "engage", "remount", "return"]) expect([...run.stages]).toContain(stage);
    expect(run.bad).toEqual([]);
  });
});
