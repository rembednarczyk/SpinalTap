import { type DriveInput, EMPTY_INPUT, type InputFrame } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { ALCHEMIA_PIECES, ALCHEMIA_PROPS, type Entity, PASSAGE_COLUMNS, Simulation, frontPieces } from "../src";
import { P1, P1_RAMP, P1_RAMP_STEP, p1DriveFloor, p1RampCeiling, p1RampY } from "../src/content/alchemia/parking";
import { groundY } from "../src/content/lublin/terrain";
import { BREAK_IN_PROMPT } from "../src/world/vehicle/break-in";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt, sedanBeside, teleportPlayer } from "./helpers";

/**
 * The player's car down the ramp to Alchemia's P-1 and on its floor (G-1016, the user's report of
 * 29.11: "the car falls off the map"). It used to see only the map's ground: the trench's floor dug
 * 4 m under the ramp, then the terrace over P-1's ceiling, and under that ground nothing, so it fell
 * without end. It drives on the ramp's surface and P-1's floor (`p1DriveFloor`), as the street's
 * traffic does, and a car that ends up under every floor is put back where it last stood.
 */
type Car = Entity & { car: CarState };
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
const pedal = (throttle: number, brake = 0, handbrake = false): InputFrame => press({ drive: { throttle, brake, steer: 0, handbrake } satisfies DriveInput });
/** Brakes to a stop and holds it on the handbrake (the brake held at a standstill selects reverse). */
const stop = (c: CarState): InputFrame => (Math.hypot(c.vel.x, c.vel.z) > 0.5 ? pedal(0, 1) : pedal(0, 0, true));
const F = P1.floor;
/** Under P-1's floor by this much, a car has fallen under the map (m). */
const FELL = 5;

/** A game with the player at the wheel of a car (broken into by the street tests' square). */
const atTheWheel = (): { sim: Simulation; car: Car } => {
  const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  teleportPlayer(sim, sedanBeside().stand, 0);
  for (let i = 0; i < 120 && sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) sim.step();
  sim.step(press({ interact: true }));
  for (let i = 0; i < 900 && (sim.session.driving === null || sim.session.carAct); i++) sim.step();
  const car = [...sim.world].find((e): e is Car => e.id === sim.session.driving && e.car !== undefined);
  if (!car) throw new Error("not at the wheel");
  return { sim, car };
};

/** Her car put at (x, z) heading `yaw`, standing on the floor it drives on seen from `floor` (G-1168). */
const place = (sim: Simulation, car: Car, x: number, z: number, yaw: number, floor: number): void => {
  teleportPlayer(sim, { x, y: floor, z }, yaw);
  car.car = carAt(sim, "sedan", x, z, yaw, floor);
  placeEntity(car, car.car);
};

/** Where she drives along the ramp (between its ends and walls): the ramp's surface; else null. */
const onRamp = (c: CarState): number | null => {
  const r = P1_RAMP;
  return c.pos.x > r.minX && c.pos.x < r.maxX && c.pos.z > r.top && c.pos.z < r.foot ? p1DriveFloor(c.pos.x, c.pos.z) : null;
};

/**
 * Drives `steps` steps with `control` at each; returns the worst sink of the car's floor under the
 * ramp's surface or P-1's floor where it is over them (m, positive under), and the lowest floor seen.
 */
const drive = (sim: Simulation, car: Car, steps: number, control: (c: CarState) => InputFrame): { sink: number; lowest: number } => {
  let sink = -Infinity;
  let lowest = Infinity;
  for (let i = 0; i < steps; i++) {
    sim.step(control(car.car));
    const floor = car.position.y;
    lowest = Math.min(lowest, floor);
    // Fallen under P-1's floor: it falls on without end (G-1016), and ever slower to step.
    if (floor < F - FELL) break;
    const under = onRamp(car.car) ?? (car.car.pos.z >= P1_RAMP.foot ? p1DriveFloor(car.car.pos.x, car.car.pos.z) : null);
    if (under !== null) sink = Math.max(sink, under - floor);
  }
  return { sink, lowest };
};

const still = (c: CarState): boolean => Math.hypot(c.vel.x, c.vel.z) < 0.05;

