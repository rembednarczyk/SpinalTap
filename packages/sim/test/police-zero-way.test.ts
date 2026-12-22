import { type PoliceUnitSnapshot, type SaveSnapshot, hm } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { wayBack } from "../src/systems/police-call-system";
import { poseOn } from "../src/world/police-driver";
import { lanePath, laneRoute } from "../src/world/police-lanes";
import { patrolBeats } from "../src/world/police-patrol";
import { PARKED_INPUT, type PoliceUnit } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * A unit of Tessen's with nowhere to go (G-1873): done with a call by its own beat's lane, its way back was one point, a
 * line of no length a save could not be loaded with. A way to where it stands is a centimetre of its lane now, and it goes
 * back to its beat as before: at once out of the player's sight, on along the lane in it.
 */

const GRAFA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
const ROUTE = TRAFFIC_ROUTES[GRAFA.route]!;

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

/** Grafa's unit `s` m along its beat, its crew just in (`remount`) on the way it came by, or as `over`; she 15 m behind it, facing it or away. */
const parked = (s: number, watching: boolean, over: Partial<PoliceUnitSnapshot> = {}): Simulation => {
  const [a, b] = [lanePose(ROUTE, s - 40, 0), lanePose(ROUTE, s, 0)];
  const unit: PoliceUnitSnapshot = {
    unit: GRAFA.unit,
    call: { at: ground(b.x, b.z, 0), kind: "secure", seconds: 1 },
    stage: "remount",
    path: { points: [[a.x, a.z], [b.x, b.z]], speeds: [ROUTE.speed, ROUTE.speed], cost: 1 },
    along: Math.hypot(b.x - a.x, b.z - a.z),
    left: 0.001,
    stuck: 0,
    ghost: 5,
    unseen: 0,
    aside: 0,
    blocked: 0,
    input: { ...PARKED_INPUT },
    ...over,
  };
  const sim = Simulation.fromSnapshot(JSON.parse(JSON.stringify({ ...tenOClock(), police: { calls: [], units: [unit] } })) as SaveSnapshot, undefined, "off", "off");
  look(sim, s, watching);
  return sim;
};
const look = (sim: Simulation, s: number, watching: boolean): void => {
  const p = lanePose(ROUTE, s - 15, 0);
  teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw + (watching ? 0 : Math.PI));
};
const unitOf = (sim: Simulation): PoliceUnit | undefined => sim.session.police.units[0];

beforeAll(() => void tenOClock());

describe("a unit of Tessen's with nowhere to go (G-1873)", () => {
  it("a way from a lane's point to itself is the last centimetre of the lane up to it, heading along it", () => {
    for (const s of [0, 123.4, ROUTE.length]) {
      const way = laneRoute({ route: GRAFA.route, s }, { route: GRAFA.route, s })!;
      const p = pointAt(ROUTE.points, s);
      const end = poseOn(way, way.length);
      expect(way.length, `at ${s}`).toBeCloseTo(0.01, 6);
      expect(way.speeds).toEqual([ROUTE.speed, ROUTE.speed]);
      expect(way.cost).toBe(0);
      expect(Math.hypot(end.x - p.x, end.z - p.z)).toBeLessThan(1e-9);
      expect(end.tx * p.tx + end.tz * p.tz).toBeCloseTo(1, 6);
    }
  });

  it("the way back from its own beat's lane has a length", () => {
    const [a, b] = [pointAt(ROUTE.points, 100), pointAt(ROUTE.points, 140)];
    const back = wayBack({ unit: GRAFA.unit, path: lanePath([[a.x, a.z], [b.x, b.z]], [10, 10]) }, b);
    expect(back?.length).toBeCloseTo(0.01, 6);
  });

  it("out of her sight it is back on its beat in the step after its crew is in; in it, it drives on along its beat", () => {
    const unseen = parked(200, false);
    unseen.step();
    expect(unitOf(unseen)?.stage).toBe("return");
    unseen.step();
    expect(unitOf(unseen)).toBeUndefined();
    const seen = parked(200, true);
    seen.step();
    seen.step();
    expect(unitOf(seen)).toMatchObject({ stage: "return", left: -1 });
    expect(unitOf(seen)!.path.length).toBeCloseTo(ROUTE.length - 200, 0);
  });

  it("at its beat's end in her sight it stands there on a way of some length till she looks away", () => {
    const s = ROUTE.length - 1;
    const sim = parked(s, true);
    for (let i = 0; i < 60; i++) sim.step();
    expect(unitOf(sim)).toMatchObject({ stage: "return", left: -1 });
    expect(unitOf(sim)!.path.length).toBeGreaterThan(0);
    look(sim, s, false);
    sim.step();
    sim.step();
    expect(unitOf(sim)).toBeUndefined();
  });

  it("a save of before, its way back one point, goes on alike: off out of her sight, on along its beat in it", () => {
    const p = lanePose(ROUTE, 200, 0);
    const old = { stage: "return" as const, left: 0, along: 0, path: { points: [[p.x, p.z]] as [number, number][], speeds: [ROUTE.speed], cost: 0 } };
    const unseen = parked(200, false, old);
    unseen.step();
    expect(unitOf(unseen)).toBeUndefined();
    const seen = parked(200, true, old);
    seen.step();
    expect(unitOf(seen)!.path.length).toBeCloseTo(ROUTE.length - 200, 0);
  });
});
