import { EMPTY_INPUT } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import type { PoliceUnit } from "../src/world/components/police";
import { THROUGH_SPEED } from "../src/world/vehicle/push-player";
import { type Car, type CarScene, R, besideCar } from "./push-player-scene";
import { press, record, roll } from "./strike-helpers";

/*
 * Her on foot against the cars with physics (G-1088, ADR-0136 stage 1, §2): a car is a wall to her and
 * she one to it; nothing carries her, crushes her, throws her or puts her on a car's other side.
 */

/** Her body is in the car's footprint by more than `by` metres. */
const inCar = (s: CarScene, by = 1e-3, of: Car = s.car): boolean => {
  const p = s.local(s.sim.player()!.position, of);
  return Math.abs(p.lat) < s.half.x + R - by && Math.abs(p.fwd) < s.half.z + R - by;
};
const her = (s: CarScene, of?: Car) => s.local(s.sim.player()!.position, of);
/** A patrol car's driver in it, as far as the push reads him: the first car as one of Tessen's on its way. */
const manned = (e: Car, seats: PoliceUnit["seats"] = ["in", "in"]): void => {
  e.police = { unit: 0, id: e.id, stage: "respond", crew: [], acts: [], seats, input: { ...EMPTY_INPUT, throttle: 0, brake: 0, steer: 0, handbrake: false } } as unknown as PoliceUnit;
};

describe("her on foot against a car standing (G-1088)", () => {
  it.each([
    ["its side", -2.5, 0, Math.PI / 2],
    ["its other side", 2.5, 0, -Math.PI / 2],
    ["its front", 0, 4, Math.PI],
    ["its rear", 0, -4, 0],
    ["a corner, slantwise", -2, 3.4, (3 * Math.PI) / 4],
  ])("stops her at %s: she never gets into it, running into it for 3 s", (_, lat, fwd, turn) => {
    const s = besideCar();
    s.stand(lat, fwd, turn);
    const stood = { ...s.car.position };
    for (let i = 0; i < 180; i++) {
      s.sim.step(press({ moveZ: 1, sprint: true }));
      expect(inCar(s), `step ${i}`).toBe(false);
      // On the side she came from till she slides off past its end.
      const p = her(s);
      if (Math.abs(lat) > 2.1 && Math.abs(p.fwd) < s.half.z) expect(Math.sign(p.lat)).toBe(Math.sign(lat));
    }
    // It is not pushed about by her.
    expect(Math.hypot(s.car.position.x - stood.x, s.car.position.z - stood.z)).toBeLessThan(0.01);
  });

  it("lets her by a hand's breadth from it, and past it a floor above or below", () => {
    const s = besideCar();
    const y = s.at(0, 0).y;
    s.stand(-(s.half.x + R + 0.02), 0);
    const p = { ...s.sim.player()!.position };
    s.sim.step();
    expect(Math.hypot(s.sim.player()!.position.x - p.x, s.sim.player()!.position.z - p.z)).toBeLessThan(1e-9);
    // Her body's height (1.8 m) between their floors: a car 1.85 m under her leaves her be, one 1.7 m under does not.
    for (const [up, moved] of [[1.85, false], [1.7, true]] as const) {
      // A slab for her to stand on, over the car.
      const t = besideCar();
      const slab = t.wall([-0.6, 0.6], [-0.6, 0.6], {}, up, up - 0.02);
      expect(slab.solid!.max.y).toBeCloseTo(y + up, 1);
      t.stand(0, 0);
      const pl = t.sim.player()!;
      pl.position = { ...pl.position, y: t.at(0, 0).y + up };
      pl.prevPosition = { ...pl.position };
      const from = { ...pl.position };
      t.sim.step();
      expect(Math.hypot(pl.position.x - from.x, pl.position.z - from.z) > 0.5, `${up} m over it`).toBe(moved);
      expect(Math.hypot(t.car.position.x - t.at(0, 0).x, t.car.position.z - t.at(0, 0).z)).toBeLessThan(0.05);
    }
  });

  it("put down in it (an old save, a teleport), is out over the nearest edge with room", () => {
    const s = besideCar();
    s.stand(-0.3, 0.2);
    s.sim.step();
    expect(her(s).lat).toBeCloseTo(-(s.half.x + R), 2);
    // A wall along the nearest side: the other side, not into the wall.
    const w = besideCar();
    w.wall([-w.half.x - 0.5, -w.half.x - 0.2], [-3, 3]);
    w.stand(-0.3, 0.2);
    w.sim.step();
    expect(her(w).lat).toBeCloseTo(w.half.x + R, 2);
    // The other side parked up by another car of hers: the nearer end.
    const c = besideCar();
    c.wall([-c.half.x - 0.5, -c.half.x - 0.2], [-3, 3]);
    c.add(c.half.x * 2 + 0.4, 0);
    c.stand(-0.3, 0.2);
    c.sim.step();
    expect(her(c).fwd).toBeCloseTo(c.half.z + R, 2);
  });
});