describe("the player's car on Alchemia's ramp and P-1 (G-1016)", () => {
  // The city's first build round her is the file's fixture, not the first drive's (ADR-0083, 6.12).
  beforeAll(() => {
    atTheWheel();
  }, 60_000);

  it("drives down the ramp at half throttle onto P-1's floor and stops there", () => {
    const { sim, car } = atTheWheel();
    // Down its east lane (keep right); the line between the lanes, x 414, below (G-1017).
    place(sim, car, 416, -14, 0, groundY(416, -14));
    // Half throttle to near the ramp's foot (a touch of the brake over 6 m/s), then the brake onto the apron.
    const run = drive(sim, car, 60 * 12, (c) => (c.pos.z >= P1_RAMP.foot - 2 ? stop(c) : c.vel.z > 6 ? pedal(0, 0.4) : pedal(0.5)));
    expect(run.sink, "the floor under the ramp's surface").toBeLessThan(0.6);
    expect(run.lowest).toBeGreaterThan(F - 0.6);
    expect(car.car.pos.z).toBeGreaterThan(P1_RAMP.foot - 2);
    expect(still(car.car)).toBe(true);
    expect(Math.abs(car.position.y - F)).toBeLessThan(0.3);
  });

  it.each([412, 414, 416])("drives down it at full throttle from up the street, without falling under it (x %d)", (x) => {
    const { sim, car } = atTheWheel();
    place(sim, car, x, -20, 0, groundY(x, -20));
    const run = drive(sim, car, 60 * 12, (c) => (c.pos.z < 8 && c.vel.z > -0.5 ? pedal(1) : stop(c)));
    expect(run.sink).toBeLessThan(0.6);
    expect(run.lowest).toBeGreaterThan(F - 0.6);
    expect(still(car.car)).toBe(true);
    expect(Math.abs(car.position.y - (onRamp(car.car) ?? F))).toBeLessThan(0.3);
  });

  it("drives up the ramp from P-1 onto the street", () => {
    const { sim, car } = atTheWheel();
    // Up the west lane (keep right) from the apron, heading north to south (-z).
    place(sim, car, 412, P1_RAMP.foot + 1, Math.PI, F);
    const up = drive(sim, car, 60 * 14, (c) => (c.pos.z > P1_RAMP.top - 4 ? pedal(0.6) : stop(c)));
    expect(up.sink).toBeLessThan(0.6);
    expect(car.car.pos.z).toBeLessThan(P1_RAMP.top - 3);
    expect(still(car.car)).toBe(true);
    expect(Math.abs(car.position.y - groundY(car.car.pos.x, car.car.pos.z))).toBeLessThan(0.5);
  });

  it("stands on P-1's floor where she leaves it", () => {
    const { sim, car } = atTheWheel();
    // On P-1's deck, west of the ramp, with nobody at the wheel: it settles on the floor and stays there.
    place(sim, car, 404, 20, 0, F);
    for (let i = 0; i < 30; i++) sim.step(pedal(0, 0, true));
    sim.step(press({ interact: true }));
    for (let i = 0; i < 900 && sim.session.driving !== null; i++) sim.step();
    expect(sim.session.driving).toBeNull();
    const parked = drive(sim, car, 60 * 3, () => EMPTY_INPUT);
    expect(parked.lowest).toBeGreaterThan(F - 0.3);
    expect(Math.abs(car.position.y - F)).toBeLessThan(0.2);
    expect(car.car.asleep).toBe(true);
  });

  it("puts a car that ends up under every floor back where it last stood, instead of letting it fall", () => {
    const { sim, car } = atTheWheel();
    place(sim, car, 414, -14, 0, groundY(414, -14));
    for (let i = 0; i < 60; i++) sim.step(pedal(0, 0, true));
    const stood = { ...car.car.pos };
    // Under the map's ground, 6 m down: nothing under its wheels.
    car.car.pos = { ...stood, y: stood.y - 6 };
    car.car.vel = { x: 0, y: -5, z: 0 };
    for (let i = 0; i < 60 * 2; i++) sim.step(pedal(0, 0, true));
    expect(Math.abs(car.car.pos.y - stood.y)).toBeLessThan(0.3);
    expect(Math.hypot(car.car.pos.x - stood.x, car.car.pos.z - stood.z)).toBeLessThan(0.5);
    // A car with no place stood yet (just put there): onto the ground over it.
    car.car = newCar("sedan", 70, groundY(70, -50) - 8, -50, 0);
    for (let i = 0; i < 60 * 2; i++) sim.step(pedal(0, 0, true));
    expect(Math.abs(car.position.y - groundY(70, -50))).toBeLessThan(0.3);
  });

  it("drives down the line between its lanes, x 414, under the passage's column over the covered part (G-1017)", () => {
    const { sim, car } = atTheWheel();
    place(sim, car, 414, -14, 0, groundY(414, -14));
    const run = drive(sim, car, 60 * 12, (c) => (c.pos.z >= P1_RAMP.foot - 2 ? stop(c) : c.vel.z > 6 ? pedal(0, 0.4) : pedal(0.5)));
    expect(run.sink).toBeLessThan(0.6);
    // It stood at z 12.4, its roof against the column's foot 0.7 m down in the headroom.
    expect(car.car.pos.z).toBeGreaterThan(P1_RAMP.foot - 2);
    expect(still(car.car)).toBe(true);
    expect(Math.abs(car.position.y - F)).toBeLessThan(0.3);
  });
});

