import { describe, expect, it } from "vitest";
import { passesBy } from "../src/world/vehicle/beside-car";
import { comesWithin, goesThrough, leastAlong } from "../src/world/vehicle/door-approach";
import { type CarScene, besideCar } from "./push-player-scene";
import { press } from "./strike-helpers";

/*
 * The prompt at the wheel says what the key does (G-2049): "Get out" only where there is room for her by the car,
 * else that there is none.
 */

const EXIT = "prompt.car.exit";
const SHUT = "prompt.car.no-room";

/** She at the wheel of a car with walls all round it but on its open side, if any. */
const hemmed = (open?: "left" | "right" | "front" | "rear"): CarScene => {
  const s = besideCar();
  const { x, z } = s.half;
  if (open !== "left") s.wall([-x - 0.5, -x - 0.3], [-3, 3]);
  if (open !== "right") s.wall([x + 0.3, x + 0.5], [-3, 3]);
  if (open !== "front") s.wall([-3, 3], [z + 0.5, z + 0.7]);
  if (open !== "rear") s.wall([-3, 3], [-z - 0.7, -z - 0.5]);
  s.sim.session.driving = s.car.id;
  s.sim.step();
  return s;
};
/** She presses the key: is she out once the clip is through? */
const pressed = (s: CarScene): boolean => {
  s.sim.step(press({ interact: true }));
  for (let i = 0; i < 300 && s.sim.session.carAct; i++) s.sim.step();
  return s.sim.session.driving === null;
};

describe("the prompt at the wheel (G-2049)", () => {
  it("says there is no room behind walls all round, and the key does nothing", () => {
    const s = hemmed();
    expect(s.sim.session.focusPrompt).toBe(SHUT);
    expect(pressed(s)).toBe(false);
    s.sim.step();
    expect(s.sim.session.focusPrompt).toBe(SHUT);
  });

  it.each(["left", "right", "front", "rear"] as const)("says \"Get out\" with room on the %s alone, and the key gets her out", (open) => {
    const s = hemmed(open);
    expect(s.sim.session.focusPrompt).toBe(EXIT);
    expect(pressed(s)).toBe(true);
  });

  it("changes as another car stands in her last way out and drives off, telling the HUD once each time", () => {
    const s = hemmed("right");
    const told: (string | null)[] = [];
    s.sim.bus.on("InteractionFocusChanged", (e) => told.push(e.prompt));
    // Three cars side by side there: no place within 4 m off its side.
    const cars = [0.35, 0.35 + 2 * s.half.x + 0.1, 0.35 + 4 * s.half.x + 0.2].map((gap) => s.add(2 * s.half.x + gap, 0));
    for (let i = 0; i < 3; i++) s.sim.step();
    expect(s.sim.session.focusPrompt).toBe(SHUT);
    for (const c of cars) s.sim.world.remove(c);
    for (let i = 0; i < 3; i++) s.sim.step();
    expect(told).toEqual([SHUT, EXIT]);
  });

  it("says nothing of the room at a speed she cannot get out at, backwards too", () => {
    for (const [v, prompt] of [[2.8, SHUT], [3.4, null], [-2.8, SHUT], [-3.4, null]] as const) {
      const s = besideCar();
      const { x } = s.half;
      s.wall([-x - 0.5, -x - 0.3], [-30, 30]);
      s.wall([x + 0.3, x + 0.5], [-30, 30]);
      for (const k of [-1, 1]) s.wall([-3, 3], k > 0 ? [s.half.z + 0.5, s.half.z + 0.7] : [-s.half.z - 0.7, -s.half.z - 0.5]);
      s.sim.session.driving = s.car.id;
      s.car.car.asleep = false;
      const yaw = s.car.yaw;
      s.car.car.vel = { x: Math.sin(yaw) * v, y: 0, z: Math.cos(yaw) * v };
      s.sim.step();
      expect(s.sim.session.focusPrompt, `${v} m/s`).toBe(prompt);
    }
  });
});

