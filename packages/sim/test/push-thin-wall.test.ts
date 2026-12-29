import { describe, expect, it } from "vitest";
import { pushPlayerOut } from "../src/systems/traffic-push";
import { fitsAlong, wedged } from "../src/world/vehicle/beside-car";
import { partPlayer } from "../src/world/vehicle/push-player";
import { ctxOf } from "./police-crew-scene";
import { type CarScene, R, besideCar } from "./push-player-scene";
import { press } from "./strike-helpers";

/*
 * Her deep in a street vehicle's footprint with something thin in the way out of it (G-2172): a fence or a wall a few
 * centimetres thick along the vehicle's side, a corner of two, another vehicle past it. The whole way out has to be
 * free, not only its end: past the thin thing there is room for her again.
 */

/** Street vehicles where the first car stood (and `beside` it), their lanes' drive aside: one push of each a step, after hers. */
const street = (s: CarScene, ...beside: number[]): (() => void) => {
  s.sim.world.remove(s.car);
  const vehicles = [0, ...beside].map((lat, i) => ({ id: 4_990_900 + i, position: s.at(lat, 0), yaw: s.car.yaw, vehicle: { half: { w: s.half.x, l: s.half.z } } }));
  return () => vehicles.forEach((v) => pushPlayerOut(ctxOf(s.sim), s.sim.player()!, v as never));
};
const her = (s: CarScene) => s.local(s.sim.player()!.position);
/** Where she stands `deep` m in the left side. */
const inside = (s: CarScene, deep: number) => -(s.half.x + R - deep);

describe("a push out of a vehicle past something thin (G-2172)", () => {
  it.each([
    ["a wall 5 cm thick", 0.05, 3],
    ["a sheet 1 cm thick", 0.01, 3],
    ["a fence up to her waist", 0.05, 1.1],
  ])("leaves her on her side of %s, up to it", (_, thick, height) => {
    for (const deep of [0.7, 0.9]) {
      const s = besideCar();
      const push = street(s);
      const lat = inside(s, deep);
      // Its far face at the vehicle's side: past it she would stand free of both.
      s.wall([-s.half.x, -s.half.x + thick], [-4, 4], {}, height);
      s.stand(lat, 0);
      push();
      // Up to its near face, or where she stood when she was nearer to it already.
      expect(her(s).lat, `${deep} m deep`).toBeCloseTo(Math.min(lat, -s.half.x + thick + R), 3);
      expect(her(s).fwd, `${deep} m deep`).toBeCloseTo(0, 3);
    }
  });

  it("with the thin wall by another vehicle's side too, and in a corner of two walls", () => {
    for (const [name, beside, ahead] of [["two vehicles", [-2.2], false], ["a corner", [], true]] as const) {
      const s = besideCar();
      const push = street(s, ...beside);
      const lat = inside(s, 0.7);
      s.wall([-s.half.x, -s.half.x + 0.05], [-4, 0.6]);
      if (ahead) s.wall([-s.half.x, s.half.x], [0.6, 0.65]);
      s.stand(lat, 0);
      push();
      expect(her(s).lat, name).toBeCloseTo(lat, 3);
      expect(her(s).fwd, name).toBeCloseTo(0, 3);
    }
  });
});

/** She walks `turn` off its heading for up to 4 s, or stands (null): the farthest she got, how near the wall's near face, her longest step while in the vehicle's length. */
const go = (s: CarScene, push: () => void, turn: number | null): { fwd: number; lat: number; step: number } => {
  s.stand(inside(s, 0.7), 0, turn ?? 0);
  push();
  let last = her(s);
  const out = { fwd: 0, lat: last.lat, step: 0 };
  for (let i = 0; i < 240 && Math.abs(out.fwd) < s.half.z + R; i++) {
    s.sim.step(turn === null ? undefined : press({ moveZ: 1 }));
    push();
    const p = her(s);
    out.fwd = p.fwd;
    out.lat = Math.min(out.lat, p.lat);
    out.step = Math.max(out.step, Math.hypot(p.lat - last.lat, p.fwd - last.fwd));
    last = p;
  }
  return out;
};

describe("her way out from between a vehicle and a thin wall (G-2172)", () => {
  it("is along the wall, past either end of the vehicle, on her side of it all the way", () => {
    for (const [turn, way] of [[0, 1], [Math.PI, -1]] as const) {
      const s = besideCar();
      const push = street(s);
      s.wall([-s.half.x, -s.half.x + 0.05], [-4, 4]);
      const w = go(s, push, turn);
      expect(w.fwd * way, `${turn}`).toBeGreaterThanOrEqual(s.half.z + R - 1e-3);
      expect(w.lat, `${turn}`).toBeGreaterThan(-s.half.x + 0.05);
    }
  });

  it("with every way shut, she stands still where she is, walks about in there and never through; once it drove on she is let be", () => {
    const boxed = () => {
      const s = besideCar();
      const push = street(s);
      for (const k of [-1, 1]) {
        const side = [k * s.half.x, k * (s.half.x - 0.05)].sort((a, b) => a - b) as [number, number];
        s.wall(side, [-0.65, 0.65]);
        s.wall([-s.half.x, s.half.x], k < 0 ? [-0.65, -0.6] : [0.6, 0.65]);
      }
      return { s, push };
    };
    const still = boxed();
    expect(go(still.s, still.push, null).step).toBeLessThan(1e-3);
    for (const turn of [0, Math.PI, 0.5, -Math.PI / 2]) {
      const { s, push } = boxed();
      const w = go(s, push, turn);
      expect(Math.abs(w.fwd), `${turn}`).toBeLessThan(0.6);
      expect(w.lat, `${turn}`).toBeGreaterThan(-s.half.x + 0.05);
    }
    const at = her(still.s);
    for (let i = 0; i < 30; i++) still.s.sim.step();
    expect(Math.hypot(her(still.s).lat - at.lat, her(still.s).fwd - at.fwd)).toBeLessThan(1e-3);
  });
});