/** A box in the world's axes. */
type Bounds = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
const overlap = (a: Bounds, b: Bounds): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1 && a.z0 < b.z1 && b.z0 < a.z1;
/** Every solid prism of Alchemia, in the world's axes. */
const solidBounds = (): Bounds[] =>
  ALCHEMIA_PROPS.flatMap((p) =>
    (p.prisms ?? []).map((q) => ({
      x0: p.center.x + Math.min(...q.points.map((v) => v.x)),
      x1: p.center.x + Math.max(...q.points.map((v) => v.x)),
      z0: p.center.z + Math.min(...q.points.map((v) => v.z)),
      z1: p.center.z + Math.max(...q.points.map((v) => v.z)),
      y0: p.center.y + q.bottom,
      y1: p.center.y + q.top,
    })),
  );

describe("the ramp's headroom under the passage (G-1017)", () => {
  /**
   * Under each step of its covered ceiling: from over its surface to the ceiling's underside, between
   * its walls but for a hand's breadth along their faces (their strips of light).
   */
  const headroom: Bounds[] = [];
  for (let z = P1_RAMP.covered; z < P1_RAMP.foot - 1e-6; z += P1_RAMP_STEP) {
    const z1 = Math.min(z + P1_RAMP_STEP, P1_RAMP.foot);
    headroom.push({ x0: P1_RAMP.minX + 0.1, x1: P1_RAMP.maxX - 0.1, z0: z, z1, y0: p1RampY(z) + 0.05, y1: Math.max(p1RampY(z) + P1_RAMP.headroom, P1.ceiling) - 1e-3 });
  }

  it("keeps every drawn piece and every solid of Alchemia out of it", () => {
    const drawn = ALCHEMIA_PIECES.map((p) => ({ ...p.box, what: `${p.kind} ${JSON.stringify(p.box)}` }));
    const solid = solidBounds().map((b) => ({ ...b, what: `solid ${JSON.stringify(b)}` }));
    expect([...drawn, ...solid].filter((b) => headroom.some((h) => overlap(h, b))).map((b) => b.what)).toEqual([]);
  });

  it("draws each of the passage's columns as its solid, standing on the ground or on a beam under it, nothing of it in the air", () => {
    const solid = solidBounds();
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
    const asSolid = (b: Bounds): boolean => solid.some((s) => near(s.x0, b.x0) && near(s.x1, b.x1) && near(s.z0, b.z0) && near(s.z1, b.z1) && near(s.y0, b.y0) && near(s.y1, b.y1));
    const pieces = frontPieces().filter((p) => p.kind === "column" && p.solid);
    for (const c of PASSAGE_COLUMNS) {
      // The column standing on T0 (not a mast on a roof over it).
      const ground = groundY(c.x, c.z);
      const drawn = ALCHEMIA_PIECES.filter((p) => p.kind === "column" && near((p.box.x0 + p.box.x1) / 2, c.x) && near((p.box.z0 + p.box.z1) / 2, c.z) && p.box.y0 < ground && p.box.y1 > ground);
      expect(drawn, JSON.stringify(c)).toHaveLength(1);
      const b = drawn[0]!.box;
      expect(asSolid(b), JSON.stringify(c)).toBe(true);
      // Over the ramp's roof it stands on beams across the ramp under its whole footprint, each on the ceiling's slab under it,
      // drawn as its solid and under T0's ground; elsewhere its foot is under the ground (FOOT).
      const beams = pieces.filter((p) => p !== drawn[0] && near(p.box.y1, b.y0) && p.box.x0 <= b.x0 && p.box.x1 >= b.x1 && p.box.z0 < b.z1 && p.box.z1 > b.z0);
      if (beams.length === 0) {
        expect(b.y0, JSON.stringify(c)).toBe(-3);
        continue;
      }
      expect(beams.reduce((sum, p) => sum + Math.min(p.box.z1, b.z1) - Math.max(p.box.z0, b.z0), 0), JSON.stringify(c)).toBeCloseTo(b.z1 - b.z0, 6);
      for (const p of beams) {
        expect(asSolid(p.box)).toBe(true);
        expect(p.box.y0).toBeCloseTo(p1RampCeiling(p.box.z0)! + P1.slab, 6);
        for (let x = p.box.x0; x <= p.box.x1 + 1e-6; x += 0.5) expect(p.box.y1, `${x}`).toBeLessThan(Math.min(groundY(x, p.box.z0), groundY(x, p.box.z1)));
      }
    }
  });
});
