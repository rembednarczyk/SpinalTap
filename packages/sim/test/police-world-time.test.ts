import { type DriveInput, bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, ground } from "../src";
import { ONCOMING_TIME, pitSide } from "../src/world/police-pit-approach";
import type { CarState } from "../src/world/vehicle/state";
import { PACE, type Slow, ctxOf, frame, slowed } from "./car-pace-scene";
import { carAt, teleportPlayer } from "./helpers";
import { approachScene } from "./police-pit-approach-scene";
import { LUBARTOWSKA } from "./police-pit-oncoming-scene";
import { type PitScene, pitScene } from "./police-pit-scene";

/*
 * Tessen's drivers in the world's time (ADR-0136 stage 4a, G-1863): their cars are slowed with the world, so what crosses
 * their way is foreseen in their own seconds, and she and her car, in hers, come on the faster.
 */

type Car = Entity & { car: CarState };
const SLOWED: readonly Slow[] = ["scanner", "overdrive"];

/** The unit's controls on Grafa at 12 m/s with `cross` put 12 m on along the lane, `off` m to its right, coming onto it. */
const controls = (slow: Slow, cross: (s: PitScene, x: number, z: number, yaw: number) => void, off: number, moveZ = 0): DriveInput => {
  const s = pitScene({ level: 2 });
  const yaw = s.yaw();
  const p = s.her.car.pos;
  slowed(s.sim, slow);
  cross(s, p.x + Math.sin(yaw) * 12 + Math.cos(yaw) * off, p.z + Math.cos(yaw) * 12 - Math.sin(yaw) * off, yaw - Math.PI / 2);
  s.step(frame(slow, { moveZ }));
  return s.u.input;
};
const byCar = (v: number) => (s: PitScene, x: number, z: number, yaw: number): void => {
  s.her.car = Object.assign(s.her.car, carAt(s.sim, "sedan", x, z, yaw));
  s.her.car.vel = { x: Math.sin(yaw) * v, y: 0, z: Math.cos(yaw) * v };
  s.her.yaw = yaw;
};
const onFoot = (s: PitScene, x: number, z: number, yaw: number): void => {
  s.sim.session.driving = null;
  delete s.sim.player()!.seated;
  // Her car off the way.
  s.her.car.pos = { ...s.her.car.pos, x: s.her.car.pos.x + 60 };
  teleportPlayer(s.sim, ground(x, z, 0.05), yaw);
};

/** Hers out of the way; on it instead what goes by the world's time: a car nobody drives, one of the traffic's, someone on foot. */
const byWorld = (kind: "car" | "traffic" | "walker", v: number) => (s: PitScene, x: number, z: number, yaw: number): void => {
  s.her.car.pos = { ...s.her.car.pos, x: s.her.car.pos.x + 60 };
  const at = { x, y: s.unit.position.y, z };
  const velocity = { x: Math.sin(yaw) * v, y: 0, z: Math.cos(yaw) * v };
  const e = { id: 9_990_030, position: at, prevPosition: { ...at }, yaw, prevYaw: yaw, pitch: 0, velocity };
  if (kind === "car") {
    const car = carAt(s.sim, "tessen-hover", x, z, yaw);
    car.vel = { ...velocity };
    s.sim.world.add({ ...e, car } as Entity);
  } else if (kind === "traffic") {
    s.sim.world.add({ ...e, view: { kind: "vehicle", model: "sedan", tint: 0 }, vehicle: { route: 0, index: 0, guest: false, half: { l: 2.2, w: 0.9 }, s: 0, v, aside: 0, blocked: 0, horn: 0, panic: null, damage: 0 } } as Entity);
  } else s.sim.world.add({ ...e, body: { radius: 0.38, height: 1.8 } } as Entity);
};

