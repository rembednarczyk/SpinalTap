import { type StrikeHit, type StrikeKind, type StrikeTrackPoint, vehicleSpec } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { PLAZA_TOP } from "../src/content/alchemia/front-plaza";
import { P1_PIECES, P1_RAMP } from "../src/content/alchemia/parking";
import { deriveRandom } from "../src/rng/derive-random";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import { sinkHeightAt } from "../src/world/drive-surface";
import { solidIndexOf } from "../src/world/solid-index";
import { type Collider, colliderTop, overCollider } from "../src/world/solids";
import { strikeWorld } from "../src/world/vehicle/strike";
import { PEDESTRIAN, frontOf } from "../src/world/vehicle/strike-front";
import { FLOOR_FROM, LYING, type StrikePlan, planStrike } from "../src/world/vehicle/strike-track";
import { teleportPlayer } from "./helpers";

/*
 * A body thrown by the ramp down to Alchemia's P-1 (G-1205): the ramp's floor is sloped wedges, each box as high as its
 * upper end, behind its west parapet (x 409.7..410, the trench dug under it to -5.1) lies the square's podium, a deck
 * 0.4 m over the ground. From the ramp's top towards the parapet the body lands and lies on the ramp; from the square
 * it lands on the podium. Never pushed through the parapet, into a solid, nor up from the trench onto the square.
 */

const SEEDS = [7, 8, 9];
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

/** How far the centre rises after the flight's top over half a metre a metre of its way (a metre at least): a jump. */
const jump = (plan: StrikePlan): number => {
  const after = plan.track.filter((p) => p.t >= plan.launchT);
  let top = 0;
  for (let i = 0; i < after.length && after[i]!.t <= plan.landT; i++) if (after[i]!.at.y > after[top]!.at.y) top = i;
  const down: readonly StrikeTrackPoint[] = after.slice(top);
  let worst = 0;
  for (let i = 0; i < down.length; i++) {
    let way = 0;
    for (let j = i + 1; j < down.length; j++) {
      way += Math.hypot(down[j]!.at.x - down[j - 1]!.at.x, down[j]!.at.z - down[j - 1]!.at.z);
      worst = Math.max(worst, down[j]!.at.y - down[i]!.at.y - 0.5 * Math.max(1, way));
    }
  }
  return worst;
};

