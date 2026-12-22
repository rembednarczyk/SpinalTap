import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import type { GroundField } from "../src/world/ground";
import { makePrism } from "../src/world/prism";
import { solidIndexOf } from "../src/world/solid-index";
import { overCollider } from "../src/world/solids";
import { DRIVE_OVER, restHeight, staticSag } from "../src/world/vehicle/body";
import { bodyUnder } from "../src/world/vehicle/body-ground";
import { UP, add, fromYaw, qmul, toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import { collideSolids, worldGround } from "../src/world/vehicle/world-car";

/*
 * A car turned upright where a solid stands (G-1202): high-centred on a 0.3 m ridge under its floor
 * (G-1198, G-1201), it is turned onto its wheels on the nearest spot whose ground fits it. A murek, a
 * planter or a building's wall stood on that spot: the car was set down half in it, and the solids
 * pushed it out of its wall in the steps after (`collideSolids`), or left a corner of its box in a
 * planter the body's circles do not reach. The steps here are the vehicle system's: the car driven,
 * then the solids' push.
 */

const DT = 1 / 60;
const HELD: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
const MODELS: VehicleModel[] = ["sedan", "hatchback", "van"];
/** Off every map's area, set piece and water: the ground here is the test's alone. */
const AT = { x: 20000, z: 20000 } as const;
const still = { position: { x: 0, y: 0, z: 0 }, prevPosition: { x: 0, y: 0, z: 0 }, yaw: 0, prevYaw: 0, pitch: 0 };

type Solid = { box?: [number, number, number, number, number]; prism?: { x: number; z: number }[]; top?: number };

/** A ground's height at (x, z) relative to `AT`, and with `highest` its highest in a box relative to `AT` (never low, as `GroundBound`'s). */
type Height = ((x: number, z: number) => number) & { highest?: (x0: number, z0: number, x1: number, z1: number) => number };

/** A world of `solids` (relative to `AT`) over the ground `heightAt` (relative to `AT`), and its context. */
const worldOf = (heightAt: Height, solids: Solid[]): SimContext => {
  const world = new World<Entity>();
  let id = 1;
  for (const s of solids) {
    if (s.box) {
      const [x0, z0, x1, z1, top] = s.box;
      world.add({ ...still, id: id++, solid: { min: { x: AT.x + x0, y: 0, z: AT.z + z0 }, max: { x: AT.x + x1, y: top, z: AT.z + z1 } } } as Entity);
    } else if (s.prism) {
      const p = makePrism(s.prism.map((q) => ({ x: AT.x + q.x, z: AT.z + q.z })), 0, s.top ?? 12);
      world.add({ ...still, id: id++, solid: p.box, prisms: [p] } as Entity);
    }
  }
  // Its highest in a box (ADR-0120 D1) where the ground gives it, as the map's: the body reads only the points of its
  // levels that may meet the ground, the same contacts (G-1486: every point every substep cost the high-centred cars a
  // third of their test's time). With none, every point, as on a test floor.
  const { highest } = heightAt;
  const highestIn = highest ? (x0: number, z0: number, x1: number, z1: number) => highest(x0 - AT.x, z0 - AT.z, x1 - AT.x, z1 - AT.z) : () => Infinity;
  const ground = { heightAt: (x: number, z: number) => heightAt(x - AT.x, z - AT.z), bound: { highestIn }, gridAt: () => null } as unknown as GroundField;
  return { world, streamer: { ground } } as unknown as SimContext;
};

/** How many corners of its box's outline lie in a solid that stands over its floor by more than the step it drives over. */
const cornersIn = (ctx: SimContext, car: CarState): number => {
  const spec = vehicleSpec(car.model);
  const floor = car.pos.y - restHeight(spec);
  let n = 0;
  for (const x of [-spec.half.x, spec.half.x]) {
    for (const z of [-spec.half.z, spec.half.z]) {
      const p = add(car.pos, toWorld(car.q, v3(x, 0, z)));
      const cols = solidIndexOf(ctx.world).collidersNear(p.x, p.z, p.x, p.z);
      if (cols.some((c) => c.box.max.y > floor + DRIVE_OVER && overCollider(c, p.x, p.z, -0.01))) n++;
    }
  }
  return n;
};

/**
 * `model` on `ctx`'s ground (or dropped onto it on its roof at heading `roofAt`), its driver at rest for
 * `seconds`, stepped as the vehicle system steps it: its turns upright, how far the solids pushed it in
 * all from its first turn on (m) and from its first turn's end on (`after`), the corners of its box in a
 * solid when its last turn ended, whether it stands upright at the end, and the farthest any turn set out
 * for along z (m, from where it lay).
 */
const lieThere = (ctx: SimContext, model: VehicleModel, seconds = 12, roofAt?: number) => {
  const g = worldGround(ctx);
  const car = newCar(model, AT.x, g.heightAt(AT.x, AT.z) + (roofAt === undefined ? 0 : 1.5), AT.z, roofAt ?? 0);
  if (roofAt !== undefined) car.q = qmul(fromYaw(roofAt), { w: 0, x: 0, y: 0, z: 1 });
  for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
  let turns = 0;
  let pushed = 0;
  let after = 0;
  let corners = 0;
  let farthest = 0;
  for (let i = 0; i < 60 * seconds; i++) {
    const turning = car.righting !== undefined;
    driveCar(car, HELD, g, DT);
    if (!turning && car.righting) {
      turns++;
      farthest = Math.max(farthest, car.pos.z + car.righting.shift.z - AT.z);
    }
    const before = { ...car.pos };
    collideSolids(ctx, car);
    const push = Math.hypot(car.pos.x - before.x, car.pos.z - before.z);
    if (turns > 0) pushed += push;
    if (turns > 1 || (turns === 1 && !car.righting && !turning)) after += push;
    if (turning && !car.righting) corners = cornersIn(ctx, car);
  }
  return { turns, pushed, after, corners, upright: toWorld(car.q, UP).y > 0.95 && !car.righting, farthest };
};

/** The middle of three (a seed's median, CLAUDE.md: a threshold of a simulation over three seeds). */
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[1]!;

/** A 0.3 m ridge across its way between its axles (`across`), or along it between its wheels; its highest in a box, 0.3 m where the box meets it. */
const ridge = (across: boolean): Height =>
  Object.assign((x: number, z: number) => (Math.abs(across ? z : x) < 0.25 ? 0.3 : 0), {
    highest: (x0: number, z0: number, x1: number, z1: number) => ((across ? z0 < 0.25 && z1 > -0.25 : x0 < 0.25 && x1 > -0.25) ? 0.3 : 0),
  });

/** The places, each with its three seeds (how far the solid stands off its box, m). */
const PLACES: { name: string; across: boolean; solids: (m: VehicleModel, gap: number) => Solid[] }[] = [
  {
    // A murek 0.6 m high behind its rear bumper, across its way.
    name: "a murek behind it",
    across: true,
    solids: (m, gap) => {
      const z = -vehicleSpec(m).half.z - gap;
      return [{ box: [-4, z - 0.25, 4, z, 0.6] }];
    },
  },
  {
    // A planter 0.6 m square and high by each corner of its rear, where its body's circles do not reach.
    name: "planters by its rear corners",
    across: true,
    solids: (m, gap) => {
      const { x, z } = vehicleSpec(m).half;
      return [-1, 1].map((s): Solid => ({ box: [s > 0 ? x - 0.3 : -x - 0.3, -z - gap - 0.6, s > 0 ? x + 0.3 : -x + 0.3, -z - gap, 0.6] }));
    },
  },
  {
    // A building's wall along its right side, a little askew (a prism, as the map's buildings are).
    name: "a building's wall by its side",
    across: false,
    solids: (m, gap) => {
      const x = vehicleSpec(m).half.x + gap;
      return [{ prism: [{ x, z: -8 }, { x: x + 6, z: -8 }, { x: x + 6.5, z: 8 }, { x: x + 0.5, z: 8 }] }];
    },
  },
];

describe("a car turned upright by a solid (G-1202)", () => {
  // The three seeds: the solid 0.1, 0.2 and 0.3 m off its box as it lay.
  const SEEDS = [0.1, 0.2, 0.3];

  it.each(PLACES)("high-centred on a 0.3 m ridge, with $name: no corner in the solid, the solids push it at most 0.1 m", ({ across, solids }) => {
    for (const model of MODELS) {
      const runs = SEEDS.map((gap) => lieThere(worldOf(ridge(across), solids(model, gap)), model));
      const at = `${model}: ${runs.map((r) => `${r.turns} turns, pushed ${r.pushed.toFixed(2)} m, ${r.corners} corners in`).join("; ")}`;
      expect(median(runs.map((r) => r.turns)), at).toBeGreaterThan(0);
      expect(median(runs.map((r) => r.corners)), at).toBe(0);
      expect(median(runs.map((r) => r.pushed)), at).toBeLessThanOrEqual(0.1);
      expect(runs.every((r) => r.upright && r.turns <= 3), at).toBe(true);
    }
  });

  it("is not turned through a fence onto the clear spot past it: hemmed in, it is pushed off a wall as before", () => {
    for (const model of MODELS) {
      const { z } = vehicleSpec(model).half;
      const fences = SEEDS.map((gap) => z + gap);
      const targets = fences.map((fence) => {
        // A murek behind it, a fence 0.1 m thick before it, and past the fence clear ground.
        const ctx = worldOf(ridge(true), [{ box: [-10, -fence - 0.25, 10, -fence, 0.6] }, { box: [-10, fence, 10, fence + 0.1, 1.5] }]);
        return lieThere(ctx, model).farthest;
      });
      const at = `${model}: turned towards z ${targets.map((e) => e.toFixed(2)).join(", ")}, fences at ${fences.map((f) => f.toFixed(2)).join(", ")}`;
      expect(median(targets.map((t, k) => (t > fences[k]! ? 1 : 0))), at).toBe(0);
    }
  });

  // G-1263: no spot clear of the solids where its whole floor stands, it was turned where it stood, onto
  // the ridge between its rows again, twice before it gave up.
  it("hemmed in on the ridge on its wheels, is not turned where it stands", () => {
    for (const model of MODELS) {
      const { z } = vehicleSpec(model).half;
      const turns = SEEDS.map((gap) => {
        const fence = z + gap;
        return lieThere(worldOf(ridge(true), [{ box: [-10, -fence - 0.25, 10, -fence, 0.6] }, { box: [-10, fence, 10, fence + 0.1, 1.5] }]), model).turns;
      });
      expect(median(turns), `${model}: ${turns.join(", ")} turns`).toBe(0);
    }
  });
});

/*
 * A car turned off a 0.3 m ridge along under its floor (G-1203 round 2): the spot it was set down on
 * fitted by the ground round its outline (`fitsAt`), the ridge under its floor between those reads. Its
 * wheels of one side on the ridge and its floor 0.05 m in it, it slid back onto its floor and was
 * turned again and again (2-4 turns in 16 s); a car thrown off the ridge by its springs past their stop
 * (G-1203) hid it.
 */
describe("a car turned off a 0.3 m ridge along under its floor (G-1203 round 2)", () => {
  // The three seeds: how far the ridge lies off its middle (m).
  const OFFSETS = [0, 0.1, -0.1];

  it.each(MODELS)("a %s is set down with its floor clear of the ridge and stands: one turn", (model) => {
    const spec = vehicleSpec(model);
    const runs = OFFSETS.map((o) => {
      const g = worldGround(worldOf((x) => (Math.abs(x - o) < 0.25 ? 0.3 : 0), []));
      const car = newCar(model, AT.x, g.heightAt(AT.x, AT.z), AT.z, 0);
      for (const w of car.wheels) w.compression = staticSag(spec);
      let turns = 0;
      let floor = Number.NaN;
      for (let i = 0; i < 60 * 12; i++) {
        const turning = car.righting !== undefined;
        driveCar(car, HELD, g, DT);
        if (!turning && car.righting) turns++;
        if (turning && !car.righting && turns === 1) floor = bodyUnder(model, spec, car, g, false);
      }
      return { turns, floor };
    });
    const at = `${model}: ${runs.map((r) => `${r.turns} turns, its floor ${r.floor.toFixed(3)} m in the ground after the first`).join("; ")}`;
    expect(median(runs.map((r) => r.turns)), at).toBe(1);
    expect(median(runs.map((r) => r.floor)), at).toBeLessThanOrEqual(0);
  });
});

/*
 * A car held still half in a wall (G-1210): set down by its turn and held there till its driver's pedal
 * (`setDown`), its parking anchor (`holdStill`) stayed where it stood in the wall. Pushed out after each
 * step (`collideSolids`), it was drawn back in by the anchor at the next: set down through a murek, 0.9 m
 * in and out every step for good.
 */
describe("a car set down by its turn half in a wall (G-1210)", () => {
  // The three seeds: how far the wall reaches into its side (m).
  const DEPTHS = [0.1, 0.2, 0.3];

  it("with its driver at no pedal, it is pushed out once and stays out", () => {
    const spec = vehicleSpec("sedan");
    const pushes = DEPTHS.map((depth) => {
      const ctx = worldOf(() => 0, [{ box: [spec.half.x - depth, -10, 5, 10, 10] }]);
      const g = worldGround(ctx);
      const car = newCar("sedan", AT.x, 0, AT.z, 0);
      for (const w of car.wheels) w.compression = staticSag(spec);
      car.rightings = { n: 1, stood: 0 };
      let late = 0;
      for (let i = 0; i < 60; i++) {
        driveCar(car, HELD, g, DT);
        const before = { ...car.pos };
        collideSolids(ctx, car);
        if (i >= 30) late += Math.hypot(car.pos.x - before.x, car.pos.z - before.z);
      }
      return late;
    });
    expect(median(pushes), pushes.map((p) => p.toFixed(3)).join(", ")).toBeLessThan(0.01);
  });
});

/*
 * A car on its roof askew in an alley (G-1212): the search for its spot tried its own heading alone. In
 * an alley 0.1 m wider than it on each side, 0.1 rad askew, its box fitted nowhere within 5 m; turned
 * where it lay, two corners of its box stood in the walls, and the solids pushed it to and fro for good
 * (`collideSolids` moves it, never turns it), 6-23 m in 20 s.
 */
describe("a car on its roof askew in an alley (G-1212)", () => {
  // The three seeds: its heading off the alley's (rad).
  const HEADINGS = [0.1, -0.1, 0.15];

  it.each(MODELS)("a %s is turned along the alley: no corner in a wall, the solids push it at most 0.1 m after its turn", (model) => {
    const { x } = vehicleSpec(model).half;
    const alley: Solid[] = [{ box: [x + 0.1, -10, x + 4.1, 10, 10] }, { box: [-x - 4.1, -10, -x - 0.1, 10, 10] }];
    const runs = HEADINGS.map((yaw) => lieThere(worldOf(() => 0, alley), model, 8, yaw));
    const at = `${model}: ${runs.map((r) => `${r.turns} turns, ${r.corners} corners in, pushed ${r.after.toFixed(2)} m after`).join("; ")}`;
    expect(median(runs.map((r) => r.turns)), at).toBe(1);
    expect(median(runs.map((r) => r.corners)), at).toBe(0);
    expect(median(runs.map((r) => r.after)), at).toBeLessThanOrEqual(0.1);
    expect(runs.every((r) => r.upright), at).toBe(true);
  });
});