describe("her side of a car she is found in (G-1088)", () => {
  it("is where her middle is out of it: pressed there to a wall she stays there; with her middle in it she is out over another edge", () => {
    // Her middle 0.08 m out of the car's side (0.3 m deep in its footprint), or 0.05 m in it, a wall at her back.
    for (const [out, stays] of [[0.08, true], [0.25, true], [-0.05, false]] as const) {
      const s = besideCar();
      const lat = -(s.half.x + out);
      s.wall([lat - R - 0.21, lat - R - 0.01], [-4, 4]);
      s.stand(lat, 0);
      s.sim.step();
      const p = her(s);
      if (stays) expect(p.lat, `${out} m out`).toBeCloseTo(lat, 2);
      else expect(p.lat, `${out} m out`).toBeCloseTo(s.half.x + R, 2);
    }
  });
});

describe("a car driving into her on foot (G-1088)", () => {
  it("nobody at its wheel, stops dead at her front or rear at any speed: she stays where she stood, unhurt, it undamaged", () => {
    for (const [v, fwd] of [[2, 1], [4.9, 1], [9, 1], [-3, -1]] as const) {
      const s = besideCar();
      s.stand(0, fwd * (s.half.z + R + 0.5), Math.PI / 2);
      const p = { ...s.sim.player()!.position };
      const hits = record(s.sim, "VehicleHit");
      const over = record(s.sim, "VehicleRanOver");
      roll(s.car, v);
      for (let i = 0; i < 60; i++) {
        s.sim.step();
        expect(inCar(s, 5e-3), `${v} m/s, step ${i}`).toBe(false);
      }
      const now = s.sim.player()!.position;
      expect(Math.hypot(now.x - p.x, now.z - p.z), `${v} m/s`).toBeLessThan(0.02);
      expect(Math.hypot(s.car.car.vel.x, s.car.car.vel.z)).toBeLessThan(0.1);
      // Back by its move of the step it touched her in, no more.
      expect(Math.abs(her(s).fwd)).toBeLessThan(s.half.z + R + Math.abs(v) / 60 + 0.01);
      expect(hits).toEqual([]);
      expect(over).toEqual([]);
      expect(s.car.car.damage).toBe(0);
      expect(s.sim.player()!.health!.current).toBe(s.sim.player()!.health!.max);
    }
  });

  it("a patrol car with its driver goes through her from 5 m/s as before, and stops at her below; one its crew left stops at any speed", () => {
    const through = (v: number, seats: PoliceUnit["seats"]): boolean => {
      const s = besideCar();
      s.stand(0, s.half.z + R + 0.05, Math.PI / 2);
      manned(s.car, seats);
      let inside = false;
      for (let i = 0; i < 20; i++) {
        roll(s.car, v);
        s.sim.step();
        inside ||= inCar(s, 0.02);
      }
      return inside;
    };
    expect(THROUGH_SPEED).toBe(5);
    expect(through(5.3, ["in", "in"])).toBe(true);
    expect(through(4.7, ["in", "in"])).toBe(false);
    expect(through(9, ["out", "gone"])).toBe(false);
    expect(through(9, ["gone", "gone"])).toBe(false);
  });

  it("sliding into her with its side, moves her aside on her side; pressed to a wall she is not put on its other side nor in the wall, and it stops", () => {
    for (const walled of [false, true]) {
      const s = besideCar();
      const gap = 0.3;
      s.stand(-(s.half.x + R + gap), 0);
      const face = -(s.half.x + gap + 2 * R + 0.05);
      if (walled) s.wall([face - 0.2, face], [-4, 4]);
      const start = { ...s.car.position };
      const [rx, rz] = [Math.cos(s.car.yaw), -Math.sin(s.car.yaw)];
      for (let i = 0; i < 90; i++) {
        // Shoved to its left at 2 m/s, its wheels' grip whatever.
        s.car.car.asleep = false;
        s.car.car.vel = { x: -rx * 2, y: s.car.car.vel.y, z: -rz * 2 };
        s.sim.step();
        const p = her(s);
        expect(inCar(s, 5e-3), `step ${i}`).toBe(false);
        expect(p.lat).toBeLessThan(0);
      }
      const went = Math.hypot(s.car.position.x - start.x, s.car.position.z - start.z);
      const hers = s.sim.player()!.position;
      const lat = (hers.x - start.x) * rx + (hers.z - start.z) * rz;
      if (walled) {
        expect(went).toBeLessThan(gap + 0.06);
        expect(lat - R).toBeGreaterThan(face - 1e-3);
      } else {
        expect(went).toBeGreaterThan(1.5);
        expect(lat).toBeLessThan(-(s.half.x + R + 1.5));
      }
    }
  });

  it("between two of her cars closing on her from both sides, neither goes over her", () => {
    const s = besideCar();
    const other = s.add(-(2 * s.half.x + 2 * R + 0.3), 0);
    s.stand(-(s.half.x + R + 0.15), 0);
    const [rx, rz] = [Math.cos(s.car.yaw), -Math.sin(s.car.yaw)];
    for (let i = 0; i < 60; i++) {
      for (const [c, k] of [[s.car, -1], [other, 1]] as const) {
        c.car.asleep = false;
        c.car.vel = { x: rx * k * 2, y: c.car.vel.y, z: rz * k * 2 };
      }
      s.sim.step();
      expect(inCar(s, 0.01)).toBe(false);
      expect(inCar(s, 0.01, other)).toBe(false);
    }
    expect(her(s).lat).toBeLessThan(0);
    expect(her(s, other).lat).toBeGreaterThan(0);
  });
});

