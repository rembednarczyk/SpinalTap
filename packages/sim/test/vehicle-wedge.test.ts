import { VEHICLE_SIZE } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation } from "../src";
import { PARKED_CARS } from "../src/content/parked-cars";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { projectOn } from "../src/content/traffic-lane";
import { pushPlayerOut } from "../src/systems/traffic-push";
import { makePrism } from "../src/world/prism";
import { lanePose } from "../src/world/traffic";
import { wedged } from "../src/world/vehicle/beside-car";
import { partPlayer } from "../src/world/vehicle/push-player";
import { teleportPlayer } from "./helpers";
import { ctxOf } from "./police-crew-scene";
import { type CarScene, R, besideCar } from "./push-player-scene";
import { press } from "./strike-helpers";

/*
 * Her in a gap narrower than her body, between a car and a wall or another car (G-1088, ADR-0136 stage 1):
 * the car came up to her there, or a load put her in. She walks out along it, never into the wall nor
 * through the car.
 */

type Kind = "a street vehicle" | "a car with physics";
/** The first car stands in as a street vehicle, its lane's drive aside: the push alone, each step after hers. */
const asStreet = (s: CarScene): (() => void) => {
  s.sim.world.remove(s.car);
  const v = { id: 4_990_900, position: s.at(0, 0), yaw: s.car.yaw, vehicle: { half: { w: s.half.x, l: s.half.z } } };
  return () => pushPlayerOut(ctxOf(s.sim), s.sim.player()!, v as never);
};
const parkedCar = (s: CarScene) => ({ parkedCar: { place: "test", model: "sedan", tint: 0, yaw: s.car.yaw } as unknown as NonNullable<Entity["parkedCar"]> });

/** She `deep` m in the car's left side, a wall right behind her; walks `turn` off its heading for 4 s, or till she is past an end of it. */
const walkOut = (kind: Kind, deep: number, turn: number, parked: boolean): { fwd: number; deepest: number; wall: number } => {
  const s = besideCar();
  const push = kind === "a street vehicle" ? asStreet(s) : () => undefined;
  const lat = -(s.half.x + R - deep);
  s.wall([lat - R - 0.3, lat - R], [-4, 4], parked ? parkedCar(s) : {});
  s.stand(lat, 0, turn);
  const out = { fwd: 0, deepest: -1, wall: 1 };
  for (let i = 0; i < 240 && Math.abs(out.fwd) < s.half.z + R; i++) {
    s.sim.step(press({ moveZ: 1 }));
    push();
    const p = s.local(s.sim.player()!.position);
    out.fwd = p.fwd;
    if (Math.abs(p.fwd) < s.half.z) out.deepest = Math.max(out.deepest, s.half.x + R - Math.abs(p.lat));
    out.wall = Math.min(out.wall, p.lat - lat);
  }
  return { ...out, fwd: out.fwd / (s.half.z + R) };
};

