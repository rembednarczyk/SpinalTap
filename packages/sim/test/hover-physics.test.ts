import { type DriveInput, type DrivingAssist, TESSEN_HOVER, hoverRest } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import { type V3, attitude, dot, length, scale, sub, toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, forwardSpeed, newCar } from "../src/world/vehicle/state";
import { HELD } from "../src/world/vehicle/car-act";
import { driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/suspension";
import { collideSolids } from "../src/world/vehicle/world-car";

/*
 * Tessen's patrol car on its repulsors (ADR-0116 §3, §8), on test floors at 60 Hz without a browser:
 * the hover, the pace, the turn with the assist and without, a kerb, steps, a ramp, a drop, the air
 * brake, a wall at 150 km/h, and the same run twice. The bounds are the ADR's; the kerb's, the steps',
 * the ramp's and the drop's sit a little outside the prototype's numbers (kerb 0.48 m under the pods,
 * ramp 0.55 m and 8.4°), which the car meets within a centimetre and 0.1° (ADR-0116, Wykonanie), so a
 * step's rounding does not turn them red.
 */

const DT = 1 / 60;
const G = 9.81;
const R = TESSEN_HOVER.repulsors;
/** A pod's underside under the centre of mass (m). */
const POD = hoverRest(TESSEN_HOVER) - R.hover;
const flat: CarGround = { heightAt: () => 0 };
const slope: CarGround = { heightAt: (_x, z) => 0.1 * z };
/** A kerb 0.15 m high across the way at z 20. */
const kerb: CarGround = { heightAt: (_x, z) => (z > 20 ? 0.15 : 0) };
/** A flight of 12 steps 0.17 m high and 0.30 m deep from z 10. */
const stairs: CarGround = {
  heightAt: (_x, z) => (z < 10 ? 0 : Math.min(12, Math.floor((z - 10) / 0.3) + 1) * 0.17),
};
/** A ramp of 12% from z 10 up 3 m. */
const ramp: CarGround = {
  heightAt: (_x, z) => Math.max(0, Math.min(3, (z - 10) * 0.12)),
};
/** A ledge 3 m high ending at z 30. */
const ledge: CarGround = { heightAt: (_x, z) => (z < 30 ? 3 : 0) };
const pedal = (over: Partial<DriveInput>): DriveInput => ({
  throttle: 0,
  brake: 0,
  steer: 0,
  handbrake: false,
  ...over,
});

const hovering = (g: CarGround = flat, assist: DrivingAssist = "full"): CarState => {
  const car = newCar("tessen-hover", 0, g.heightAt(0, 0), 0, 0);
  car.assist = assist;
  return car;
};
const run = (car: CarState, input: DriveInput | null, seconds: number, g: CarGround = flat, until?: (c: CarState) => boolean): number => {
  let t = 0;
  for (; t < seconds; t += DT) {
    driveCar(car, input, g, DT);
    if (until?.(car)) break;
  }
  return t;
};
/** A pod's underside over the ground under the car (m). */
const gap = (car: CarState, g: CarGround = flat): number => car.pos.y - POD - g.heightAt(car.pos.x, car.pos.z);
const kmh = (car: CarState): number => forwardSpeed(car) * 3.6;
const slip = (car: CarState): number => Math.abs(Math.atan2(dot(car.vel, toWorld(car.q, v3(1, 0, 0))), dot(car.vel, toWorld(car.q, v3(0, 0, 1)))));
const DEG = 180 / Math.PI;

/** Full stick into a bend from `speed` (m/s) for 4 s: the most lateral acceleration (g), slip (°) and the roll (°, signed) past the entry. */
const bend = (assist: DrivingAssist, speed: number): { g: number; slip: number; roll: number; yaw: number } => {
  const car = hovering(flat, assist);
  car.vel = v3(0, 0, speed);
  let prev: V3 = car.vel;
  const most = { g: 0, slip: 0, roll: 0 };
  for (let i = 0; i < 240; i++) {
    driveCar(car, pedal({ throttle: 0.3, steer: 1 }), flat, DT);
    const a = scale(sub(car.vel, prev), 1 / DT);
    prev = car.vel;
    const across = sub(a, scale(car.vel, dot(a, car.vel) / Math.max(1e-6, dot(car.vel, car.vel))));
    if (i > 30) most.g = Math.max(most.g, length(across) / G);
    most.slip = Math.max(most.slip, slip(car) * DEG);
    const roll = attitude(car.q).roll * DEG;
    if (i > 60 && Math.abs(roll) > Math.abs(most.roll)) most.roll = roll;
  }
  return { ...most, yaw: attitude(car.q).yaw };
};

/** Over `g` from a start at `speed` on a little throttle for 6 s: the least and most gap past z 5, the most pitch (°), the hardest stop (m/s), whether it flew. */
const across = (
  g: CarGround,
  speed: number,
): {
  low: number;
  high: number;
  pitch: number;
  hard: number;
  flew: boolean;
  z: number;
} => {
  const car = hovering(g);
  car.vel = v3(0, 0, speed);
  const seen = {
    low: Infinity,
    high: -Infinity,
    pitch: 0,
    hard: 0,
    flew: false,
  };
  for (let i = 0; i < 360; i++) {
    driveCar(car, pedal({ throttle: 0.15 }), g, DT);
    seen.hard = Math.max(seen.hard, car.hover!.hard);
    seen.flew ||= car.hover!.repulsors.every((r) => r === null);
    seen.pitch = Math.max(seen.pitch, Math.abs(attitude(car.q).pitch) * DEG);
    if (car.pos.z <= 5) continue;
    seen.low = Math.min(seen.low, gap(car, g));
    seen.high = Math.max(seen.high, gap(car, g));
  }
  return { ...seen, z: car.pos.z };
};

describe("the patrol car on its repulsors, standing (ADR-0116 §3)", () => {
  it("hovers at 0.6 m within 2 cm, level and still, from a drop onto its hover", () => {
    const car = hovering();
    car.pos = v3(0, 2, 0);
    run(car, pedal({}), 5);
    expect(Math.abs(gap(car) - R.hover)).toBeLessThan(0.02);
    expect(length(car.vel)).toBeLessThan(0.05);
    expect(Math.abs(attitude(car.q).pitch)).toBeLessThan(0.002);
    expect(Math.abs(attitude(car.q).roll)).toBeLessThan(0.002);
    expect(car.wheels).toHaveLength(0);
  });

  it("with nobody at the stick sinks to its idle hover of 0.23 m and falls asleep", () => {
    const car = hovering();
    run(car, null, 5);
    expect(Math.abs(gap(car) - R.idle)).toBeLessThan(0.02);
    expect(car.asleep).toBe(true);
  });

  it("stands on a 10% slope on the air brake, slides back down it without", () => {
    const car = hovering(slope);
    run(car, pedal({ handbrake: true }), 1, slope);
    const at = { ...car.pos };
    run(car, pedal({ handbrake: true }), 4, slope);
    expect(Math.hypot(car.pos.x - at.x, car.pos.z - at.z)).toBeLessThan(0.05);
    expect(Math.abs(gap(car, slope) - R.hover)).toBeLessThan(0.05);
    run(car, pedal({}), 3, slope);
    expect(car.pos.z).toBeLessThan(at.z - 1);
  });

  it("left empty or held (HELD) on a slope of 5-30% and knocked down, across or up it at 0.3-8 m/s, stops short and stays", () => {
    const ways = [v3(0, 0, -1), v3(1, 0, 0), v3(0, 0, 1)];
    for (const grade of [0.05, 0.1, 0.2, 0.3])
      for (const push of [0.3, 1, 3, 5, 8])
        for (const way of ways)
          for (const input of [null, HELD]) {
            const g: CarGround = { heightAt: (_x, z) => grade * z };
            const car = hovering(g);
            run(car, input, 2, g);
            const from = { ...car.pos };
            car.asleep = false;
            car.vel = v3(way.x * push, grade * way.z * push, way.z * push);
            run(car, input, 8, g);
            const stopped = { ...car.pos };
            // A locked wheel's brake (4 m/s²) less a slope of 30% (2.8 m/s²) from 8 m/s: some 27 m; from 1 m/s half a metre.
            expect(Math.hypot(stopped.x - from.x, stopped.z - from.z)).toBeLessThan(push <= 1 ? 0.5 : 30);
            run(car, input, 7, g);
            expect(Math.hypot(car.pos.x - stopped.x, car.pos.z - stopped.z)).toBeLessThan(0.02);
          }
  });

  it("set down on a 15%, 20% or 30% slope settles where it was put and stays: on the air brake, or empty while sinking to its idle hover", () => {
    for (const grade of [0.15, 0.2, 0.3])
      for (const [input, within] of [
        [pedal({ handbrake: true }), 0.05],
        [null, 0.15],
      ] as const) {
        const g: CarGround = { heightAt: (_x, z) => grade * z };
        const car = hovering(g);
        run(car, input, 4, g);
        expect(Math.hypot(car.pos.x, car.pos.z)).toBeLessThan(within);
        const settled = { ...car.pos };
        run(car, input, 6, g);
        expect(Math.hypot(car.pos.x - settled.x, car.pos.z - settled.z)).toBeLessThan(0.01);
      }
  });

  it("holds on a 10% slope while someone gets in or out (HELD: brake and air brake both on)", () => {
    const car = hovering(slope);
    run(car, pedal({ handbrake: true }), 1, slope);
    const at = { ...car.pos };
    run(car, HELD, 4, slope);
    expect(Math.hypot(car.pos.x - at.x, car.pos.z - at.z)).toBeLessThan(0.05);
  });

  it("turns on the spot at a standstill, slowly, as no car can", () => {
    const car = hovering();
    run(car, pedal({ steer: 1 }), 2);
    // A positive steer turns left: the heading falls (ADR-0097 §2a).
    expect(attitude(car.q).yaw).toBeLessThan(-0.6);
    expect(attitude(car.q).yaw).toBeGreaterThan(-1.6);
    expect(Math.hypot(car.pos.x, car.pos.z)).toBeLessThan(0.05);
  });
});

describe("the patrol car's pace (ADR-0116 §8, question 9)", () => {
  it("goes from 0 to 100 km/h in 4.5-6 s and tops out at 190-220 km/h, slower than the sports car", () => {
    const car = hovering();
    const t = run(car, pedal({ throttle: 1 }), 20, flat, (c) => kmh(c) >= 100);
    expect(t).toBeGreaterThan(4.5);
    expect(t).toBeLessThan(6);
    run(car, pedal({ throttle: 1 }), 90);
    expect(kmh(car)).toBeGreaterThan(190);
    expect(kmh(car)).toBeLessThan(220);
  });

  it("stops from 100 km/h in 33-45 m on reverse thrust, straight, then backs up with the brake held", () => {
    const car = hovering();
    run(car, pedal({ throttle: 1 }), 20, flat, (c) => kmh(c) >= 100);
    const from = { ...car.pos };
    run(car, pedal({ brake: 1 }), 10, flat, (c) => forwardSpeed(c) < 0.1);
    const d = Math.hypot(car.pos.x - from.x, car.pos.z - from.z);
    expect(d).toBeGreaterThan(33);
    expect(d).toBeLessThan(45);
    expect(Math.abs(car.pos.x - from.x)).toBeLessThan(0.5);
    run(car, pedal({ brake: 1 }), 3);
    expect(kmh(car)).toBeLessThan(-10);
  });

  it("loses speed coasting only to drag: never gains it", () => {
    const car = hovering();
    run(car, pedal({ throttle: 1 }), 20, flat, (c) => kmh(c) >= 80);
    let v = Math.hypot(car.vel.x, car.vel.z);
    for (let k = 0; k < 5; k++) {
      run(car, pedal({}), 1);
      const now = Math.hypot(car.vel.x, car.vel.z);
      expect(now).toBeLessThan(v);
      v = now;
    }
  });
});

describe("the patrol car in a bend (ADR-0116 §3 pkt 5-7)", () => {
  it("with the assist pulls 0.6-0.85 g at 54 and 90 km/h, slipping 10° at most, leaning into the bend", () => {
    for (const speed of [15, 25]) {
      const b = bend("full", speed);
      expect(b.g, `${speed} m/s`).toBeGreaterThan(0.6);
      expect(b.g, `${speed} m/s`).toBeLessThan(0.85);
      expect(b.slip, `${speed} m/s`).toBeLessThan(10);
      // Turning left (the heading falls) it leans to its left side, into the bend: a negative roll, a few
      // degrees (a car on springs rolls the other way, out of it).
      expect(b.yaw, `${speed} m/s`).toBeLessThan(-0.5);
      expect(b.roll, `${speed} m/s`).toBeLessThan(-1);
      expect(b.roll, `${speed} m/s`).toBeGreaterThan(-8);
    }
  });

  it("without the assist the stick turns it past the side force's grip: it slides out at 54 km/h and spins at 90", () => {
    expect(bend("off", 15).slip).toBeGreaterThan(30);
    expect(bend("off", 25).slip).toBeGreaterThan(90);
  });

  it("over water holds a slide across less: 0.6 of its side force (question 7)", () => {
    const slide = (g: CarGround): number => {
      const car = hovering(g);
      car.vel = v3(4, 0, 0);
      run(car, pedal({}), 0.5, g);
      return car.vel.x;
    };
    const land = slide(flat);
    const water = slide({ heightAt: () => 0, waterAt: () => true });
    expect(land).toBeLessThan(2.5);
    expect(water).toBeGreaterThan(land + 0.5);
  });

  it("on the air brake slows faster and its tail steps out more in a bend", () => {
    const out = (handbrake: boolean): { slip: number; v: number } => {
      const car = hovering();
      car.vel = v3(0, 0, 20);
      run(car, pedal({ steer: 1, handbrake }), 1);
      return { slip: slip(car), v: length(car.vel) };
    };
    const plain = out(false);
    const braked = out(true);
    expect(braked.v).toBeLessThan(plain.v - 0.5);
    expect(braked.slip).toBeGreaterThan(plain.slip + 0.02);
  });
});

describe("the patrol car over the city's shapes (ADR-0116 §8)", () => {
  it("rides over a kerb of 0.15 m at 29 km/h keeping 0.45 m under its pods", () => {
    const k = across(kerb, 8);
    expect(k.low).toBeGreaterThan(0.45);
    expect(k.high).toBeLessThan(0.7);
    expect(k.pitch).toBeLessThan(4);
    expect(k.hard).toBe(0);
  });

  it("climbs a flight of 12 steps at 11 km/h without its pods touching them", () => {
    const s = across(stairs, 3);
    expect(s.z).toBeGreaterThan(14);
    expect(s.low).toBeGreaterThan(0.15);
    expect(s.hard).toBe(0);
  });

  it("climbs a ramp of 12% at 36 km/h at its hover", () => {
    const r = across(ramp, 10);
    expect(r.low).toBeGreaterThan(0.5);
    expect(r.high).toBeLessThan(0.7);
    expect(r.pitch).toBeLessThan(10);
  });

  it("flies off a 3 m ledge at 54 km/h on a parabola and lands level, short of a hit's damage", () => {
    const l = across(ledge, 15);
    expect(l.flew).toBe(true);
    expect(l.pitch).toBeLessThan(10);
    // The prototype's 1.92 m/s at most; a hit's damage from 2.5 m/s (ADR-0097).
    expect(l.hard).toBeLessThan(1.92);
    expect(l.low).toBeGreaterThan(R.floor - 0.01);
  });
});

describe("the patrol car's body (ADR-0116 §3 pkt 10, 12)", () => {
  it("stops at a wall at 150 km/h, its body no farther than the wall's face (no tunnelling)", () => {
    const world = new World<Entity>();
    const still = {
      position: { x: 0, y: 0, z: 0 },
      prevPosition: { x: 0, y: 0, z: 0 },
      yaw: 0,
      prevYaw: 0,
      pitch: 0,
    };
    // A wall 0.25 m thick across the way at z 30, 3 m high.
    world.add({
      ...still,
      id: 5,
      solid: { min: { x: -10, y: 0, z: 30 }, max: { x: 10, y: 3, z: 30.25 } },
    });
    const ctx = { world } as unknown as SimContext;
    const car = hovering();
    car.vel = v3(0, 0, 150 / 3.6);
    let hit = 0;
    for (let i = 0; i < 120; i++) {
      driveCar(car, pedal({ throttle: 1 }), flat, DT);
      hit = Math.max(hit, collideSolids(ctx, car));
      expect(car.pos.z + TESSEN_HOVER.half.z, `step ${i}`).toBeLessThan(30.01);
    }
    expect(hit).toBeGreaterThan(30);
  });

  it("is the same twice, bit for bit, over steps under a weaving stick", () => {
    const once = (): string => {
      const car = hovering(stairs);
      for (let i = 0; i < 600; i++)
        driveCar(
          car,
          pedal({
            throttle: 1,
            steer: Math.sin(i / 40),
            handbrake: i % 200 > 150,
          }),
          stairs,
          DT,
        );
      return JSON.stringify(car);
    };
    expect(once()).toBe(once());
  });
});
