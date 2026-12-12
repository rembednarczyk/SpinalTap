import { type DriveInput, type VehicleModel, bodySpec, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import { type V3, add, sub, toBody, toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/suspension";

/*
 * A car on wheels against a bank steeper than its wheels climb (G-1158): the ground rising some
 * metres over a few, as W-3's basin's bank (1.7 m over 1.5 m). Its wheels' rays see no ground more
 * than half a metre over their mounts, so the body must meet it: the car stops at it or climbs it,
 * never drives into it and falls under the map.
 */

const DT = 1 / 60;
/** The most the floor of the body's box may dip under the ground: the step a car drives over (a kerb, 0.25 m) and a little. */
const KERB = 0.3;
/** Someone at its wheel, off the pedals: it does not sleep (round 5: what the tests without a driver missed). */
const HELD: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

/** Flat ground at 0 up to z = 10, then a bank `rise` m high over `run` m, flat again on top. */
const bank = (rise: number, run: number): CarGround => ({
  heightAt: (_x, z) => (z <= 10 ? 0 : z >= 10 + run ? rise : (rise * (z - 10)) / run),
});

/** The deepest the corners of the body's floor go under the ground (m, negative clear of it). */
const sunk = (car: CarState, g: CarGround): number => {
  const s = bodySpec(car.model);
  let deepest = -Infinity;
  for (const x of [-s.half.x, s.half.x]) {
    for (const z of [-s.half.z, s.half.z]) {
      const p = add(car.pos, toWorld(car.q, v3(x, -s.comHeight, z)));
      deepest = Math.max(deepest, g.heightAt(p.x, p.z, p.y) - p.y);
    }
  }
  return deepest;
};

/**
 * The deepest a corner of its whole box goes into a step's solid, under its top `top` and `face(p)`
 * past its face (m, ≤ 0 outside): the shorter way out, sideways through the face or up onto the top.
 */
const intoStep = (car: CarState, top: number, face: (p: V3) => number): number => {
  const s = bodySpec(car.model);
  let most = 0;
  for (const y of [-s.comHeight, 2 * s.half.y - s.comHeight]) {
    for (const x of [-s.half.x, s.half.x]) {
      for (const z of [-s.half.z, s.half.z]) {
        const p = add(car.pos, toWorld(car.q, v3(x, y, z)));
        if (p.y < top && face(p) > 0) most = Math.max(most, Math.min(face(p), top - p.y));
      }
    }
  }
  return most;
};

/**
 * The deepest a step's edge (its points `at(t)`, on its top at 0, `t` within the car's reach of
 * `from`) goes into the body's whole box (m, 0 outside): the shorter way out of the box of each of
 * its points within it (G-1195). Its corners (`intoStep`) stay out while the edge goes in between
 * them, into its floor.
 */
const edgeIn = (car: CarState, at: (t: number) => V3, from: number): number => {
  const s = bodySpec(car.model);
  let most = 0;
  for (let t = from - s.half.z - 1; t <= from + s.half.z + 1; t += 0.1) {
    const b = toBody(car.q, sub(at(t), car.pos));
    most = Math.max(most, Math.min(s.half.x - Math.abs(b.x), b.y + s.comHeight, 2 * s.half.y - s.comHeight - b.y, s.half.z - Math.abs(b.z)));
  }
  return most;
};

/** A sedan from a standstill 6 m before the bank's foot on `throttle` for `seconds`: the deepest its body went under the ground, its end. */
const into = (g: CarGround, throttle: number, seconds = 5): { deepest: number; car: CarState } => {
  const car = newCar("sedan", 0, 0, 4, 0);
  const input: DriveInput = { throttle, brake: 0, steer: 0, handbrake: false };
  let deepest = -Infinity;
  for (let t = 0; t < seconds; t += DT) {
    driveCar(car, input, g, DT);
    deepest = Math.max(deepest, sunk(car, g));
  }
  return { deepest, car };
};

describe("a car on wheels against a steep bank (G-1158)", () => {
  it.each([
    ["W-3's basin's bank, 1.7 m over 1.5 m", 1.7, 1.5],
    ["a 3 m bank at 60°", 3, 1.7],
    ["a 1.2 m bank all but sheer", 1.2, 0.2],
  ])("stops at %s or climbs it, never under the ground, at any throttle", (_name, rise, run) => {
    const g = bank(rise, run);
    for (const throttle of [0.6, 0.8, 1]) {
      const { deepest, car } = into(g, throttle);
      expect(deepest, `throttle ${throttle}`).toBeLessThan(KERB);
      // Its centre of mass ends over the ground under it, not under the map.
      expect(car.pos.y, `throttle ${throttle}`).toBeGreaterThan(g.heightAt(car.pos.x, car.pos.z));
    }
  });

  it("still drives up a slope its wheels climb (a 1.6 m bank at 20°)", () => {
    const g = bank(1.6, 4.4);
    const { deepest, car } = into(g, 0.6);
    expect(car.pos.z).toBeGreaterThan(20);
    expect(car.pos.y).toBeGreaterThan(1.6);
    expect(deepest).toBeLessThan(KERB);
  });

  it.each([
    [3, 0.2, null],
    [3, 0.3, null],
    [2.5, 0.9, HELD],
    [1.5, 0.7, HELD],
  ] as const)("tipped off a %f m step side first (edge %f m off, at its wheel: %o), lies on the floor at its foot or on the edge, not through it nor in the step (G-1158 rounds 4, 5; G-1195)", (drop, edge, input) => {
    // Its side over the edge: it rolls off and lands at the step's foot. Read across the step, the
    // floor there sloped 80°: pushed sideways, not up, it fell through (round 4). Rolling back
    // against the step's face, its box went into it, deeper than a floor's reach, and through it
    // under the lower floor (round 5, with her at the wheel): the face is a wall to it now. Its
    // springs start at their sag, as it stands (G-1195): the bounce of springs from none threw it off
    // the edge before its floor met it, and hid the edge going 0.6 m into its floor between its
    // sides' points, where it hung and then turned upright through the step. Three headings, each held.
    for (const yaw of [0, 0.15, -0.3]) {
      const g: CarGround = { heightAt: (x) => (x > edge ? -drop : 0) };
      const car = newCar("sedan", 0, 0, 0, yaw);
      for (const w of car.wheels) w.compression = staticSag(vehicleSpec("sedan"));
      let lowest = Infinity;
      let inStep = 0;
      let edgeDeep = 0;
      for (let i = 0; i < 60 * 30; i++) {
        driveCar(car, input, g, DT);
        lowest = Math.min(lowest, car.pos.y);
        inStep = Math.max(inStep, intoStep(car, 0, (p) => edge - p.x));
        edgeDeep = Math.max(edgeDeep, edgeIn(car, (t) => v3(edge, 0, t), car.pos.z));
      }
      expect(lowest, `heading ${yaw}`).toBeGreaterThan(-drop);
      // Its box's lower edge lies some 0.13 m under its floor's points (what it drives over): so far, and a little.
      expect(inStep, `heading ${yaw}`).toBeLessThan(KERB);
      expect(edgeDeep, `heading ${yaw}`).toBeLessThan(KERB);
    }
  });

  it.each([1.5, 3])("driven nose first off a %f m step, it takes the edge on its floor, not into its box, nor turns upright through the step (G-1198)", (drop) => {
    // Its front wheels over the edge, it tips on it: the edge went 0.68 m into its floor between its
    // front and middle rows of points (2.25 m apart), it hung on it with its nose down, and its turn
    // back onto its wheels (kinematic, no contacts) swept its corners through the step. Three
    // headings, each held, at throttles from a crawl to a roll off it; a sedan and a hatchback (hung
    // on the edge, the hatchback's turn onto the lower level swept through the face).
    const edge = 3;
    const g: CarGround = { heightAt: (_x, z) => (z > edge ? -drop : 0) };
    for (const yaw of [0, 0.15, -0.3]) {
      let edgeDeep = 0;
      let inStep = 0;
      for (const model of ["sedan", "hatchback"] as const) {
        for (const throttle of [0.2, 0.3, 0.4, 0.5, 0.8]) {
          const car = newCar(model, 0, 0, 0, yaw);
          for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
          for (let i = 0; i < 60 * 12; i++) {
            driveCar(car, { throttle: i < 60 ? throttle : 0, brake: 0, steer: 0, handbrake: false }, g, DT);
            edgeDeep = Math.max(edgeDeep, edgeIn(car, (t) => v3(t, 0, edge), car.pos.x));
            inStep = Math.max(inStep, intoStep(car, 0, (p) => edge - p.z));
          }
        }
      }
      expect(edgeDeep, `heading ${yaw}`).toBeLessThan(KERB);
      expect(inStep, `heading ${yaw}`).toBeLessThan(KERB);
    }
  });

  it.each([0.4, 0.6])("driven at a %f m ridge between its wheels, narrower than it, it meets the ridge on its floor, not through it (G-1198 round 2)", (h) => {
    // Higher than its floor over the road, the ridge has the ends of each row of its floor's points on
    // the road either side of it: read only where the ground nears them, the rows let it through the
    // floor and half the box (0.53 m) and the car drove on over it.
    for (const w of [0.3, 0.8]) {
      const g: CarGround = { heightAt: (x, z) => (Math.abs(x) <= w / 2 && z >= 5 && z <= 40 ? h : 0) };
      const along = (x: number) => (t: number) => v3(x, h, Math.min(40, Math.max(5, t)));
      for (const yaw of [0, 0.05]) {
        for (const throttle of [0.3, 0.7]) {
          const car = newCar("sedan", 0, 0, 0, yaw);
          for (const w of car.wheels) w.compression = staticSag(vehicleSpec("sedan"));
          let deepest = 0;
          for (let i = 0; i < 60 * 6; i++) {
            driveCar(car, { throttle, brake: 0, steer: 0, handbrake: false }, g, DT);
            deepest = Math.max(deepest, edgeIn(car, along(-w / 2), car.pos.z), edgeIn(car, along(w / 2), car.pos.z));
          }
          expect(deepest, `width ${w}, heading ${yaw}, throttle ${throttle}`).toBeLessThan(KERB);
        }
      }
    }
  });

  it.each([0.3, 0.35, 0.4, 0.45, 0.5, 0.6])("driven straight at a %f m step, it climbs it or stops at it, never in it nor on its roof (G-1158 round 5)", (h) => {
    // Higher than what a car drives over (0.25 m), the step's face meets the body as a wall: at 0.45 m
    // and more, full throttle threw it on its roof onto the step, read as a slope steep enough to climb.
    for (const throttle of [0.2, 0.5, 1]) {
      const g: CarGround = { heightAt: (_x, z) => (z > 6 ? h : 0) };
      const car = newCar("sedan", 0, 0, 0, 0);
      let tilt = 1;
      let deepest = 0;
      for (let i = 0; i < 60 * 6; i++) {
        driveCar(car, { throttle, brake: 0, steer: 0, handbrake: false }, g, DT);
        tilt = Math.min(tilt, toWorld(car.q, v3(0, 1, 0)).y);
        deepest = Math.max(deepest, intoStep(car, h, (p) => p.z - 6));
      }
      expect(tilt, `throttle ${throttle}`).toBeGreaterThan(0.7);
      expect(deepest, `throttle ${throttle}`).toBeLessThan(KERB);
    }
  });
});

/*
 * A car set down astride a 0.3 m kerb (G-1203): the wheels of its one side on the kerb, its body at the
 * road's height, as a car placed there or turned onto its wheels there is. The ground under those wheels
 * came past their bump stops at once; the capped spring and the damper drove the side up and rolled the
 * car over while it crept at 1.3-2.7 m/s. A car that slow does not go over on a kerb.
 */
describe("a car set down astride a 0.3 m kerb (G-1203)", () => {
  /** The three seeds: how far off the kerb's line it stands (m) and how askew (rad). */
  const SEEDS = [
    [0, 0],
    [0.037, 0.021],
    [-0.052, -0.017],
  ] as const;
  /** Its least up (the body's y axis in the world) over 4 s, driven at 0.4 throttle while under 3 m/s. */
  const leastUp = (model: VehicleModel, edge: number, [dx, yaw]: readonly [number, number]): number => {
    const g: CarGround = { heightAt: (x) => (x > edge ? 0.3 : 0) };
    const car = newCar(model, dx, 0, 0, yaw);
    for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
    let least = 1;
    for (let i = 0; i < 60 * 4; i++) {
      driveCar(car, { ...HELD, throttle: Math.hypot(car.vel.x, car.vel.z) < 3 ? 0.4 : 0 }, g, DT);
      least = Math.min(least, toWorld(car.q, v3(0, 1, 0)).y);
    }
    return least;
  };
  const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[1]!;

  it.each(["sedan", "hatchback", "taxi", "van", "delivery"] as VehicleModel[])("a %s stays on its wheels, its kerb under its middle or its wheels", (model) => {
    for (const edge of [0, 0.3, 0.6]) {
      const ups = SEEDS.map((seed) => leastUp(model, edge, seed));
      expect(median(ups), `kerb's edge at ${edge} m: least up ${ups.map((u) => u.toFixed(2)).join(", ")}`).toBeGreaterThanOrEqual(0.5);
    }
  });
});

/*
 * A car landing over a hump or into a ditch at speed (G-1203, round 3): its wheels came past their bump
 * stops one by one as the ground rose under them, and the hard limit gave each its own impulse in turn,
 * the first rolling the body before the others took theirs: five of six cars went onto their side or
 * roof over a 0.6 m hump at 20 m/s. A car that clears it on the main branch clears it still.
 */
describe("a car landing over a hump or into a ditch at speed (G-1203)", () => {
  /** The three seeds: how far off the road's middle it drives (m) and how askew (rad). */
  const SEEDS = [
    [0, 0],
    [0.013, 0.02],
    [-0.021, -0.011],
  ] as const;
  /** The ground 10 m ahead: a hump `depth` high or a ditch as deep (steep sides, flat bottom), `len` long. */
  const ground = (kind: "hump" | "ditch", depth: number, len: number): CarGround => ({
    heightAt: (_x, z) => {
      if (z < 10 || z > 10 + len) return 0;
      const s = Math.sin(((z - 10) / len) * Math.PI);
      return kind === "hump" ? depth * s : -depth * Math.min(1, 3 * s);
    },
  });
  /** Its least up over 4 s from `speed` m/s straight at it, at half throttle. */
  const leastUp = (model: VehicleModel, g: CarGround, speed: number, [dx, yaw]: readonly [number, number]): number => {
    const spec = vehicleSpec(model);
    const car = newCar(model, dx, 0, 0, yaw);
    for (const w of car.wheels) {
      w.compression = staticSag(spec);
      w.omega = speed / spec.wheelRadius;
    }
    const ahead = toWorld(car.q, v3(0, 0, 1));
    car.vel = v3(ahead.x * speed, 0, ahead.z * speed);
    let least = 1;
    for (let i = 0; i < 60 * 4; i++) {
      driveCar(car, { ...HELD, throttle: 0.5 }, g, DT);
      least = Math.min(least, toWorld(car.q, v3(0, 1, 0)).y);
    }
    return least;
  };
  const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[1]!;
  const CASES: [string, VehicleModel[], CarGround, number][] = [
    ["a 0.6 m hump 4 m long at 20 m/s", ["sedan", "hatchback", "taxi", "datsun"], ground("hump", 0.6, 4), 20],
    ["a 0.45 m ditch 8 m long at 15 m/s", ["taxi", "datsun"], ground("ditch", 0.45, 8), 15],
  ];

  it.each(CASES)("stays on its wheels over %s", (_, models, g, speed) => {
    for (const model of models) {
      const ups = SEEDS.map((seed) => leastUp(model, g, speed, seed));
      expect(median(ups), `${model}: least up ${ups.map((u) => u.toFixed(2)).join(", ")}`).toBeGreaterThanOrEqual(0.5);
    }
  });
});

/** The ground 10 m ahead: a dip `depth` deep (a sine), a hump as high or a ditch as deep (steep sides, flat bottom), `len` long. */
const across = (kind: "dip" | "hump" | "ditch", depth: number, len: number): CarGround => ({
  heightAt: (_x, z) => {
    if (z < 10 || z > 10 + len) return 0;
    const s = Math.sin(((z - 10) / len) * Math.PI);
    return kind === "dip" ? -depth * s : kind === "hump" ? depth * s : -depth * Math.min(1, 3 * s);
  },
});

/** Its least up and its roll (its right's height in the world) each step over 4 s from `speed` m/s straight at it, at half throttle. */
const driveAt = (model: VehicleModel, g: CarGround, speed: number, [dx, yaw]: readonly [number, number]): { least: number; rolls: number[] } => {
  const spec = vehicleSpec(model);
  const car = newCar(model, dx, 0, 0, yaw);
  for (const w of car.wheels) {
    w.compression = staticSag(spec);
    w.omega = speed / spec.wheelRadius;
  }
  const ahead = toWorld(car.q, v3(0, 0, 1));
  car.vel = v3(ahead.x * speed, 0, ahead.z * speed);
  let least = 1;
  const rolls: number[] = [];
  for (let i = 0; i < 60 * 4; i++) {
    driveCar(car, { ...HELD, throttle: 0.5 }, g, DT);
    least = Math.min(least, toWorld(car.q, v3(0, 1, 0)).y);
    rolls.push(toWorld(car.q, v3(1, 0, 0)).y);
  }
  return { least, rolls };
};

/** The middle of three. */
const middle = (xs: number[]): number => [...xs].sort((a, b) => a - b)[1]!;

/*
 * A car driven straight into a dip or a ditch alike under both its sides (G-1227): the points of its
 * body that met the ground were solved one after the other from the left, the first took the impulse
 * of both and rolled it onto its side, one of each pair of mirrored starts and not the other. Driven
 * in straight, it lands on its wheels, its roll from straight down the middle under 0.1 and mirrored
 * starts' rolls within 0.4 of mirrored (one on its side and the other on its wheels, 1-2 before).
 */
describe("a car driven straight into a dip or a ditch alike under both its sides (G-1227)", () => {
  /** The three seeds: straight down the middle, and a mirrored pair off it (m, rad). */
  const SEEDS = [
    [0, 0],
    [0.013, 0.02],
    [-0.013, -0.02],
  ] as const;
  const MODELS: VehicleModel[] = ["sedan", "hatchback", "taxi", "van", "delivery", "datsun"];
  const CASES: [string, CarGround, number][] = [
    ["a 0.6 m dip 7 m long at 20 m/s", across("dip", 0.6, 7), 20],
    ["a 0.6 m ditch 6 m long at 15 m/s", across("ditch", 0.6, 6), 15],
  ];

  it.each(CASES)("lands on its wheels from %s, mirrored starts rolling it mirrored", (_, g, speed) => {
    for (const model of MODELS) {
      const runs = SEEDS.map((seed) => driveAt(model, g, speed, seed));
      const ups = runs.map((r) => r.least.toFixed(2)).join(", ");
      const sides = runs.map((r) => Math.max(...r.rolls.map(Math.abs)));
      expect(middle(sides), `${model}: most roll ${sides.map((s) => s.toFixed(2)).join(", ")}`).toBeLessThan(0.5);
      expect(middle(runs.map((r) => r.least)), `${model}: least up ${ups}`).toBeGreaterThanOrEqual(0.5);
      expect(sides[0], `${model}: most roll from straight down the middle`).toBeLessThan(0.1);
      const [left, right] = [runs[1]!.rolls, runs[2]!.rolls];
      expect(Math.max(...left.map((r, i) => Math.abs(r + right[i]!))), `${model}: mirrored starts' rolls apart`).toBeLessThan(0.4);
    }
  });
});

/*
 * Mirrored starts into a dip or a ditch alike under both its sides (G-1255): the suspension's hard
 * limit moved an axle's two wheels past their stops one after the other from the left, the second
 * taking what was left after the first, so a start and its mirror drifted 1.6e-3 apart in 2 s. Its
 * whole state, the wheels' left and right swapped, stays mirrored to rounding.
 */
describe("mirrored starts into a dip or a ditch stay mirrored (G-1255)", () => {
  const PAIRS = [
    [0.013, 0.02],
    [0.021, 0.011],
    [0.007, 0.015],
  ] as const;
  const MODELS: VehicleModel[] = ["sedan", "hatchback", "taxi", "van", "delivery", "datsun"];
  const CASES: [string, CarGround, number][] = [
    ["a 0.6 m dip 7 m long at 20 m/s", across("dip", 0.6, 7), 20],
    ["a 0.6 m ditch 6 m long at 15 m/s", across("ditch", 0.6, 6), 15],
  ];
  /** A car after 2 s from `speed` m/s straight at it, at half throttle. */
  const after = (model: VehicleModel, g: CarGround, speed: number, dx: number, yaw: number): CarState => {
    const spec = vehicleSpec(model);
    const car = newCar(model, dx, 0, 0, yaw);
    for (const w of car.wheels) w.omega = speed / spec.wheelRadius;
    const ahead = toWorld(car.q, v3(0, 0, 1));
    car.vel = v3(ahead.x * speed, 0, ahead.z * speed);
    for (let i = 0; i < 120; i++) driveCar(car, { ...HELD, throttle: 0.5 }, g, DT);
    return car;
  };
  /** How far `b` is from the mirror of `a` across x = 0 (a pseudovector's spin mirrored too; the wheels left for right). */
  const offMirror = (a: CarState, b: CarState): number => {
    const d = [a.pos.x + b.pos.x, a.pos.y - b.pos.y, a.pos.z - b.pos.z, a.q.w - b.q.w, a.q.x - b.q.x, a.q.y + b.q.y, a.q.z + b.q.z];
    d.push(a.vel.x + b.vel.x, a.vel.y - b.vel.y, a.vel.z - b.vel.z, a.ang.x - b.ang.x, a.ang.y + b.ang.y, a.ang.z + b.ang.z);
    a.wheels.forEach((w, i) => {
      const m = b.wheels[i ^ 1]!;
      d.push(w.compression - m.compression, w.omega - m.omega, w.alpha + m.alpha);
    });
    return Math.max(...d.map(Math.abs));
  };

  it.each(CASES)("drives into %s and out mirrored", (_, g, speed) => {
    const off = MODELS.map((model) => {
      const apart = PAIRS.map(([dx, yaw]) => offMirror(after(model, g, speed, dx, yaw), after(model, g, speed, -dx, -yaw)));
      return { model, apart: middle(apart) };
    });
    expect(off.filter((o) => !(o.apart < 1e-9))).toEqual([]);
  });
});

/*
 * A short car driven over a dip, a hump or a ditch 0.6 m deep at speed (G-1230): its bumper struck the
 * far bank and pitched it up, its rear came down on the bump stops and the body, and both threw it back
 * (the stop an elastic spring, the body's edge bouncing at 0.4): it left the ground nose down at 2 rad/s
 * and went over its bonnet on landing. It stays on its wheels.
 */
describe("a short car over a dip, a hump or a ditch its bumper strikes (G-1230)", () => {
  /** The three seeds: straight down the middle, and a pair off it (m, rad). */
  const SEEDS = [
    [0, 0],
    [0.021, 0.011],
    [-0.021, -0.011],
  ] as const;
  const CASES: [string, VehicleModel, CarGround, number][] = [
    ["a 0.6 m dip 7 m long at 20 m/s", "hatchback", across("dip", 0.6, 7), 20],
    ["a 0.6 m hump 7 m long at 25 m/s", "hatchback", across("hump", 0.6, 7), 25],
    ["a 0.6 m ditch 6 m long at 15 m/s", "datsun", across("ditch", 0.6, 6), 15],
  ];

  it.each(CASES)("stays on its wheels over %s (%s)", (_, model, g, speed) => {
    const ups = SEEDS.map((seed) => driveAt(model, g, speed, seed).least);
    expect(middle(ups), `${model}: least up ${ups.map((u) => u.toFixed(2)).join(", ")}`).toBeGreaterThanOrEqual(0.5);
  });
});

/*
 * A car into a dip alike under both its sides from a start a little off its middle or askew (G-1235):
 * flying off the near bank it struck the far one with one corner of its bumper or sill, the corner's
 * mirror a centimetre over the ground, and that lone corner stopped dead in one substep rolled it
 * 1-2 rad/s onto its side. The body's contact is soft (ADR-0120 D5): it stays on its wheels.
 */
describe("a car into a dip from a start a little off its middle (G-1235)", () => {
  /** The mirrored pairs of starts off the middle (m, rad), each with the straight start making three. */
  const PAIRS = [
    [0.013, 0.02],
    [0.021, 0.011],
  ] as const;
  const CASES: [string, VehicleModel[], CarGround, number][] = [
    ["a 0.6 m dip 6 m long at 20 m/s", ["sedan", "taxi", "datsun"], across("dip", 0.6, 6), 20],
    ["a 0.6 m dip 7 m long at 25 m/s", ["delivery", "taxi"], across("dip", 0.6, 7), 25],
  ];

  it.each(CASES)("stays on its wheels from %s", (_, models, g, speed) => {
    for (const model of models) {
      for (const [dx, yaw] of PAIRS) {
        const ups = ([[0, 0], [dx, yaw], [-dx, -yaw]] as const).map((seed) => driveAt(model, g, speed, seed).least);
        expect(middle(ups), `${model} ±(${dx}; ${yaw}): least up ${ups.map((u) => u.toFixed(2)).join(", ")}`).toBeGreaterThanOrEqual(0.5);
      }
    }
  });
});