describe("a body thrown by the ramp down to Alchemia's P-1 (G-1205)", () => {
  const sim = Simulation.create({ seed: 1, crowd: "off", traffic: "off" });
  teleportPlayer(sim, ground(414, 10));
  sim.step();
  const world = strikeWorld({ streamer: sim.streamer, world: sim.world } as unknown as SimContext);
  const index = solidIndexOf(sim.world);
  /** The solids the lying body's centre is in: over their footprint, their top over its back. */
  const inside = (p: { x: number; y: number; z: number }): number =>
    index.collidersNear(p.x, p.z, p.x, p.z).filter((c) => overCollider(c, p.x, p.z, -0.05) && c.box.min.y < p.y + 0.3 && colliderTop(c, p.x, p.z) > p.y - LYING + 0.1).length;
  const throwFrom = (x: number, z: number, dx: number, dz: number, kind: StrikeKind, kmh: number, seed: number): StrikePlan => {
    const speed = kmh / 3.6;
    const rng = deriveRandom(seed, "g1197s");
    const at = { x, y: sinkHeightAt(sim.streamer.ground, x, z, Infinity), z };
    return planStrike({ kind, speed, at, push: { x: dx, z: dz }, carVel: { x: dx * speed, z: dz * speed }, out: { x: dz, z: -dx }, front: frontOf("sedan"), carMass: vehicleSpec("sedan").mass, draw: () => rng.next() }, world);
  };

  it("lands on the ramp from its top and on the podium from the square, without a jump, never in a solid (median of seeds 7..9)", () => {
    const cases = [
      ["ramp", 414, -10, -Math.SQRT1_2, Math.SQRT1_2, "wrap", 40],
      ["ramp", 414, -10, -Math.SQRT1_2, Math.SQRT1_2, "forward", 50],
      ["podium", 404, -10, Math.SQRT1_2, Math.SQRT1_2, "somersault", 40],
    ] as const;
    for (const [onto, x, z, dx, dz, kind, kmh] of cases) {
      const plans = SEEDS.map((seed) => throwFrom(x, z, dx, dz, kind, kmh, seed));
      const rests = plans.map((p) => p.rest.at);
      const say = `${onto} ${kind} ${kmh} km/h: ${rests.map((r) => `${r.x.toFixed(2)},${r.y.toFixed(2)},${r.z.toFixed(2)}`).join(" ")}`;
      const jumps = plans.map(jump);
      expect(median(jumps), `${say}; jumps ${jumps.map((j) => j.toFixed(2)).join(" ")}`).toBeLessThanOrEqual(1e-6);
      expect(median(rests.map(inside)), say).toBe(0);
      // On the ramp: east of its parapet, on its floor; on the podium: on its deck.
      const lies = rests.map((r) => (onto === "ramp" ? r.x > 410 && Math.abs(r.y - LYING - sinkHeightAt(sim.streamer.ground, r.x, r.z, r.y)) < 0.01 : Math.abs(r.y - LYING - PLAZA_TOP) < 0.01));
      expect(lies.filter(Boolean).length, say).toBeGreaterThanOrEqual(2);
    }
  });

  it("flown up under a slab stops at its underside and lies under it, not a storey higher (median of seeds 113..115)", () => {
    // Under Alchemia's first floor westwards, and in the car park P-1 under the square northwards, at 100 km/h.
    const cases = [
      ["ground floor", 429, 25, -1, 0, "somersault"],
      ["P-1", 429, 40, 0, -1, "roof"],
    ] as const;
    for (const [under, x, z, dx, dz, kind] of cases) {
      const y0 = sinkHeightAt(sim.streamer.ground, x, z, Infinity);
      const slab = Math.min(...index.collidersNear(x, z, x, z).filter((c) => overCollider(c, x, z) && c.box.min.y >= y0 + 1.8).map((c) => c.box.min.y));
      const rests = [113, 114, 115].map((seed) => throwFrom(x, z, dx, dz, kind, 100, seed).rest.at);
      const say = `${under} ${kind}, slab's underside ${slab.toFixed(2)}: ${rests.map((r) => `${r.x.toFixed(2)},${r.y.toFixed(2)},${r.z.toFixed(2)}`).join(" ")}`;
      expect(median(rests.map((r) => r.y - LYING)), say).toBeLessThan(slab);
      expect(median(rests.map(inside)), say).toBe(0);
    }
  });

  it("thrown onto a café chair's seat by the tables slides off it onto the square, not lying on the seat (G-1215)", () => {
    /** The narrowest way across a solid's footprint (m). */
    const across = (c: Collider): number =>
      c.prism ? Math.min(...c.prism.normals.map((n) => Math.max(...c.prism!.points.map((p) => n.x * p.x + n.z * p.z)) - Math.min(...c.prism!.points.map((p) => n.x * p.x + n.z * p.z)))) : Math.min(c.box.max.x - c.box.min.x, c.box.max.z - c.box.min.z);
    /** The tops narrower than the lying body (0.5 m) its back lies on at `p`. */
    const perched = (p: { x: number; y: number; z: number }): number =>
      index.collidersNear(p.x, p.z, p.x, p.z).filter((c) => overCollider(c, p.x, p.z) && Math.abs(colliderTop(c, p.x, p.z) - (p.y - LYING)) < 0.01 && across(c) < 0.5).length;
    // From the square's steps north and from the square south, by the roof, onto a chair 0.42 m square, 0.45 m over the square.
    const cases = [
      [404, -10, 0, 1, 20, 5],
      [404, 0, 0, -1, 30, 6],
    ] as const;
    for (const [x, z, dx, dz, kmh, seed] of cases) {
      const r = throwFrom(x, z, dx, dz, "roof", kmh, seed).rest.at;
      const say = `${x},${z} roof ${kmh} km/h s${seed}: rest ${r.x.toFixed(2)},${r.y.toFixed(2)},${r.z.toFixed(2)}`;
      expect(perched(r), say).toBe(0);
      expect(inside(r), say).toBe(0);
      expect(r.y - LYING, say).toBeCloseTo(PLAZA_TOP, 2);
    }
  });

  it("flown under the first floor at the P-1 stair house's roof, 0.39 m under the slab, glances off it: never pushed out of the slab metres aside (G-1216)", () => {
    // The register's throws at 100 km/h south-east under L2's slab over L1's east wing (underside 1.95) at the stair house's roof (top 1.56).
    const cases = [
      [419, 30, "somersault", 116],
      [419, 20, "roof", 114],
    ] as const;
    for (const [x, z, kind, seed] of cases) {
      let push = 0;
      const speed = 100 / 3.6;
      const [dx, dz] = [Math.SQRT1_2, -Math.SQRT1_2];
      const rng = deriveRandom(seed, "g1197s");
      const at = { x, y: sinkHeightAt(sim.streamer.ground, x, z, Infinity), z };
      // The pushes out of a slab: a solid the body's circle touches whose underside is over its back.
      const measured = {
        ...world,
        wall: (px: number, pz: number, r: number, low: number, high: number) => {
          const out = world.wall(px, pz, r, low, high);
          const slab = index.collidersNear(px - r, pz - r, px + r, pz + r).some((c) => c.box.min.y > low && c.box.min.y < high && overCollider(c, px, pz, r));
          if (out && slab) push = Math.max(push, Math.hypot(out.x, out.z));
          return out;
        },
      };
      const plan = planStrike({ kind, speed, at, push: { x: dx, z: dz }, carVel: { x: dx * speed, z: dz * speed }, out: { x: dz, z: -dx }, front: frontOf("sedan"), carMass: vehicleSpec("sedan").mass, draw: () => rng.next() }, measured);
      const r = plan.rest.at;
      const say = `${x},${z} ${kind} s${seed}: rest ${r.x.toFixed(2)},${r.y.toFixed(2)},${r.z.toFixed(2)}`;
      expect(push, `${say}; pushed out of a slab by ${push.toFixed(2)} m`).toBeLessThanOrEqual(0.5);
      const into = plan.track.filter((p) => inside(p.at) > 0).map((p) => p.t.toFixed(3));
      expect(into, `${say}; in a solid at t ${into.join(" ")}`).toEqual([]);
      expect(inside(r), say).toBe(0);
    }
  });

  it("thrown at 90 km/h down the ramp under its cover glances off the cover, no blow into a step's face over 5 m/s (G-1221)", () => {
    // The cover's roof pieces from wall to wall over the ramp's covered part, and a blow in plan (a wall's) into the face of one in the body's span.
    const cover = P1_PIECES.filter((p) => p.kind === "roof" && p.box.x0 === P1_RAMP.minX && p.box.x1 === P1_RAMP.maxX).map((p) => p.box);
    const face = (h: StrikeHit): boolean =>
      h.part === "wall" &&
      h.dir.y === 0 &&
      cover.some((b) => b.y0 > h.at.y - LYING && b.y0 < h.at.y + 0.3 && Math.hypot(Math.max(b.x0 - h.at.x, 0, h.at.x - b.x1), Math.max(b.z0 - h.at.z, 0, h.at.z - b.z1)) <= 0.3);
    // Down the ramp (north) from the trench's foot, the cover's portal ahead: carried over the bonnet and flown on along the cover.
    const cases = [
      [414, 8, "wrap"],
      [417, 10, "somersault"],
      [415.5, 8, "fender"],
    ] as const;
    for (const [x, z, kind] of cases) {
      const plans = SEEDS.map((seed) => throwFrom(x, z, 0, 1, kind, 90, seed));
      const blows = plans.map((p) => Math.max(0, ...p.hits.filter(face).map((h) => h.speed)));
      const say = `${x},${z} ${kind}: blows into a step's face ${blows.map((b) => b.toFixed(1)).join(" ")} m/s, rests ${plans.map((p) => `${p.rest.at.x.toFixed(2)},${p.rest.at.y.toFixed(2)},${p.rest.at.z.toFixed(2)}`).join(" ")}`;
      expect(median(blows), say).toBeLessThanOrEqual(5);
      expect(median(plans.map((p) => inside(p.rest.at))), say).toBe(0);
    }
  });

  it("carried into a building's wall by the roof, never inside a solid on its way nor at rest (G-1214)", () => {
    // The register's throws of the G-1205 sweep: carried on through the wall, the body was launched inside the building and pushed into the low prism beside it.
    const cases = [
      [354, -20, -1, 0, 50, 8],
      [354, 40, Math.SQRT1_2, Math.SQRT1_2, 30, 6],
    ] as const;
    for (const [x, z, dx, dz, kmh, seed] of cases) {
      const plan = throwFrom(x, z, dx, dz, "roof", kmh, seed);
      const r = plan.rest.at;
      const say = `${x},${z} s${seed}: rest ${r.x.toFixed(2)},${r.y.toFixed(2)},${r.z.toFixed(2)}`;
      const into = plan.track.filter((p) => inside(p.at) > 0).map((p) => p.t.toFixed(3));
      expect(into, `${say}; in a solid at t ${into.join(" ")}`).toEqual([]);
      expect(inside(r), say).toBe(0);
    }
  });
});