describe("Tessen's drivers foresee her in the world's time (ADR-0136 stage 4a)", () => {
  it("her car crossing their way, on it in 2 s of theirs: they brake; at the world's own pace it is over 3 s off, they drive on", () => {
    // 8 m/s of hers.
    for (const slow of SLOWED) {
      const c = controls(slow, byCar(8), (8 / PACE[slow]) * 2);
      expect(c.brake, slow).toBeGreaterThan(0);
      expect(controls("none", byCar(8), (8 / PACE[slow]) * 2).throttle, slow).toBeGreaterThan(0);
      // Three seconds of theirs off: past what they foresee.
      expect(controls(slow, byCar(8), (8 / PACE[slow]) * 3).throttle, slow).toBeGreaterThan(0);
    }
  });

  it("so for her on foot", () => {
    for (const slow of SLOWED) {
      const probe = pitScene({ level: 2 });
      onFoot(probe, probe.her.car.pos.x + 10, probe.her.car.pos.z, 0);
      for (let i = 0; i < 30; i++) probe.step(frame("none", { moveZ: 1 }));
      const v = Math.hypot(probe.sim.player()!.velocity!.x, probe.sim.player()!.velocity!.z);
      expect(v).toBeGreaterThan(2);
      const walks = (s: PitScene, x: number, z: number, yaw: number): void => {
        onFoot(s, x, z, yaw);
        s.sim.player()!.velocity = { x: Math.sin(yaw) * v, y: 0, z: Math.cos(yaw) * v };
      };
      expect(controls(slow, walks, (v / PACE[slow]) * 2, 1).brake, slow).toBeGreaterThan(0);
      expect(controls("none", walks, (v / PACE[slow]) * 2, 1).throttle, slow).toBeGreaterThan(0);
      expect(controls(slow, walks, (v / PACE[slow]) * 3, 1).throttle, slow).toBeGreaterThan(0);
    }
  });

  it.each([["car", 8], ["traffic", 8], ["walker", 4]] as const)("what the world moves (%s) they foresee at its own speed, whatever the pace: on their way in 2 s it brakes them, in 3 s not", (kind, v) => {
    for (const slow of ["none", ...SLOWED] as const) {
      expect(controls(slow, byWorld(kind, v), v * 2).brake, slow).toBeGreaterThan(0);
      expect(controls(slow, byWorld(kind, v), v * 3).throttle, slow).toBeGreaterThan(0);
    }
  });

  it("the other way's lane beside her is read for 4 s of theirs, a car on it at the speed it is seen at", () => {
    for (const slow of ["none", ...SLOWED] as const) {
      const s = approachScene(LUBARTOWSKA);
      slowed(s.sim, slow);
      const yaw = s.her.yaw;
      const her = Math.hypot(s.her.car.vel.x, s.her.car.vel.z);
      const half = bodySpec("tessen-hover").half;
      // It comes on at 10 m/s of its own, `d` m from its nose to her front bumper, on the unit's side of her.
      const side = (d: number) => {
        const [f, l] = [bodySpec("sedan").half.z + half.z + d, 3];
        const p = s.her.car.pos;
        const car = carAt(s.sim, "tessen-hover", p.x + Math.sin(yaw) * f - Math.cos(yaw) * l, p.z + Math.cos(yaw) * f + Math.sin(yaw) * l, yaw + Math.PI);
        car.vel = { x: -Math.sin(yaw) * 10, y: 0, z: -Math.cos(yaw) * 10 };
        const e = s.sim.world.add({ id: 9_990_020, position: { ...car.pos }, prevPosition: { ...car.pos }, yaw: yaw + Math.PI, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, car } as Entity) as Car;
        const picked = pitSide(ctxOf(s.sim, { scan: slow === "scanner" }), s.her, s.body(s.units[0]!)!);
        s.sim.world.remove(e);
        return picked;
      };
      const reach = (her + 10 * PACE[slow]) * (ONCOMING_TIME / PACE[slow]);
      expect(side(reach - 3), `${slow}, inside`).toBeNull();
      expect(side(reach + 3), `${slow}, past it`).toBe(-1);
    }
  });

  it("someone walking on it is read at the speed they are seen at too", () => {
    for (const slow of ["none", ...SLOWED] as const) {
      const s = approachScene(LUBARTOWSKA);
      slowed(s.sim, slow);
      const yaw = s.her.yaw;
      const her = Math.hypot(s.her.car.vel.x, s.her.car.vel.z);
      // They come on at 4 m/s of the world's, `d` m before her front bumper, on the unit's side of her.
      const side = (d: number) => {
        const [f, l] = [bodySpec("sedan").half.z + 0.38 + d, 3];
        const p = s.her.car.pos;
        const at = { x: p.x + Math.sin(yaw) * f - Math.cos(yaw) * l, y: p.y, z: p.z + Math.cos(yaw) * f + Math.sin(yaw) * l };
        const e = s.sim.world.add({ id: 9_990_021, position: at, prevPosition: at, yaw, prevYaw: yaw, pitch: 0, velocity: { x: -Math.sin(yaw) * 4, y: 0, z: -Math.cos(yaw) * 4 }, body: { radius: 0.38, height: 1.8 } } as Entity);
        const picked = pitSide(ctxOf(s.sim, { scan: slow === "scanner" }), s.her, s.body(s.units[0]!)!);
        s.sim.world.remove(e);
        return picked;
      };
      const reach = (her + 4 * PACE[slow]) * (ONCOMING_TIME / PACE[slow]);
      expect(side(reach - 1), `${slow}, inside`).toBeNull();
      expect(side(reach + 1), `${slow}, past it`).toBe(-1);
    }
  });
});
