import { type SaveSnapshot, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import type { PoliceCall, PoliceStage, PoliceUnit } from "../src/world/components/police";
import { CHASE_SECONDS } from "../src/world/police-chase";
import { poseOn } from "../src/world/police-driver";
import { lanePath } from "../src/world/police-lanes";
import { PATROL_RADIUS, patrolBeats, patrolId } from "../src/world/police-patrol";
import { rowPlace } from "../src/world/police-row";
import { PARKED_INPUT } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * A unit lines up behind the units of its own call only (G-1778): one on another call parked in its row's places, by
 * its way's line, moved its place `PARK_GAP` behind it, up to `PARK_GAP · MAX_UNITS` and more back from its call. One
 * on its own call there still heads its row (v1742c, G-1776), and so does one after her as it is (the hunt's cars).
 */

const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;
const [A, B] = patrolBeats().map((b) => b.unit);

/** Grafa's lane from 100 m along it to 300 m, by the kerb: A's way, 200 m. */
const WAY = (() => {
  const points = Array.from({ length: 21 }, (_, k) => lanePose(GRAFA, 100 + 10 * k, 2.4)).map((p) => [p.x, p.z] as const);
  return lanePath(points, points.map(() => GRAFA.speed));
})();
/** Where B parks on A's way, 15 m short of its end: in its row's places (the last 33 m), on its line. */
const B_AT = 185;
/** A's place behind B in its row, and how far short of a place a unit stops (`ARRIVED.gap`, 4 m). */
const BEHIND_B = rowPlace(WAY, 100, [poseOn(WAY, B_AT)], []);
const ARRIVED_GAP = 4;

/** A call `ahead` m past A's way's end, 5 m off it (moved by `dx`, `dz`), lasting `seconds`: a crime's place secured 60 s, one after her `CHASE_SECONDS`. */
const callAt = (ahead: number, seconds = 60, dx = 0, dz = 0): PoliceCall => {
  const p = lanePose(GRAFA, 300 + ahead, 7.4);
  return { at: { x: p.x + dx, y: 0, z: p.z + dz }, kind: "secure", seconds };
};

const unitOf = (unit: number, call: PoliceCall, stage: PoliceStage, along: number): PoliceUnit => ({
  unit,
  id: patrolId(unit),
  call,
  stage,
  path: WAY,
  along,
  left: 600,
  stuck: 0,
  ghost: 0,
  unseen: 0,
  aside: 0,
  blocked: 0,
  input: PARKED_INPUT,
  crew: [],
  acts: [],
});

/** One new game at 10:00, its save made once. */
let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

/**
 * Where along its way A parks on `call` (20 m past its way's end, a crime's), driving from 100 m along it: alone, or with
 * B parked at `B_AT` on the call `of`. She stands far off: neither has a body, each where its way puts it.
 */
const parkA = (of?: PoliceCall, call = callAt(20)): number => {
  const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
  const far = lanePose(GRAFA, 200, 2 * PATROL_RADIUS);
  teleportPlayer(sim, ground(far.x, far.z, 0.05), 0);
  const a = unitOf(A!, call, "respond", 100);
  sim.session.police.units.push(a);
  if (of) sim.session.police.units.push(unitOf(B!, of, "engage", B_AT));
  for (let i = 0; i < 60 * 60 && a.stage === "respond"; i++) sim.step();
  expect(a.stage).toBe("arrive");
  return a.along;
};

/** A parked behind B in its row: within `ARRIVED_GAP` short of its place there, `PARK_GAP` behind B. */
const behindB = (along: number): void => {
  expect(along).toBeLessThanOrEqual(BEHIND_B);
  expect(along).toBeGreaterThanOrEqual(BEHIND_B - ARRIVED_GAP);
};

describe("a unit lines up behind the units of its own call only (G-1778)", () => {
  it("one on another call parked in its row's places, on its line, leaves its place as it is alone", () => {
    const own = parkA();
    // Alone it parks at its way's end, within `ARRIVED_GAP`; behind B it would park more than 10 m short of it.
    expect(own).toBeGreaterThan(WAY.length - ARRIVED_GAP);
    expect(BEHIND_B).toBeLessThan(own - 10);
    // A crime's place 10 m back from A's; one a centimetre off A's, along x or z; one after her 10 m back.
    expect(parkA(callAt(10))).toBe(own);
    expect(parkA(callAt(20, 60, 0.01))).toBe(own);
    expect(parkA(callAt(20, 60, 0, 0.01))).toBe(own);
    expect(parkA(callAt(10, CHASE_SECONDS))).toBe(own);
  });

  it("one on its own call there heads its row: A parks `PARK_GAP` behind it", () => {
    const call = callAt(20);
    // The call's place a copy, as a load gives (`police-save.ts`), and the same object.
    behindB(parkA({ ...call, at: { ...call.at } }, call));
    behindB(parkA(call, call));
    // One after her at A's crime's place is at its call too.
    behindB(parkA(callAt(20, CHASE_SECONDS), call));
  });

  it("both after her (the hunt's cars, a pursuit's: `CHASE_SECONDS`), their places apart: one row", () => {
    behindB(parkA(callAt(-5, CHASE_SECONDS, 3, 3), callAt(20, CHASE_SECONDS)));
    behindB(parkA(callAt(10, CHASE_SECONDS), callAt(20, CHASE_SECONDS)));
  });
});
