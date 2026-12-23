import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import type { SimContext } from "../src/world/context";
import { floorOf, wayOut } from "../src/world/vehicle/beside-car";
import { exitSpot } from "../src/world/vehicle/door-approach";
import { ctxOf } from "./police-crew-scene";
import { type Car, type CarScene, R, besideCar } from "./push-player-scene";
import { press } from "./strike-helpers";

/*
 * Where she gets out of a car hemmed in (ADR-0136 stage 1): never into another car (G-1088), and out by its
 * front, its rear or past the car beside it when both its sides are shut (G-1972).
 */

/** She at the wheel of the first car presses the key and is out, or not; where she stands then in its frame. */
const getOut = (s: CarScene): { lat: number; fwd: number } | null => {
  s.sim.session.driving = s.car.id;
  s.sim.step();
  s.sim.step(press({ interact: true }));
  for (let i = 0; i < 300 && s.sim.session.carAct; i++) s.sim.step();
  return s.sim.session.driving === null ? s.local(s.sim.player()!.position) : null;
};
/** Another car's side `gap` metres off the first one's side (-1 its left). */
const beside = (s: CarScene, side: number, gap: number): Car => s.add(side * (2 * s.half.x + gap), 0);

describe("getting out of a car beside her others (G-1088)", () => {
  it("on the other side when another car of hers shuts the driver's, by the door when it leaves room for her", () => {
    // The spot is 0.7 m off the side, her body 0.38 m round it.
    const shut = besideCar();
    beside(shut, -1, 0.7 + R - 0.06);
    expect(getOut(shut)!.lat).toBeGreaterThan(shut.half.x + R);
    const open = besideCar();
    beside(open, -1, 0.7 + R + 0.06);
    expect(getOut(open)!.lat).toBeLessThan(-(open.half.x + R));
  });
});

describe("a car or a street vehicle on another floor", () => {
  it("does not shut the driver's side: her body's height (1.8 m) between them", () => {
    for (const street of [false, true]) {
      for (const [up, left] of [[1.7, false], [1.9, true], [-1.7, false], [-1.9, true]] as const) {
        const s = besideCar();
        const other = beside(s, -1, 0.7);
        other.car.pos = { ...other.car.pos, y: other.car.pos.y + up };
        other.position = { ...other.position, y: other.position.y + up };
        if (street) {
          s.sim.world.remove(other);
          s.sim.world.add({ ...other, car: undefined, vehicle: { half: { w: s.half.x, l: s.half.z }, v: 0 } } as unknown as Entity);
        }
        expect(wayOut(ctxOf(s.sim), s.car)!.left, `${street ? "a street vehicle" : "a car"} ${up} m over`).toBe(left);
      }
    }
  });
});

describe("where the clip of getting out leaves her", () => {
  it("she stands there when there is room, else at the place by the door that has it", () => {
    for (const [off, clip] of [[R + 0.04, true], [R - 0.04, false]] as const) {
      const s = besideCar();
      const c = exitSpot(s.car.car);
      const end = s.local({ x: s.car.position.x + c.x, z: s.car.position.z + c.z });
      // A post off the clip's end, on its far side from the place by the door (0.7 m off the side, 0.4 m ahead of the middle).
      const [dx, dz] = [end.lat + s.half.x + 0.7, end.fwd - 0.4];
      const d = Math.hypot(dx, dz);
      expect(d).toBeGreaterThan(0.08);
      const k = Math.abs(dz) > Math.abs(dx) ? Math.sign(dz) : 0;
      const j = k === 0 ? Math.sign(dx) : 0;
      s.wall([end.lat + j * off - (k ? 0.1 : 0) + Math.min(0, j * 0.2), end.lat + j * off + (k ? 0.1 : 0) + Math.max(0, j * 0.2)], [end.fwd + k * off - (j ? 0.1 : 0) + Math.min(0, k * 0.2), end.fwd + k * off + (j ? 0.1 : 0) + Math.max(0, k * 0.2)]);
      const out = getOut(s)!;
      const at = clip ? end : { lat: -s.half.x - 0.7, fwd: 0.4 };
      expect(Math.hypot(out.lat - at.lat, out.fwd - at.fwd), `${off} m`).toBeLessThan(0.03);
    }
  });
});

/** Both sides shut: a post by each, 0.4 m off the car. */
const shutSides = (s: CarScene): void => {
  for (const k of [-1, 1]) s.wall(k < 0 ? [-s.half.x - 0.9, -s.half.x - 0.4] : [s.half.x + 0.4, s.half.x + 0.9], [0.2, 0.7]);
};
/** A wall across the car's front (1) or rear (-1), 0.5 m off it. */
const shutEnd = (s: CarScene, k: number): Entity => s.wall([-3, 3], k > 0 ? [s.half.z + 0.5, s.half.z + 0.7] : [-s.half.z - 0.7, -s.half.z - 0.5]);