describe("out of a car with physics, something thin across the way (G-2181)", () => {
  /** The car standing where it stood, she found in it: where she is after they were parted. */
  const parted = (s: CarScene, lat: number, fwd = 0) => {
    s.stand(lat, fwd);
    partPlayer(ctxOf(s.sim), s.sim.player()!, [s.car], new Map([[s.car.id, { pos: s.car.car.pos, q: s.car.car.q }]]));
    return her(s);
  };

  it("set down deep in it, she is out over an edge with the whole way free, not past the thin wall along the nearest", () => {
    for (const thick of [0.05, 0.01]) {
      const s = besideCar();
      // Its far face a centimetre in from the car's side: past it she would stand free of both.
      s.wall([-s.half.x + 0.01, -s.half.x + 0.01 + thick], [-4, 4]);
      expect(parted(s, -0.3).lat, `${thick} m`).toBeCloseTo(s.half.x + R, 3);
      // Off the wall's end the nearest edge is the way out as before.
      const past = besideCar();
      past.wall([-past.half.x + 0.01, -past.half.x + 0.01 + thick], [0.2 + R + 0.01, 4]);
      expect(parted(past, -0.3, 0.2).lat, `${thick} m`).toBeCloseTo(-(past.half.x + R), 3);
    }
  });

  it("with thin walls along every edge she stays where she is", () => {
    const s = besideCar();
    for (const k of [-1, 1]) {
      s.wall([k * (s.half.x - 0.01), k * (s.half.x - 0.05)].sort((a, b) => a - b) as [number, number], [-s.half.z, s.half.z]);
      s.wall([-s.half.x, s.half.x], [k * (s.half.z - 0.01), k * (s.half.z - 0.05)].sort((a, b) => a - b) as [number, number]);
    }
    const p = parted(s, -0.3, 0.2);
    expect(p.lat).toBeCloseTo(-0.3, 3);
    expect(p.fwd).toBeCloseTo(0.2, 3);
  });

  it("where she is let out she has room for her whole body, however near something she was in the car", () => {
    const s = besideCar();
    // Across the car and past both its sides, its near face 0.2 m ahead of her: out by a side she would stand in it.
    s.wall([-3, 3], [0.2, 0.25]);
    expect(parted(s, -0.3, 0).fwd).toBeCloseTo(-(s.half.z + R), 3);
  });

  it("by its side already, a thin wall a hand's breadth from her stops her on her side of it", () => {
    for (const to of [0.05, 0.1]) {
      const s = besideCar();
      const lat = inside(s, 0.3);
      s.wall([lat - to - 0.02, lat - to], [-4, 4]);
      expect(parted(s, lat).lat, `${to} m`).toBeCloseTo(lat, 3);
      // With none she is out by the car's side.
      expect(parted(besideCar(), lat).lat).toBeCloseTo(-(s.half.x + R), 3);
    }
  });
});

describe("a vehicle driving into her, something thin across its way (G-2172)", () => {
  const from = { x: 0, z: 0 };
  const slid = (gap: (p: { x: number; z: number }) => number, depth: number) =>
    wedged([gap], from, from, { out: { x: 0, z: 1 }, depth, slides: true }, () => -1);

  it("does not put her past it", () => {
    // 1 cm thick, 0.5 m ahead of her: 1 m on there is room again.
    const p = slid((q) => Math.max(0, 0.5 - q.z, q.z - 0.51), 1);
    expect(p.z).toBeCloseTo(0.5 - R, 4);
  });

  it("nor does a push that only goes straight, however far past it there is room", () => {
    const wall = (q: { x: number; z: number }) => Math.max(0, 0.5 - q.z, q.z - 0.51);
    expect(wedged([wall], from, from, { out: { x: 0, z: 1 }, depth: 3 }, () => -1).z).toBeCloseTo(0.5 - R, 4);
  });

  it("a way that ends against something is free up to a micrometre of rounding, no more", () => {
    const upTo = (short: number) => fitsAlong([(q) => 1 - q.z], from, { x: 0, z: 1 - R + short });
    expect([upTo(0), upTo(0.8e-6), upTo(1.5e-6)]).toEqual([true, true, false]);
  });

  it("takes her on by a post beside her way that her body only brushes", () => {
    const p = slid((q) => Math.hypot(q.x - 0.3, q.z - 0.05), 0.1);
    expect(p.z).toBeCloseTo(0.1, 4);
  });
});