/*
 * A doorway's sill 0.25 m wide between two podiums 0.6 m over the earth, off any vault (G-1222): the walker's foothold of the
 * throw's floor saw only the solids over the point, the sill's own, and the earth beside it more than a step down, so the body
 * sliding over it fell into it, onto the earth, inside the podiums' edges, with a wall's blow out of them.
 */
describe("a body thrown over a narrow sill between two podiums off any vault (G-1222)", () => {
  /** Off the map: no paving, no set piece's floor; the earth flat at 0. */
  const X = 100_000;
  const H = 0.6;
  const SILL = 0.25;
  const still = { position: { x: 0, y: 0, z: 0 }, prevPosition: { x: 0, y: 0, z: 0 }, yaw: 0, prevYaw: 0, pitch: 0 };
  const worldOf = (boxes: readonly (readonly [number, number, number])[]) => {
    const solids = new World<Entity>();
    boxes.forEach(([x0, x1, top], i) => solids.add({ ...still, id: i + 1, solid: { min: { x: X + x0, y: 0, z: -10 }, max: { x: X + x1, y: top, z: 10 } } }));
    return strikeWorld({ world: solids, streamer: { ground: { gridAt: () => null, heightAt: () => 0 } } } as unknown as SimContext);
  };
  /** The floor under the lying body's centre over the sill, its back at `back`. */
  const sillFloor = (world: ReturnType<typeof worldOf>, back: number): number => world.floor(X + SILL / 2, 0, back + LYING + FLOOR_FROM);

  it("rests on the sill or a podium, never on the earth under them nor with a blow out of them (median of seeds 1..3)", () => {
    const world = worldOf([
      [-20, 0, H],
      [0, SILL, H],
      [SILL, 20, H],
    ]);
    expect(sillFloor(world, H)).toBeCloseTo(H, 6);
    // From podium A eastwards over the sill; on main each fell into it (back on the earth at 0, blows 1.4..8 m/s).
    const cases = [
      [-2.5, 20, "forward"],
      [-6, 30, "wrap"],
      [-5, 40, "forward"],
    ] as const;
    for (const [x0, kmh, kind] of cases) {
      const plans = SEEDS.map((seed) => {
        const rng = deriveRandom(seed - 6, "g1222");
        const speed = kmh / 3.6;
        return planStrike({ kind, speed, at: { x: X + x0, y: H, z: 0 }, push: { x: 1, z: 0 }, carVel: { x: speed, z: 0 }, out: { x: 0, z: -1 }, front: frontOf("sedan"), carMass: vehicleSpec("sedan").mass, draw: () => rng.next() }, world);
      });
      const say = `${x0} ${kind} ${kmh} km/h: ${plans.map((p) => `rest ${(p.rest.at.x - X).toFixed(2)},${p.rest.at.y.toFixed(2)} wall ${p.wall.toFixed(2)}`).join("; ")}`;
      // The lowest the back gets once landed: on the podiums' and the sill's top all along.
      expect(median(plans.map((p) => Math.min(...p.track.filter((q) => q.t >= p.landT).map((q) => q.at.y - LYING)))), say).toBeCloseTo(H, 2);
      expect(median(plans.map((p) => p.wall)), say).toBe(0);
    }
  });

  it("a sill with no floor at its level beside it holds no body: a podium 0.3 m off, or one lower than the body is thick", () => {
    // Its floor is the earth under it, out of which the sill pushes the body as a wall.
    // A parapet 0.3 m off a podium of its height: the body over it (0.25 m round its centre) reaches no podium over the gap.
    expect(sillFloor(worldOf([[0, SILL, H], [SILL + 0.3, 20, H]]), H)).toBe(0);
    // A podium 0.35 m under the sill: a walker's step down, more than the lying body's thickness.
    expect(sillFloor(worldOf([[0, SILL, H], [SILL, 20, H - 0.35]]), H)).toBe(0);
  });
});