describe.each(["a street vehicle", "a car with physics"] as const)("wedged between %s and a wall (G-1088)", (kind) => {
  it.each([
    ["ahead", 0, 1],
    ["back", Math.PI, -1],
    ["ahead, leaning on the car", 0.5, 1],
    ["ahead, leaning on the wall", -0.5, 1],
  ])("she walks out along it, %s, neither into the wall nor deeper into the car", (_, turn, way) => {
    for (const [deep, parked] of [[0.02, false], [0.1, true], [0.3, false]] as const) {
      const w = walkOut(kind, deep, turn, parked);
      expect(w.fwd * way, `${deep} m deep`).toBeGreaterThanOrEqual(1);
      expect(w.deepest, `${deep} m deep`).toBeLessThan(deep + 1e-3);
      expect(w.wall, `${deep} m deep`).toBeGreaterThan(-1e-3);
    }
  });

  it("where the gap narrows she walks on till her middle would be in the car, and back out of it", () => {
    // A wall by the car's front half alone, she beside it 0.1 m in the car, then its face nearer by a step.
    for (const [nearer, through] of [[0.25, true], [0.31, false]] as const) {
      const s = besideCar();
      const push = kind === "a street vehicle" ? asStreet(s) : () => undefined;
      const lat = -(s.half.x + R - 0.1);
      s.wall([lat - R - 0.3, lat - R], [-4, 4]);
      // Askew: `nearer` m nearer to the car 1.5 m on, by a corner turned to her.
      const [a, b] = [s.at(lat - R, 0.4), s.at(lat - R + nearer, 1.9)];
      const [c, d] = [s.at(lat - R + nearer, 2.2), s.at(lat - R, 2.2)];
      const prism = makePrism([a, b, c, d].map((p) => ({ x: p.x, z: p.z })), a.y - 0.5, a.y + 3);
      s.sim.world.add({ id: 4_990_700, position: b, prevPosition: { ...b }, yaw: 0, prevYaw: 0, pitch: 0, view: { kind: "block", size: { x: 1, y: 3, z: 1 }, material: "metal" }, solid: prism.box, prisms: [prism] });
      const walk = (turn: number): { fwd: number; deepest: number } => {
        s.sim.player()!.yaw = s.car.yaw + turn;
        let deepest = 0;
        for (let i = 0; i < 300; i++) {
          s.sim.step(press({ moveZ: 1 }));
          push();
          const p = s.local(s.sim.player()!.position);
          if (Math.abs(p.fwd) < s.half.z) deepest = Math.max(deepest, s.half.x + R - Math.abs(p.lat));
        }
        return { fwd: s.local(s.sim.player()!.position).fwd, deepest };
      };
      s.stand(lat, -0.5);
      const on = walk(0);
      expect(on.fwd > s.half.z, `${nearer} m nearer`).toBe(through);
      expect(on.deepest, `${nearer} m nearer`).toBeLessThan(R + 1e-3);
      if (!through) expect(walk(Math.PI).fwd).toBeLessThan(-s.half.z);
    }
  });

  it("stands still there with no key pressed", () => {
    const s = besideCar();
    const push = kind === "a street vehicle" ? asStreet(s) : () => undefined;
    const lat = -(s.half.x + R - 0.1);
    s.wall([lat - R - 0.3, lat - R], [-4, 4]);
    s.stand(lat, 0.5);
    for (let i = 0; i < 60; i++) {
      s.sim.step();
      push();
    }
    const p = s.local(s.sim.player()!.position);
    expect(p.lat).toBeCloseTo(lat, 3);
    expect(p.fwd).toBeCloseTo(0.5, 3);
  });

  it("does not walk into a gap 4 cm too narrow for her from its open end, and does into one 4 cm wider", () => {
    for (const [spare, through] of [[-0.04, false], [0.04, true]] as const) {
      const s = besideCar();
      const push = kind === "a street vehicle" ? asStreet(s) : () => undefined;
      const face = -(s.half.x + 2 * R + spare);
      s.wall([face - 0.3, face], [-7, 7]);
      s.stand(face + R, -s.half.z - R - 0.5);
      for (let i = 0; i < 240; i++) {
        s.sim.step(press({ moveZ: 1 }));
        push();
      }
      expect(s.local(s.sim.player()!.position).fwd > 0, `${spare} m`).toBe(through);
    }
  });
});