describe("a way through a footprint", () => {
  /** The distance from a box about `at`, and how often it was asked for. */
  const box = (at: { x: number; z: number }, hx: number, hz: number) => {
    const asked = { n: 0 };
    const g = (p: { x: number; z: number }) => {
      asked.n++;
      return Math.hypot(Math.max(0, Math.abs(p.x - at.x) - hx), Math.max(0, Math.abs(p.z - at.z) - hz));
    };
    return { g, asked };
  };
  it("is told as the full search tells it, thin walls and near misses too, in a few looks", () => {
    let [through, by, asked] = [0, 0, 0];
    const a = { x: 0.1, z: -0.05 };
    for (let i = 0; i < 2000; i++) {
      const turn = i * 2.399963;
      const b = { x: a.x + Math.cos(turn) * 3, z: a.z + Math.sin(turn) * 3 };
      const { g, asked: looks } = box({ x: 1.7, z: 0.6 }, i % 2 ? 0.02 : 0.4, i % 3 ? 1.1 : 0.03);
      const full = leastAlong(g, a, b) === 0;
      looks.n = 0;
      expect(goesThrough(g, a, b), `way ${i}`).toBe(full);
      asked += looks.n;
      if (full) through++;
      else by++;
    }
    expect(through).toBeGreaterThan(200);
    expect(by).toBeGreaterThan(200);
    // The full search looks 83 times each.
    expect(asked / 2000).toBeLessThan(7);
  });
  it("is told nearer than a body as the full search tells it, in a few looks (G-2344)", () => {
    let [within, clear, asked] = [0, 0, 0];
    for (let i = 0; i < 2000; i++) {
      const turn = i * 2.399963;
      const [a, b] = [{ x: Math.cos(i) * 2.5, z: Math.sin(i) * 2.5 }, { x: Math.cos(turn) * 4, z: Math.sin(turn) * 4 }];
      const { g, asked: looks } = box({ x: 0.2, z: 0.1 }, 0.9, i % 2 ? 1.6 : 0.05);
      const full = leastAlong(g, a, b) < 0.38;
      looks.n = 0;
      expect(comesWithin(g, a, b, 0.38), `way ${i}`).toBe(full);
      asked += looks.n;
      if (full) within++;
      else clear++;
    }
    expect(within).toBeGreaterThan(200);
    expect(clear).toBeGreaterThan(200);
    expect(asked / 2000).toBeLessThan(10);
  });
  it("passes by a box round what stands there only where it comes no nearer than that, and then tells most of them (G-2344)", () => {
    const [min, max] = [{ x: -0.9, y: 0, z: -1.6 }, { x: 0.9, y: 2, z: 1.6 }];
    const { g } = box({ x: 0, z: 0 }, 0.9, 1.6);
    let [by, clear] = [0, 0];
    for (let i = 0; i < 2000; i++) {
      const turn = i * 2.399963;
      const [a, b] = [{ x: Math.cos(i) * 3, z: Math.sin(i) * 3 }, { x: Math.cos(turn) * 5, z: Math.sin(turn) * 5 }];
      const off = leastAlong(g, a, b) >= 0.38;
      if (passesBy({ min, max }, a, b, 0.38)) {
        expect(off, `way ${i}`).toBe(true);
        by++;
      }
      if (off) clear++;
    }
    expect(by).toBeGreaterThan(0.9 * clear);
    // Along an axis too, just off the side and just by it, and short of it.
    const along = (x: number, to = 4) => [passesBy({ min, max }, { x, z: -4 }, { x, z: to }, 0.38), passesBy({ min: { x: -1.6, y: 0, z: -0.9 }, max: { x: 1.6, y: 2, z: 0.9 } }, { x: -4, z: x }, { x: to, z: x }, 0.38)];
    expect([along(1.29), along(1.27), along(-1.29), along(-1.27)]).toEqual([[true, true], [false, false], [true, true], [false, false]]);
    expect([along(0, -1.99), along(0, -1.97)]).toEqual([[true, true], [false, false]]);
  });
  it("is nearer than a body at either end alone, and no nearer where it only comes up to one (G-2344)", () => {
    const { g } = box({ x: 0, z: 0 }, 0.5, 1);
    const [by, off] = [{ x: 0.8, z: 0 }, { x: 3.5, z: 0.9 }];
    expect([comesWithin(g, by, off, 0.3 + 1e-6), comesWithin(g, off, by, 0.3 + 1e-6)]).toEqual([true, true]);
    expect([comesWithin(g, by, off, 0.3 - 1e-6), comesWithin(g, off, by, 0.3 - 1e-6)]).toEqual([false, false]);
  });
  it("touches it with either end alone: slantwise off a side, or up to it", () => {
    const { g } = box({ x: 0, z: 0 }, 0.5, 1);
    const [side, off] = [{ x: 0.5, z: 0 }, { x: 3.5, z: 0.9 }];
    expect([leastAlong(g, side, off), leastAlong(g, off, side)]).toEqual([0, 0]);
    expect([goesThrough(g, side, off), goesThrough(g, off, side)]).toEqual([true, true]);
    expect(goesThrough(g, { x: 0.51, z: 0 }, off)).toBe(false);
  });
});