describe("a slab's face in the flying body's span stays a wall but for a ceiling's step under DUCK (G-1221)", () => {
  /** Off the map, on a level floor at 0: no paving, no set piece's floor. */
  const X = 100_000;
  const still = { position: { x: 0, y: 0, z: 0 }, prevPosition: { x: 0, y: 0, z: 0 }, yaw: 0, prevYaw: 0, pitch: 0 };
  const crown = PEDESTRIAN.com + 0.3;
  /** The face's slab from x X + 0.6 on, its underside `under`, and a ceiling over the body before it at `over` (none: the open sky). */
  const throwAt = (under: number, over: number | null, seed: number): StrikePlan => {
    const world = new World<Entity>();
    world.add({ ...still, id: 1, solid: { min: { x: X + 0.6, y: under, z: -3 }, max: { x: X + 10, y: under + 0.3, z: 3 } } });
    if (over !== null) world.add({ ...still, id: 2, solid: { min: { x: X - 10, y: over, z: -3 }, max: { x: X + 0.6, y: over + 0.3, z: 3 } } });
    const sw = strikeWorld({ world, streamer: { ground: { gridAt: () => null, heightAt: () => 0 } } } as unknown as SimContext);
    const rng = deriveRandom(seed, "g1221");
    const speed = 50 / 3.6;
    return planStrike({ kind: "forward", speed, at: { x: X, y: 0, z: 0 }, push: { x: 1, z: 0 }, carVel: { x: speed, z: 0 }, out: { x: 0, z: -1 }, front: frontOf("van"), carMass: vehicleSpec("van").mass, draw: () => rng.next() }, sw);
  };

  it("from under the open sky, or under a ceiling 0.2 m over its underside, the body takes the face as a wall and rests before it (median of seeds 7..9)", () => {
    const cases = [
      ["the open sky, the face 0.05 m under the crown", crown - 0.05, null],
      ["a ceiling stepping 0.2 m down", crown - 0.18, crown + 0.02],
    ] as const;
    for (const [what, under, over] of cases) {
      const plans = SEEDS.map((seed) => throwAt(under, over, seed));
      const blows = plans.map((p) => Math.max(0, ...p.hits.filter((h) => h.part === "wall" && h.dir.y === 0).map((h) => h.speed)));
      const say = `${what}: blows ${blows.map((b) => b.toFixed(1)).join(" ")} m/s, rests x ${plans.map((p) => (p.rest.at.x - X).toFixed(2)).join(" ")}`;
      expect(median(blows), say).toBeGreaterThan(5);
      expect(median(plans.map((p) => p.rest.at.x - X)), say).toBeLessThan(0.6);
    }
  });
});