describe("a street vehicle driving into her beside a wall askew of it (G-1088)", () => {
  /** It comes on at 6 m/s behind her, she with a wall `askew` rad off its way touching her left; how far she was pushed on and how deep she got in it. */
  const runInto = (askew: number, ahead = false): { on: number; deepest: number; wall: number } => {
    const s = besideCar();
    s.sim.world.remove(s.car);
    const lat = -(s.half.x + R - 0.34);
    const from = s.half.z + R + 0.05;
    const [sn, cs] = [Math.sin(askew), Math.cos(askew)];
    // The wall's face through the point at her left, its way ahead nearing the vehicle's.
    const on = (along: number, off: number) => s.at(lat - R * cs + along * sn - off * cs, from + R * sn + along * cs + off * sn);
    const box = ahead ? [s.at(-3, from + R), s.at(3, from + R), s.at(3, from + R + 0.3), s.at(-3, from + R + 0.3)] : [on(-3, 0), on(3, 0), on(3, 0.3), on(-3, 0.3)];
    const y = s.at(0, 0).y;
    const prism = makePrism(box.map((p) => ({ x: p.x, z: p.z })), y - 0.5, y + 3);
    s.sim.world.add({ id: 4_990_700, position: box[0]!, prevPosition: { ...box[0]! }, yaw: 0, prevYaw: 0, pitch: 0, view: { kind: "block", size: { x: 1, y: 3, z: 1 }, material: "metal" }, solid: prism.box, prisms: [prism] });
    s.stand(lat, from);
    const out = { on: 0, deepest: -1, wall: 1 };
    for (let i = 1; i <= 15; i++) {
      s.sim.step();
      const v = { id: 4_990_900, position: s.at(0, i * 0.1), yaw: s.car.yaw, vehicle: { half: { w: s.half.x, l: s.half.z } } };
      pushPlayerOut(ctxOf(s.sim), s.sim.player()!, v as never);
      const p = s.local(s.sim.player()!.position);
      out.deepest = Math.max(out.deepest, Math.min(s.half.x + R - Math.abs(p.lat), s.half.z + R - Math.abs(p.fwd - i * 0.1)));
      const [dl, df] = [p.lat - lat, p.fwd - from];
      out.wall = Math.min(out.wall, dl * cs - df * sn);
      out.on = p.fwd - from;
    }
    return out;
  };
  it("pushes her on ahead along the wall, not over her", () => {
    for (const askew of [0, 0.03, 0.1]) {
      const r = runInto(askew);
      expect(r.on, `${askew} rad`).toBeGreaterThan(1.4);
      expect(r.deepest, `${askew} rad`).toBeLessThan(0.02);
      expect(r.wall, `${askew} rad`).toBeGreaterThan(-1e-3);
    }
  });
  it("not off that wall into another on her other side", () => {
    // Pushed 0.1 m on along z, a wall 0.1 rad askew touching her left; another on her right, touching her or 2 cm off.
    const askew = (p: { x: number; z: number }) => R + p.x * Math.cos(0.1) - p.z * Math.sin(0.1);
    for (const [off, on] of [[0, 0], [0.02, 0.099]] as const) {
      const right = (p: { x: number; z: number }) => R + off - p.x;
      const from = { x: 0, z: 0 };
      const p = wedged([askew, right], from, from, { out: { x: 0, z: 1 }, depth: 0.1, slides: true }, (q) => 0.1 - q.z);
      expect(p.z, `${off} m off`).toBeCloseTo(on, 3);
      expect(Math.min(askew(p), right(p)), `${off} m off`).toBeGreaterThan(R - 1e-5);
    }
  });
  it("not into a wall across its way: she stays before it", () => {
    expect(Math.abs(runInto(0, true).on)).toBeLessThan(1e-3);
  });
});

describe("wedged between two cars with physics (G-1088)", () => {
  it("she walks out between them either way, straight or leaning on one", () => {
    for (const turn of [0, Math.PI, 0.4, -0.4]) {
      const s = besideCar();
      const other = s.add(-(2 * s.half.x + 2 * R - 0.1), 0);
      s.stand(-(s.half.x + R - 0.05), 0, turn);
      for (let i = 0; i < 240 && Math.abs(s.local(s.sim.player()!.position).fwd) < s.half.z + R; i++) {
        s.sim.step(press({ moveZ: 1 }));
        const p = s.sim.player()!.position;
        if (Math.abs(s.local(p).fwd) > s.half.z) continue;
        expect(-s.local(p).lat, `${turn}, step ${i}`).toBeGreaterThan(s.half.x + R - 0.1 - 1e-3);
        expect(s.local(p, other).lat, `${turn}, step ${i}`).toBeGreaterThan(s.half.x + R - 0.1 - 1e-3);
      }
      expect(Math.abs(s.local(s.sim.player()!.position).fwd), `${turn}`).toBeGreaterThanOrEqual(s.half.z + R);
    }
  });
});

