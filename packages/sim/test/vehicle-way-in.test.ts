import { VEHICLE_SIZE, isDrivable } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { PARKED_CARS } from "../src/content/parked-cars";
import { TAKE_CAR_PROMPT } from "../src/world/vehicle/car-boarding";
import { BREAK_IN_PROMPT } from "../src/world/vehicle/break-in";
import { beforeClip } from "../src/world/vehicle/car-act";
import { doorFacing, doorSpot } from "../src/world/vehicle/door-approach";
import { makePrism } from "../src/world/prism";
import { teleportPlayer } from "./helpers";
import { type CarScene, R, besideCar } from "./push-player-scene";
import { press, record } from "./strike-helpers";

/*
 * Her way into a car in a bay (ADR-0136 stage 1): never to a door shut by the car beside it (G-1085),
 * nor there through that car (G-1086).
 */

interface Entry {
  /** Where she was on her feet before she sat, step by step. */
  readonly feet: { x: number; y: number; z: number }[];
  /** Her heading there, step by step. */
  readonly yaws: number[];
  readonly clip: boolean;
  readonly entered: number;
}
/** She takes the car of the prompt, and what she did till she was at the wheel. */
const getIn = (sim: Simulation, prompt = TAKE_CAR_PROMPT): Entry => {
  for (let i = 0; i < 60 && sim.session.focusPrompt !== prompt; i++) sim.step();
  expect(sim.session.focusPrompt).toBe(prompt);
  const p = sim.player()!;
  const entered = record(sim, "VehicleEntered");
  const [feet, yaws]: [Entry["feet"], number[]] = [[{ ...p.position }], [p.yaw]];
  let clip = false;
  sim.step(press({ interact: true }));
  for (let i = 0; i < 900 && sim.session.carAct; i++) {
    if (beforeClip(sim.session.carAct)) {
      feet.push({ ...p.position });
      yaws.push(p.yaw);
    }
    clip ||= p.carPose?.act === "enter";
    sim.step();
  }
  expect(sim.session.driving).not.toBeNull();
  expect(p.carPose?.act).toBe("drive");
  return { feet, yaws, clip, entered: entered.length };
};
/** How far the driver's door's spot is off the car's side (m). */
const doorOff = (s: CarScene): number => -s.local(doorSpot(s.car.car)).lat - s.half.x;
const apart = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const turned = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe("the door she gets in by (G-1085)", () => {
  it("the driver's with the clip when the car beside leaves room at it, else the other's, at the wheel at once", () => {
    for (const [spare, left] of [[0.04, true], [-0.04, false]] as const) {
      const s = besideCar();
      s.add(-(2 * s.half.x + doorOff(s) + R + spare), 0);
      s.stand(s.half.x + R + 0.3, 1, -Math.PI / 2);
      const e = getIn(s.sim);
      expect(e.clip, `${spare} m to spare`).toBe(left);
      expect(apart(e.feet.at(-1)!, doorSpot(s.car.car, !left)), `${spare} m to spare`).toBeLessThan(0.05);
      expect(turned(e.yaws.at(-1)!, doorFacing(s.car.car, !left))).toBeLessThan(0.2);
      expect(e.entered).toBe(1);
    }
  });

  it("neither with both shut: in from where she stands, turned to the car evenly, not lifted or moved", () => {
    for (const side of [-1, 1]) {
      const s = besideCar();
      for (const k of [-1, 1]) s.add(k * (2 * s.half.x + 0.6), 0);
      s.stand(side * 0.5, s.half.z + R + 0.3, 0);
      // On a kerb 0.15 m over the car's road.
      s.wall([-1.5, 1.5], [s.half.z + 0.05, s.half.z + 2], {}, 0.15);
      const p = s.sim.player()!;
      p.position = { ...p.position, y: s.at(0, 0).y + 0.15 };
      p.prevPosition = { ...p.position };
      const e = getIn(s.sim);
      expect(e.clip).toBe(false);
      expect(e.entered).toBe(1);
      expect(Math.max(...e.feet.map((p) => apart(p, e.feet[0]!)))).toBeLessThan(1e-6);
      expect(Math.max(...e.feet.map((p) => Math.abs(p.y - e.feet[0]!.y)))).toBeLessThan(0.02);
      expect(Math.max(...e.yaws.slice(1).map((y, i) => turned(y, e.yaws[i]!)))).toBeLessThan(0.16);
      expect(turned(e.yaws.at(-1)!, doorFacing(s.car.car, side > 0))).toBeLessThan(0.2);
    }
  });
});

/** How near her body's middle came to a box of the parked car or her car `of`, over the way she walked. */
const nearestTo = (feet: Entry["feet"], of: { x: number; z: number; yaw: number }, half: { x: number; z: number }): number =>
  Math.min(...feet.map((p) => {
    const [tx, tz] = [Math.sin(of.yaw), Math.cos(of.yaw)];
    const [dx, dz] = [p.x - of.x, p.z - of.z];
    return Math.hypot(Math.max(0, Math.abs(dx * tz - dz * tx) - half.x), Math.max(0, Math.abs(dx * tx + dz * tz) - half.z));
  }));

