import { type SaveSnapshot, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import type { PoliceCall, PoliceStage, PoliceUnit } from "../src/world/components/police";
import { CHASE_SECONDS } from "../src/world/police-chase";
import { poseOn } from "../src/world/police-driver";
import { lanePath } from "../src/world/police-lanes";
import { PATROL_RADIUS, patrolBeats, patrolId } from "../src/world/police-patrol";
import { ROW_ALONG, type RowUnit, rowPlace } from "../src/world/police-row";
import { PARKED_INPUT } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * A unit lines up behind the units of its own call whichever way they head, and behind one on another call only heading
 * its way, as behind a car of the traffic (G-1778): one on another call parked in its row's places across its way, or
 * the other way, moved its place `PARK_GAP` behind it. One heading its way it does not get by (stuck behind it in her
 * sight): it parks behind it still. The hunt's cars, all after her (`CHASE_SECONDS`), are of one call.
 */

const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;
const [A, B] = patrolBeats().map((b) => b.unit);

/** Grafa's lane from 100 m along it to 300 m, by the kerb: A's way, 200 m. */
const WAY = (() => {
  const points = Array.from({ length: 21 }, (_, k) => lanePose(GRAFA, 100 + 10 * k, 2.4)).map((p) => [p.x, p.z] as const);
  return lanePath(points, points.map(() => GRAFA.speed));
})();
/** The lane beside the other way, 3.5 m left of A's way, and a street across it 15 m short of its end, from 30 m right of A's lane to 10 m left. */
const BACK = (() => {
  const points = Array.from({ length: 21 }, (_, k) => lanePose(GRAFA, 300 - 10 * k, 2.4 - 3.5)).map((p) => [p.x, p.z] as const);
  return lanePath(points, points.map(() => GRAFA.speed));
})();
const ACROSS = (() => {
  const [a, b] = [lanePose(GRAFA, 285, 30), lanePose(GRAFA, 285, -10)];
  return lanePath([[a.x, a.z], [b.x, b.z]], [10, 10]);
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

const unitOf = (unit: number, call: PoliceCall, stage: PoliceStage, along: number, path = WAY): PoliceUnit => ({
  unit,
  id: patrolId(unit),
  call,
  stage,
  path,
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

/** How B stands at A's way's `B_AT`: on it heading its way, in the lane beside the other way, or on the street across 5 m right of its line. */
type Stand = "along" | "back" | "across";
const STANDS: Record<Stand, { path: typeof WAY; along: number }> = {
  along: { path: WAY, along: B_AT },
  back: { path: BACK, along: WAY.length - B_AT },
  across: { path: ACROSS, along: 22.6 },
};

/**
 * Where along its way A parks on `call` (20 m past its way's end, a crime's), driving from 100 m along it: alone, or with
 * B parked by `B_AT` as it `stands`, on the call `of`. She stands far off: neither has a body, each where its way puts it.
 */
const parkA = (of?: PoliceCall, stands: Stand = "along", call = callAt(20)): number => {
  const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
  const far = lanePose(GRAFA, 200, 2 * PATROL_RADIUS);
  teleportPlayer(sim, ground(far.x, far.z, 0.05), 0);
  const a = unitOf(A!, call, "respond", 100);
  sim.session.police.units.push(a);
  if (of) sim.session.police.units.push(unitOf(B!, of, "engage", STANDS[stands].along, STANDS[stands].path));
  for (let i = 0; i < 60 * 60 && a.stage === "respond"; i++) sim.step();
  expect(a.stage).toBe("arrive");
  return a.along;
};

/** A parked behind B in its row: within `ARRIVED_GAP` short of its place there, `PARK_GAP` behind B. */
const behindB = (along: number): void => {
  expect(along).toBeLessThanOrEqual(BEHIND_B);
  expect(along).toBeGreaterThanOrEqual(BEHIND_B - ARRIVED_GAP);
};

describe("the units a unit lines up behind (G-1778)", () => {
  it("one on another call parked in its row's places across its way, or the other way, leaves its place as it is alone", () => {
    const own = parkA();
    // Alone it parks at its way's end, within `ARRIVED_GAP`; behind B it would park more than 10 m short of it.
    expect(own).toBeGreaterThan(WAY.length - ARRIVED_GAP);
    expect(BEHIND_B).toBeLessThan(own - 10);
    // B 5 m right of its line on the street across (its middle 4.5 m off A's lane: off the crossing), and 3.5 m left the other way.
    expect(parkA(callAt(10), "across")).toBe(own);
    expect(parkA(callAt(10), "back")).toBe(own);
    // A centimetre off A's call's place, along x or z, is another call; one after her 10 m back is too.
    expect(parkA(callAt(20, 60, 0.01), "back")).toBe(own);
    expect(parkA(callAt(20, 60, 0, 0.01), "back")).toBe(own);
    expect(parkA(callAt(10, CHASE_SECONDS), "back")).toBe(own);
  });

  it("one on another call heading its way on its line heads its row, as a car of the traffic: it does not get by it", () => {
    behindB(parkA(callAt(10)));
  });

  it("one on its own call heads its row whichever way it heads", () => {
    const call = callAt(20);
    // The call's place a copy, as a load gives (`police-save.ts`), and the same object; one after her at its place.
    behindB(parkA({ ...call, at: { ...call.at } }, "back", call));
    behindB(parkA(call, "back", call));
    behindB(parkA(call, "across", call));
    behindB(parkA(callAt(20, CHASE_SECONDS), "back", call));
  });

  it("both after her (the hunt's cars, a pursuit's: `CHASE_SECONDS`), their places apart: one call, one row", () => {
    behindB(parkA(callAt(-5, CHASE_SECONDS, 3, 3), "back", callAt(20, CHASE_SECONDS)));
    behindB(parkA(callAt(10, CHASE_SECONDS), "across", callAt(20, CHASE_SECONDS)));
  });
});

/** A straight way far off every lane, 200 m north (as `police-row.test.ts`); a unit 100 m along it, the row's places the last 33 m. */
const [X, Z] = [-100_000, -50_000];
const north = () => lanePath([[X, Z], [X, Z + 200]], [10, 10]);
/** A unit on another call parked `s` m along it, `right` m right of it, heading `deg` degrees off it. */
const other = (s: number, deg: number, right = 0): RowUnit => ({ x: X + right, z: Z + s, yaw: (deg * Math.PI) / 180 });

describe("one on another call stands in the row heading its way within `ROW_ALONG` (G-1778)", () => {
  it("within 45.6° of its way (cos 0.7) it heads the row, past it not", () => {
    expect(Math.acos(ROW_ALONG) * (180 / Math.PI)).toBeCloseTo(45.57, 1);
    expect(rowPlace(north(), 100, [other(185, 0)], [])).toBe(174);
    expect(rowPlace(north(), 100, [other(185, 44)], [])).toBe(174);
    expect(rowPlace(north(), 100, [other(185, -44)], [])).toBe(174);
    expect(rowPlace(north(), 100, [other(185, 47)], [])).toBe(Infinity);
    expect(rowPlace(north(), 100, [other(185, -47)], [])).toBe(Infinity);
    expect(rowPlace(north(), 100, [other(185, 180, -3.5)], [])).toBe(Infinity);
  });

  it("one of its own call (no heading given) heads it whichever way: across it 5 m right, the other way; 6 m off its line not (`LINE_SIDE`)", () => {
    expect(rowPlace(north(), 100, [{ x: X + 5, z: Z + 185 }], [])).toBe(174);
    expect(rowPlace(north(), 100, [{ x: X - 3.5, z: Z + 185 }], [])).toBe(174);
    expect(rowPlace(north(), 100, [{ x: X + 6, z: Z + 185 }], [])).toBe(Infinity);
    expect(rowPlace(north(), 100, [other(185, 0, 6)], [])).toBe(Infinity);
  });
});