describe("the cars she is parted from (G-1088)", () => {
  it("walking off one that slides after her into another, she is in neither at the end of any step", () => {
    // Either of the two the one that slides, as they are gone over in the order of their ids.
    for (const first of [true, false]) {
      const s = besideCar();
      const other = s.add(-(2 * s.half.x + 2 * R + 0.2), 0);
      const [slider, k] = first ? [s.car, -1] : [other, 1];
      const lat = first ? -(s.half.x + R + 0.02) : -(s.half.x + R + 0.18);
      s.stand(lat, 0, (k * Math.PI) / 2);
      const [rx, rz] = [Math.cos(s.car.yaw), -Math.sin(s.car.yaw)];
      for (let i = 0; i < 40; i++) {
        slider.car.asleep = false;
        slider.car.vel = { x: rx * k * 2, y: slider.car.vel.y, z: rz * k * 2 };
        s.sim.step(press({ moveZ: 1 }));
        for (const of of [s.car, other]) expect(Math.abs(s.local(s.sim.player()!.position, of).lat), `${first}, step ${i}`).toBeGreaterThan(s.half.x + R - 2e-3);
      }
    }
  });

  it("not on a ladder or pulling up onto a ledge: their systems place her", () => {
    for (const [on, moved] of [[{}, true], [{ climb: {} }, false], [{ mantle: {} }, false]] as const) {
      const s = besideCar();
      s.stand(-0.3, 0.2);
      const p = s.sim.player()!;
      Object.assign(p, on);
      const from = p.position;
      partPlayer(ctxOf(s.sim), p, [s.car], new Map([[s.car.id, { pos: s.car.car.pos, q: s.car.car.q }]]));
      expect(p.position !== from, Object.keys(on)[0] ?? "on foot").toBe(moved);
    }
  });
});

describe("a parked car by a lane of the city (G-1088)", () => {
  it("in ul. Kapucyńska, a street vehicle stopped beside her in the 0.72 m gap, she walks out of it", () => {
    const c = PARKED_CARS.reduce((a, b) => (Math.hypot(b.x - 140, b.z + 115) < Math.hypot(a.x - 140, a.z + 115) ? b : a));
    expect(Math.hypot(c.x - 140, c.z + 115)).toBeLessThan(1);
    const lanes = TRAFFIC_ROUTES.map((lane) => ({ lane, ...projectOn(lane.points as never, c.x, c.z) }));
    const { lane, s, d } = lanes.filter((l) => l.s > 40 && l.s < l.lane.length - 30).sort((a, b) => a.d - b.d)[0]!;
    const q = lanePose(lane, s);
    const turn = c.yaw - q.yaw;
    const half = { x: VEHICLE_SIZE[c.model].width / 2, z: VEHICLE_SIZE[c.model].length / 2 };
    const gap = d - Math.abs(Math.cos(turn)) * half.x - Math.abs(Math.sin(turn)) * half.z;
    const side = Math.sign((c.x - q.x) * Math.cos(q.yaw) - (c.z - q.z) * Math.sin(q.yaw));
    const w = 0.93;
    expect(gap - w).toBeGreaterThan(0.6);
    expect(gap - w).toBeLessThan(2 * R);
    for (const back of [0, Math.PI]) {
      const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
      const her = lanePose(lane, s, side * (gap - R - 0.01));
      teleportPlayer(sim, { x: her.x, y: c.y + 0.05, z: her.z }, her.yaw + back);
      for (let i = 0; i < 30; i++) sim.step();
      const p = sim.player()!;
      const v = { id: 4_990_900, position: { x: q.x, y: p.position.y, z: q.z }, yaw: q.yaw, vehicle: { half: { w, l: 2.3 } } };
      const from = { ...p.position };
      for (let i = 0; i < 240; i++) {
        sim.step(press({ moveZ: 1 }));
        pushPlayerOut(ctxOf(sim), p, v as never);
      }
      expect(Math.hypot(p.position.x - from.x, p.position.z - from.z), back ? "back" : "ahead").toBeGreaterThan(2);
    }
  });
});