describe("getting out with both sides shut (G-1972)", () => {
  it("by its front, by its rear when the front is shut too, and not at all behind walls all round", () => {
    const front = besideCar();
    shutSides(front);
    expect(getOut(front)!.fwd).toBeCloseTo(front.half.z + 0.7, 1);
    const rear = besideCar();
    shutSides(rear);
    shutEnd(rear, 1);
    expect(getOut(rear)!.fwd).toBeCloseTo(-rear.half.z - 0.7, 1);
    const none = besideCar();
    none.wall([-none.half.x - 0.5, -none.half.x - 0.3], [-3, 3]);
    none.wall([none.half.x + 0.3, none.half.x + 0.5], [-3, 3]);
    shutEnd(none, 1);
    shutEnd(none, -1);
    expect(getOut(none)).toBeNull();
    expect(none.sim.session.carAct).toBeNull();
  });

  it("past the car beside it in a tight bay, a parked one or one of hers, at the first place with room", () => {
    for (const parked of [false, true]) {
      const s = besideCar();
      shutEnd(s, 1);
      shutEnd(s, -1);
      s.wall([s.half.x + 0.3, s.half.x + 0.5], [-3, 3]);
      const lat: [number, number] = [-3 * s.half.x - 0.35, -s.half.x - 0.35];
      if (parked) s.wall(lat, [-s.half.z, s.half.z], { parkedCar: { place: "test", model: "sedan", tint: 0, yaw: s.car.yaw } as unknown as NonNullable<Entity["parkedCar"]> }, 1.4);
      else beside(s, -1, 0.35);
      const out = getOut(s)!;
      // The car's far side is 0.35 m and a car's width off hers; every 0.25 m from 0.7 m on.
      const past = 0.35 + 2 * s.half.x + R;
      const at = 0.7 + Math.ceil((past - 0.7) / 0.25) * 0.25;
      expect(out.lat, parked ? "parked" : "hers").toBeCloseTo(-(s.half.x + at), 2);
      expect(out.fwd).toBeCloseTo(0.4, 1);
    }
  });

  it("no farther than 4 m off its side", () => {
    // Its neighbour a van's width or a lorry's and a half: room 3.7 m off the side, or 4.2 m.
    for (const [far, out] of [[3.2, true], [3.75, false]] as const) {
      const s = besideCar();
      shutEnd(s, 1);
      shutEnd(s, -1);
      s.wall([s.half.x + 0.3, s.half.x + 0.5], [-3, 3]);
      s.wall([-s.half.x - far, -s.half.x - 0.5], [-3, 3], { parkedCar: { place: "test", model: "sedan", tint: 0, yaw: s.car.yaw } as unknown as NonNullable<Entity["parkedCar"]> });
      expect(getOut(s) !== null, `${far} m`).toBe(out);
    }
  });

  it("never through a wall to the free ground behind it, nor off a deck's edge", () => {
    const s = besideCar();
    shutSides(s);
    const free = wayOut(ctxOf(s.sim), s.car)!;
    expect(free.left).toBe(false);
    // A thin wall right at its front, the place past it free: the rear.
    s.wall([-3, 3], [s.half.z + 0.05, s.half.z + 0.2]);
    const toFwd = (ctx: SimContext) => {
      const w = wayOut(ctx, s.car);
      return w && w.at.x * Math.sin(s.car.yaw) + w.at.z * Math.cos(s.car.yaw);
    };
    expect(toFwd(ctxOf(s.sim))!).toBeLessThan(-s.half.z);
    // The ground behind it lower by more than she steps (0.45 m), or by less.
    for (const [drop, rear] of [[0.4, true], [0.5, false]] as const) {
      const ctx = ctxOf(s.sim);
      const g = ctx.streamer.ground;
      const [tx, tz] = [Math.sin(s.car.yaw), Math.cos(s.car.yaw)];
      const y = floorOf(s.car);
      const low = Object.create(g, {
        heightAt: { value: (x: number, z: number) => y - ((x - s.car.position.x) * tx + (z - s.car.position.z) * tz < -s.half.z ? drop : 0) },
      }) as typeof g;
      const edge = Object.create(ctx, { streamer: { value: Object.create(ctx.streamer, { ground: { value: low } }) } }) as SimContext;
      expect((toFwd(edge) ?? 0) < -s.half.z, `${drop} m`).toBe(rear);
    }
  });
});