describe("her way to the door (G-1086)", () => {
  it("round the car's other end when a car stands close to the nearer one, not through it", () => {
    // From its right side ahead: the shortest way goes round the front, 0.45 m off it, her body 0.38 m round.
    for (const [gap, front] of [[0.45 + R + 0.04, true], [0.45 + R - 0.04, false]] as const) {
      const s = besideCar();
      const other = s.add(0, 2 * s.half.z + gap);
      s.stand(s.half.x + R + 0.1, 0.6, -Math.PI / 2);
      const { x, z } = other.position;
      const e = getIn(s.sim);
      expect(e.clip, `${gap} m`).toBe(true);
      expect(nearestTo(e.feet, { x, z, yaw: other.yaw }, s.half)).toBeGreaterThan(R - 1e-3);
      const ends = e.feet.map((p) => s.local(p).fwd);
      expect(Math.max(...ends) > s.half.z, `${gap} m`).toBe(front);
      expect(Math.min(...ends) < -s.half.z, `${gap} m`).toBe(!front);
    }
  });

  it("in by the other door when both ends are shut to the driver's", () => {
    const s = besideCar();
    for (const k of [-1, 1]) s.add(0, k * (2 * s.half.z + 0.5));
    s.stand(s.half.x + R + 0.3, 1, -Math.PI / 2);
    const e = getIn(s.sim);
    expect(e.clip).toBe(false);
    expect(apart(e.feet.at(-1)!, doorSpot(s.car.car, true))).toBeLessThan(0.05);
  });

  it("standing closer to a wall than her body is wide (put there by a load), she still gets away from it to the door", () => {
    const s = besideCar();
    const wide = doorOff(s) + R + 0.3;
    s.wall([-(s.half.x + wide) - 0.3, -(s.half.x + wide)], [-3, 3]);
    s.stand(-(s.half.x + wide - R + 0.01), 0.5);
    const e = getIn(s.sim);
    expect(e.clip).toBe(true);
  });
});

describe("breaking into a parked car by its right door (G-1085)", () => {
  it("she faces the car from there while she smashes the window, not away from it", () => {
    const c = PARKED_CARS.find((a) => isDrivable(a.model) && PARKED_CARS.every((o) => o === a || Math.hypot(o.x - a.x, o.z - a.z) > 9))!;
    const w = VEHICLE_SIZE[c.model].width / 2;
    const at = (lat: number, fwd: number) => ({ x: c.x + Math.sin(c.yaw) * fwd + Math.cos(c.yaw) * lat, z: c.z + Math.cos(c.yaw) * fwd - Math.sin(c.yaw) * lat });
    const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
    // A wall along its left side, 0.3 m off it.
    const points = [at(-w - 0.6, -3), at(-w - 0.3, -3), at(-w - 0.3, 3), at(-w - 0.6, 3)];
    const prism = makePrism(points, c.y - 0.5, c.y + 3);
    const mid = { ...at(-w - 0.45, 0), y: c.y };
    sim.world.add({ id: 4_990_700, position: mid, prevPosition: { ...mid }, yaw: 0, prevYaw: 0, pitch: 0, view: { kind: "block", size: { x: 1, y: 3, z: 1 }, material: "metal" }, solid: prism.box, prisms: [prism] });
    teleportPlayer(sim, { ...at(w + R + 0.3, 1), y: c.y + 0.05 }, c.yaw - Math.PI / 2);
    const e = getIn(sim, BREAK_IN_PROMPT);
    expect(e.clip).toBe(false);
    expect(turned(e.yaws.at(-1)!, c.yaw - Math.PI / 2)).toBeLessThan(0.05);
    expect(Math.max(...e.yaws.slice(1).map((y, i) => turned(y, e.yaws[i]!)))).toBeLessThan(0.3);
  });
});

describe("parked cars in the city's bays (G-1085, G-1086, G-1972)", () => {
  it("breaking into one between two others she never walks through them, and gets out again beside no car", () => {
    const boxOf = (c: (typeof PARKED_CARS)[number]) => ({ x: VEHICLE_SIZE[c.model].width / 2, z: VEHICLE_SIZE[c.model].length / 2 });
    // In a bay between two, a sedan with its neighbours' middles within 3 m: the first three of them, 100 m apart.
    const near = (c: (typeof PARKED_CARS)[number]) => PARKED_CARS.filter((o) => o !== c && Math.abs(o.y - c.y) < 2 && Math.hypot(o.x - c.x, o.z - c.z) < 7);
    const bays: (typeof PARKED_CARS)[number][] = [];
    for (const c of PARKED_CARS) {
      if (bays.length === 3) break;
      if (isDrivable(c.model) && near(c).filter((o) => Math.hypot(o.x - c.x, o.z - c.z) < 3).length === 2 && bays.every((b) => apart(b, c) > 100)) bays.push(c);
    }
    expect(bays).toHaveLength(3);
    for (const c of bays) {
      const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
      // At its nose or its tail, whichever is open.
      const l = boxOf(c).z + R + 0.3;
      const [tx, tz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
      const spots = [1, -1].map((k) => ({ x: c.x + tx * l * k, y: c.y + 0.05, z: c.z + tz * l * k }));
      const at = spots.find((p) => near(c).every((o) => nearestTo([p], o, boxOf(o)) > R + 0.1))!;
      teleportPlayer(sim, at, 0);
      const e = getIn(sim, BREAK_IN_PROMPT);
      for (const o of near(c)) expect(nearestTo(e.feet, o, boxOf(o)), `${c.x}, ${c.z}`).toBeGreaterThan(R - 0.02);
      for (let i = 0; i < 20; i++) sim.step();
      sim.step(press({ interact: true }));
      for (let i = 0; i < 300 && sim.session.carAct; i++) sim.step();
      expect(sim.session.driving, `${c.x}, ${c.z}`).toBeNull();
      for (const o of [c, ...near(c)]) expect(nearestTo([sim.player()!.position], o, boxOf(o))).toBeGreaterThan(R - 0.05);
    }
  });
});