describe("a street vehicle's push of her (`traffic-push.ts`, ADR-0136 stage 1)", () => {
  /** A street vehicle standing in the first car's place, its lane's drive aside: the push alone. */
  const vehicleAt = (s: CarScene, up = 0): Entity => {
    const p = s.at(0, 0);
    return { id: 4_990_900, position: { ...p, y: p.y + up }, prevPosition: { ...p }, yaw: s.car.yaw, prevYaw: s.car.yaw, pitch: 0, vehicle: { half: { w: s.half.x, l: s.half.z } } } as unknown as Entity;
  };
  it("not from a floor above or below, and not into a wall", async () => {
    const { pushPlayerOut } = await import("../src/systems/traffic-push");
    const { ctxOf } = await import("./police-crew-scene");
    const pushed = (up: number, wall: boolean): { lat: number; fwd: number } => {
      const s = besideCar();
      s.sim.world.remove(s.car);
      const face = -(s.half.x + 2 * R - 0.05);
      if (wall) s.wall([face - 0.2, face], [-4, 4]);
      s.stand(-(s.half.x + R - 0.05), 0);
      const p = s.sim.player()!;
      p.position = s.at(-(s.half.x + R - 0.1), 0);
      pushPlayerOut(ctxOf(s.sim), p, vehicleAt(s, up) as never);
      return her(s);
    };
    const { half } = besideCar();
    expect(pushed(0, false).lat).toBeCloseTo(-(half.x + R), 3);
    expect(pushed(1.7, false).lat).toBeCloseTo(-(half.x + R), 3);
    expect(pushed(1.9, false).lat).toBeCloseTo(-(half.x + R - 0.1), 3);
    expect(pushed(-1.9, false).lat).toBeCloseTo(-(half.x + R - 0.1), 3);
    // The wall 5 cm too near for the whole push: she stands where the step found her, clear of it.
    expect(pushed(0, true).lat).toBeCloseTo(-(half.x + R - 0.05), 3);
  });
});
