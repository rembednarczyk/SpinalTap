import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import { pushPlayerOut } from "../src/systems/traffic-push";
import { makePrism } from "../src/world/prism";
import { wedged } from "../src/world/vehicle/beside-car";
import { ctxOf } from "./police-crew-scene";
import { type CarScene, R, besideCar } from "./push-player-scene";

/*
 * Her pushed out of a street vehicle against a wall (ADR-0136 stage 1), the three rules `vehicle-wedge` and
 * `vehicle-push-player` let go (G-2050): which push slides, how far off a wall is looked for, and where she
 * stands when her middle was in the car before the step.
 */

/** The first car stands in as a street vehicle; one push of it, and where that left her in its frame. */
const pushed = (s: CarScene): { lat: number; fwd: number } => {
  s.sim.world.remove(s.car);
  const v = { id: 4_990_900, position: s.at(0, 0), yaw: s.car.yaw, vehicle: { half: { w: s.half.x, l: s.half.z } } };
  pushPlayerOut(ctxOf(s.sim), s.sim.player()!, v as never);
  return s.local(s.sim.player()!.position);
};

/** A wall 0.3 m thick whose face goes through (`lat`, `fwd`), its way ahead turned by `askew` rad to the car's right. */
const wallThrough = (s: CarScene, lat: number, fwd: number, askew: number): Entity => {
  const [sn, cs] = [Math.sin(askew), Math.cos(askew)];
  const at = (along: number, off: number) => s.at(lat + along * sn - off * cs, fwd + along * cs + off * sn);
  const y = s.at(0, 0).y;
  const box = [at(-3, 0), at(3, 0), at(3, 0.3), at(-3, 0.3)];
  const prism = makePrism(box.map((p) => ({ x: p.x, z: p.z })), y - 0.5, y + 3);
  return s.sim.world.add({ id: 4_990_700, position: box[0]!, prevPosition: { ...box[0]! }, yaw: 0, prevYaw: 0, pitch: 0, view: { kind: "block", size: { x: 1, y: 3, z: 1 }, material: "metal" }, solid: prism.box, prisms: [prism] });
};

describe("a push off a vehicle's side against a wall askew of it (G-2050)", () => {
  it("takes her straight up to the wall and not along it, whichever way it leans", () => {
    for (const askew of [0.2, -0.2]) {
      const s = besideCar();
      const [lat, fwd] = [-(s.half.x + R - 0.2), 0.3];
      // Its face 0.1 m behind her body, square to it: half the push is free.
      const off = R + 0.1;
      wallThrough(s, lat - off * Math.cos(askew), fwd + off * Math.sin(askew), askew);
      s.stand(lat, fwd);
      const from = s.local(s.sim.player()!.position);
      const p = pushed(s);
      expect(p.fwd - from.fwd, `${askew} rad`).toBeCloseTo(0, 6);
      expect(p.lat - from.lat, `${askew} rad`).toBeCloseTo(-0.1 / Math.cos(askew), 3);
    }
  });
});

describe("a deep push with a post and a wall behind her (G-2050)", () => {
  it("stops at the post, though it is farther than her body from where the push would end", () => {
    const s = besideCar();
    const deep = 1.1;
    const lat = -(s.half.x + R - deep);
    // A post 0.05 m thick 0.02 m behind her (a long wall's box would reach the push's end), and a wall by the push's end that cuts it short.
    const face = lat - R - 0.02;
    const end = lat - deep;
    s.wall([face - 0.05, face], [-0.05, 0.05]);
    s.wall([end - R - 0.2, end - R + 0.1], [-3, 3]);
    s.stand(lat, 0);
    expect(face - 0.05 - end).toBeGreaterThan(R + 0.2);
    expect(pushed(s).lat).toBeCloseTo(lat - 0.02, 3);
  });
});

describe("where a push cut short leaves her (G-2050)", () => {
  /** A wall right behind her to the left, the car on her right: how deep her middle is in it by `x`. */
  const step = (was: number, is: number) => {
    const wall = (p: { x: number; z: number }) => R + p.x;
    const [start, from] = [{ x: 0, z: 0 }, { x: 0, z: 1 }];
    const p = wedged([wall], from, start, { out: { x: -1, z: 0 }, depth: 0.2 }, (q) => (q.z < 0.5 ? was : is));
    return p === start ? "start" : p.z === 1 ? "on" : "elsewhere";
  };
  it("is where she walked to when her middle was in the car as the step began: she gets out of it", () => {
    expect(step(R + 0.01, R + 0.02)).toBe("on");
    expect(step(R + 0.01, R - 0.01)).toBe("on");
  });
  it("is where the step found her when her middle would only now get in, and where she walked to short of that", () => {
    expect(step(R - 0.01, R + 0.01)).toBe("start");
    expect(step(R - 0.02, R - 0.01)).toBe("on");
  });
});
