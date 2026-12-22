import { type DomainEvents, EMPTY_INPUT, VEHICLE_SIZE, type Vec3, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { MAX_UNITS } from "../src/content/police-reach";
import { huntCar } from "../src/systems/police-call-system";
import { keepShotCars, policeCarsOf, policeHearShot, shotAtPolice } from "../src/systems/police-shots";
import type { SimContext } from "../src/world/context";
import { poseOn } from "../src/world/police-driver";
import { lanePath } from "../src/world/police-lanes";
import { patrolAt, patrolBeats, patrolId, patrolPlan } from "../src/world/police-patrol";
import type { PoliceUnit } from "../src/world/police-unit";
import { crewSeats } from "../src/world/police-seats";
import { lanePose } from "../src/world/traffic";
import { arm, collect, teleportPlayer } from "./helpers";

/*
 * A patrol car she shot through, taken off its beat out of her sight to come in on a call elsewhere (`leaveBeat`, ADR-0116
 * §4), is the same car: it drove there, as it drives on its beat (the decision of 20.12 on G-1815). Shot through again, no
 * second assault, as any shot after the first into one car; a car off the street and back on its beat from its timetable is
 * another (G-1809, `police-shots.test`). The shots go through `policeHearShot` as her trigger's do, from her eye through the
 * middle of the car.
 */

type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
type Reported = DomainEvents["CrimeReported"];

const SEED = 3;
const TURYSTYCZNA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Turystyczna")!.unit;

/** An armed game of `seed` (Tessen neutral), past 8:00 at the first minute its Turystyczna patrol is mid-lane (as `police-shots.test`). */
const game = (): Simulation => {
  const sim = arm(Simulation.create({ seed: SEED, crowd: "off", traffic: "off" }));
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  const length = TRAFFIC_ROUTES[patrolPlan(SEED, TURYSTYCZNA).route]!.length;
  const mid = (k: number) => patrolAt(SEED, TURYSTYCZNA, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => mid(i) > 40 && mid(i) < length - 250)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  return Simulation.fromSnapshot(sim.snapshot(null, "test", ""), undefined, "off", "high");
};

const patrol = (sim: Simulation): Vehicle | undefined => [...sim.world].find((e): e is Vehicle => e.id === patrolId(TURYSTYCZNA) && e.vehicle !== undefined);

/** She waits ahead of the patrol for it to come onto the street, then stands 50 m before it on its lane, her back to it. */
const before = (sim: Simulation): Vehicle => {
  const at = patrolAt(SEED, TURYSTYCZNA, sim.clock);
  const stand = (s: number) => {
    const p = lanePose(TRAFFIC_ROUTES[at.route]!, s, 0);
    teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
  };
  stand(at.s + 60);
  for (let i = 0; i < 900 && !patrol(sim); i++) sim.step();
  const p = patrol(sim)!;
  stand(p.vehicle.s + 50);
  return p;
};

/** Her shot from her eye (1.5 m over her feet) through the middle of the car at `at` (0.94 m over its feet), 5 m on past it. */
const line = (me: Vec3, at: Vec3): { from: Vec3; ends: Vec3[] } => {
  const from = { x: me.x, y: me.y + 1.5, z: me.z };
  const mid = { x: at.x, y: at.y + VEHICLE_SIZE["tessen-hover"].height / 2, z: at.z };
  const [dx, dy, dz] = [mid.x - from.x, mid.y - from.y, mid.z - from.z];
  const on = 1 + 5 / Math.hypot(dx, dy, dz);
  return { from, ends: [{ x: from.x + dx * on, y: from.y + dy * on, z: from.z + dz * on }] };
};

/** A lane's middle on a beat further than 600 m from every patrol, the call's way there longer than `NEAR_UNIT`: a unit comes in to it. */
const farGoal = (sim: Simulation): { route: number; s: number } => {
  const cars = patrolBeats().map((b) => [...sim.world].find((e) => e.id === patrolId(b.unit))?.position ?? patrolAt(SEED, b.unit, sim.clock));
  const goal = patrolBeats()
    .map((b) => ({ route: b.route, s: TRAFFIC_ROUTES[b.route]!.length / 2 }))
    .find((g) => {
      const p = lanePose(TRAFFIC_ROUTES[g.route]!, g.s, 0);
      return cars.every((c) => Math.hypot(c.x - p.x, c.z - p.z) > 600);
    });
  return goal!;
};

describe("a patrol car she shot taken off its beat to a call (`leaveBeat`) is the same car (G-1815)", () => {
  it("shot through, off its beat unseen and in as a unit elsewhere, shot through again: no second assault; another car's would be one", () => {
    const sim = game();
    const p = before(sim);
    const ctx = sim["context"](EMPTY_INPUT) as SimContext;
    const me = sim.player()!;
    const reported = collect<Reported>(sim, "CrimeReported");
    const assaults = (): number => reported.filter((r) => r.crime === "assault").length;
    const shoot = (car: Entity): void => {
      const { from, ends } = line(me.position, car.position);
      expect(shotAtPolice(policeCarsOf(ctx), from, ends, 0).hit?.id).toBe(p.id);
      policeHearShot(ctx, me, from, ends, 100);
    };
    // Shot through with `MAX_UNITS` out (none of them near): it keeps on its beat, not pulled up.
    const far = lanePath([[1e5, 1e5], [1e5 + 10, 1e5]], [10, 10]);
    const out = Array.from({ length: MAX_UNITS }, (_, i) => ({ unit: -1 - i, id: -1 - i, call: { at: { x: 1e5, y: 0, z: 1e5 }, kind: "secure", seconds: 60 }, stage: "arrive", path: far, along: 0, left: 60, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: EMPTY_INPUT, crew: [], seats: crewSeats(), acts: [] }) as unknown as PoliceUnit);
    sim.session.police.units = out;
    shoot(p);
    sim.session.police.units = [];
    expect(assaults()).toBe(1);
    expect(sim.session.street.shotCars.get(p.id)).toBe(p.vehicle);
    expect(patrol(sim)).toBe(p);
    // A hunt's car called to a lane far off: no patrol near enough, the one nearest her leaves its beat behind her back.
    const unit = huntCar(ctx, me, farGoal(sim))!;
    expect(unit.id).toBe(p.id);
    expect(patrol(sim)).toBeUndefined();
    keepShotCars(ctx);
    expect(sim.session.street.shotCars.get(p.id)).toBe(unit);
    // She stands 30 m off its way, her back to it: the unit gets its body (LOD), and she shoots it through again.
    const at = poseOn(unit.path, unit.along);
    teleportPlayer(sim, ground(at.x + at.tz * 30, at.z - at.tx * 30, 0.05), Math.atan2(at.tz, -at.tx));
    sim.step();
    const body = [...sim.world].find((e) => e.id === p.id && e.car !== undefined)!;
    expect(body).toBeDefined();
    expect(sim.session.street.shotCars.get(p.id)).toBe(unit);
    shoot(body);
    expect(assaults()).toBe(1);
    // Another car of the id (the entry gone, as one off the street and back): the same shot is an assault.
    sim.session.street.shotCars.delete(p.id);
    shoot(body);
    expect(assaults()).toBe(2);
  });
});
