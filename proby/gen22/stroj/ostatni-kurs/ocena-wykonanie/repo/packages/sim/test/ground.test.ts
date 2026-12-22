import { describe, expect, it } from "vitest";
import { World } from "miniplex";
import {
  type Entity,
  FLAT_GROUND,
  GroundField,
  MAX_WALK_SLOPE,
  bindGround,
  clearSpot,
  groundOf,
  heightApart,
  makePrism,
  terrainSeamGap,
} from "../src";
import { makeDeck } from "../src/world/deck";
import { propEntity } from "../src/world/factory";
import { NAV_CELL, followDetour, planDetour, straightWalk } from "../src/systems/ai/steering";
import { BOUNDS, gridOf, hill, testChunks } from "./terrain-world";

const field = new GroundField(testChunks());

describe("the ground of chunks (ADR-0043)", () => {
  it("is the flat street without terrain, everywhere and for every ray", () => {
    expect(FLAT_GROUND.hasTerrain).toBe(false);
    expect(FLAT_GROUND.heightAt(12, -40)).toBe(0);
    expect(FLAT_GROUND.steepAt(0, 0)).toBe(false);
    expect(FLAT_GROUND.rayHit({ x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 }, 10)).toBeNull();
    expect(groundOf(new World<Entity>())).toBe(FLAT_GROUND);
    const flat = new GroundField([{ bounds: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 } }]);
    expect(flat.heightAt(5, 5)).toBe(0);
    expect(flat.gridAt(5, 5)).toBeNull();
  });

  it("samples the chunk's terrain, and the nearest chunk's outside every chunk", () => {
    expect(field.heightAt(-60, 100)).toBeCloseTo(hill(-60, 100), 6);
    expect(field.heightAt(100, 150)).toBeCloseTo(hill(100, 150), 6);
    // Beyond the north edge: the grid's edge, clamped.
    expect(field.heightAt(-60, 400)).toBeCloseTo(hill(-60, 250), 6);
    expect(field.heightAt(-400, 100)).toBeCloseTo(hill(-150, 100), 6);
  });

  it("agrees with itself across the seam of two chunks", () => {
    const [west, east] = testChunks();
    if (!west || !east) throw new Error("no chunks");
    expect(terrainSeamGap(west, east)).toBeLessThan(1e-9);
    expect(terrainSeamGap(west, { ...east, terrain: gridOf(0, -50, 2, 76, 151, (x, z) => hill(x, z) + 0.5) })).toBeCloseTo(0.5);
    expect(terrainSeamGap(west, { bounds: east.bounds })).toBe(0);
    expect(terrainSeamGap(west, { ...east, bounds: { ...BOUNDS, minX: 10 } })).toBe(0);
    for (let z = -50; z <= 250; z += 3.7) expect(field.heightAt(-1e-9, z)).toBeCloseTo(field.heightAt(1e-9, z), 6);
  });

  it("finds a deck on the seam of two chunks, the one it belongs to second in the table (G-278)", () => {
    const flat = gridOf(-10, 0, 10, 3, 2, () => 0);
    // A deck at y 1 in the east chunk, from the seam x = 0 east; the west chunk comes first.
    const deck = makeDeck([0, 2, 10, 2, 10, 8, 0, 8], [0, 5, 10, 5], () => 1);
    const seam = new GroundField([
      { bounds: { minX: -10, maxX: 0, minZ: 0, maxZ: 10 }, terrain: flat },
      { bounds: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 }, terrain: flat, decks: [deck] },
    ]);
    expect([seam.heightAt(-1e-6, 5), seam.heightAt(0, 5), seam.heightAt(1e-6, 5)]).toEqual([0, 1, 1]);
    expect(seam.ceilingAt(0, 5, -1)).toBe(seam.ceilingAt(1e-6, 5, -1));
    expect(seam.ceilingAt(0, 5, -1)).toBeLessThan(1);
    expect(seam.onLowDeck(0, 5)).toBe(true);
  });

  it("measures the slope over half a metre: the hill is walkable, the bank and the ridge are not", () => {
    expect(field.slopeAt(-60, 100)).toBeCloseTo(0.1, 6);
    expect(field.steepAt(-60, 100)).toBe(false);
    expect(field.steepAt(82, 100)).toBe(true);
    expect(field.steepAt(-60, -21)).toBe(true);
    expect(MAX_WALK_SLOPE).toBeCloseTo(Math.tan((35 * Math.PI) / 180));
    // A bump of 5 cm on a 1 m lidar grid does not make the ground steep.
    const bumpy = new GroundField([{ bounds: { minX: 0, maxX: 20, minZ: 0, maxZ: 20 }, terrain: gridOf(0, 0, 1, 21, 21, (x, z) => ((x + z) % 2) * 0.05) }]);
    for (let x = 1; x < 19; x += 0.37) expect(bumpy.steepAt(x, 7.3)).toBe(false);
  });

  it("stops rays on the terrain, even on a ridge one grid point wide (DDA, no stepping over)", () => {
    // A spike 2 m high on one row of a 2 m grid: a level ray at 1.98 m crosses only 2 cm of it.
    const spike = new GroundField([{ bounds: { minX: 0, maxX: 40, minZ: 0, maxZ: 40 }, terrain: gridOf(0, 0, 2, 21, 21, (_x, z) => (z === 20 ? 2 : 0)) }]);
    for (const x0 of [3, 3.3, 7.77]) {
      const t = spike.rayHit({ x: x0, y: 1.98, z: 1 }, { x: 0.05, y: 0, z: Math.sqrt(1 - 0.0025) }, 100);
      expect(t).not.toBeNull();
      expect(t ?? 0).toBeGreaterThan(18.5);
      expect(t ?? 0).toBeLessThan(19.1);
    }
    expect(spike.rayHit({ x: 3, y: 2.01, z: 1 }, { x: 0, y: 0, z: 1 }, 100)).toBeNull();
    // Downwards onto the plain, straight down, and from below the ground.
    expect(spike.rayHit({ x: 5, y: 10, z: 5 }, { x: 0, y: -1, z: 0 }, 100)).toBeCloseTo(10, 6);
    const down = { x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0 };
    expect(spike.rayHit({ x: 1, y: 5, z: 5 }, down, 100)).toBeCloseTo(5 * Math.SQRT2, 6);
    expect(spike.rayHit({ x: 1, y: -1, z: 5 }, { x: 1, y: 0, z: 0 }, 10)).toBe(0);
    // Out of the chunk and back over the street: nothing to hit there.
    expect(spike.rayHit({ x: 39, y: 0.5, z: 5 }, { x: 1, y: 0, z: 0 }, 30)).toBeNull();
    expect(spike.rayHit({ x: 60, y: 0.5, z: 5 }, { x: 1, y: 0, z: 0 }, 30)).toBeNull();
    // Rays across the seam: the ridge of the west chunk, from the east one.
    expect(field.rayHit({ x: 10, y: 1.5, z: -20 }, { x: -1, y: 0, z: 0 }, 100)).toBeCloseTo(51, 4);
    expect(field.rayHit({ x: -60, y: 1.5, z: -40 }, { x: 0, y: 0, z: 1 }, 100)).toBeCloseTo(18, 4);
  });

  it("tells floors apart from the ground under them", () => {
    const world = new World<Entity>();
    expect(heightApart(world, { x: -60, y: 0, z: 0 }, { x: -60, y: 15, z: 150 })).toBe(15);
    bindGround(world, field);
    expect(heightApart(world, { x: -60, y: hill(-60, 0), z: 0 }, { x: -60, y: hill(-60, 150), z: 150 })).toBeCloseTo(0, 6);
  });

  it("puts a spawn out of a prism's walls and onto the terrain; leaves boxes and the flat street alone", () => {
    const world = new World<Entity>();
    const [, east] = testChunks();
    const building = east?.props[0];
    if (!building) throw new Error("no building");
    world.add(propEntity(9000, building, "test-east"));
    const at = { x: 30, y: 0, z: 60 };
    const placed = clearSpot(world, field, at, 0.38);
    const prism = world.with("prisms").first?.prisms[0];
    if (!prism) throw new Error("no prism");
    expect(placed.y).toBeCloseTo(field.heightAt(placed.x, placed.z), 6);
    expect(Math.hypot(placed.x - 30, placed.z - 60)).toBeGreaterThan(2.5);
    const clear = { x: -60, y: hill(-60, 10), z: 10 };
    expect(clearSpot(world, field, clear, 0.38)).toBe(clear);
    expect(clearSpot(world, FLAT_GROUND, { x: 0, y: -1, z: 0 }, 0.38).y).toBe(-1);
    expect(() => propEntity(9001, { center: { x: 0, y: 0, z: 0 }, view: { kind: "building", outline: [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }, { x: 2, z: 1 }, { x: 0, z: 4 }], height: 3, levels: 1, use: "other", look: 0 }, solid: true }, "c")).toThrow(/concave/);
    expect(makePrism(prism.points, 0, 1).points).toHaveLength(4);
  });
});

describe("the AI's raster on terrain and prisms (ADR-0043, ADR-0025)", () => {
  const world = (): World<Entity> => {
    const w = new World<Entity>();
    bindGround(w, field);
    let id = 9100;
    for (const c of testChunks()) for (const p of c.props) w.add(propEntity(id++, p, c.id));
    return w;
  };

  it("walks straight across the hill, but not up the bank or through the L", () => {
    const w = world();
    const on = (x: number, z: number) => ({ x, y: hill(x, z), z });
    expect(straightWalk(w, on(-60, 10), on(-60, 90))).toBe(true);
    expect(straightWalk(w, on(70, 40), on(95, 40))).toBe(false);
    expect(straightWalk(w, on(-20, 94), on(-20, 112))).toBe(false);
  });

  it("plans round the L-shaped building and keeps off its walls", () => {
    const w = world();
    const from = { x: -20, y: hill(-20, 112), z: 112 };
    const goal = { x: -20, y: hill(-20, 94), z: 94 };
    const plan = planDetour(w, from, goal);
    expect(plan).not.toBeNull();
    if (!plan) return;
    // Follow the field: every waypoint is open ground, and the walk gets there.
    let at = from;
    const parts = w.with("prisms").entities.flatMap((e) => e.prisms);
    for (let i = 0; i < 200 && Math.hypot(at.x - goal.x, at.z - goal.z) > 1; i++) {
      const next = followDetour(plan, at);
      expect(next).not.toBeNull();
      if (!next) break;
      const d = Math.hypot(next.x - at.x, next.z - at.z);
      const step = Math.min(1, d);
      at = { x: at.x + ((next.x - at.x) / d) * step, y: at.y, z: at.z + ((next.z - at.z) / d) * step };
      for (const p of parts) expect(p.box.min.x - 0.3 > at.x || p.box.max.x + 0.3 < at.x || p.box.min.z - 0.3 > at.z || p.box.max.z + 0.3 < at.z).toBe(true);
    }
    expect(Math.hypot(at.x - goal.x, at.z - goal.z)).toBeLessThanOrEqual(1);
  });

  it("closes the cells of the bank: the way to the plateau stays off it", () => {
    const w = world();
    const from = { x: 70, y: hill(70, 40), z: 40 };
    const goal = { x: 95, y: hill(95, 40), z: 40 };
    // The plateau is 8 m up: another floor by height, but on the same ground.
    expect(heightApart(w, from, goal)).toBeCloseTo(0, 6);
    const plan = planDetour(w, from, goal);
    // No way up the bank inside the window: the field does not reach the walker.
    expect(plan).not.toBeNull();
    expect(plan ? followDetour(plan, from) : 'no plan').toBeNull();
    // Along the foot of the bank the field does lead.
    const along = planDetour(w, from, { x: 70, y: hill(70, 70), z: 70 });
    expect(along ? followDetour(along, from) : null).not.toBeNull();
    expect(NAV_CELL).toBe(0.5);
  });
});

describe("a shaft cut into the ground (ADR-0071 stage 2)", () => {
  const slope = (x: number, z: number) => 0.05 * x + 0.02 * z;
  const chunk = { bounds: { minX: 0, maxX: 40, minZ: 0, maxZ: 40 }, terrain: gridOf(0, 0, 5, 9, 9, slope) };
  const cut = { bounds: { minX: 10, maxX: 17, minZ: 20, maxZ: 22.4 }, floor: -5 };
  const dug = new GroundField([chunk], [cut]);
  const whole = new GroundField([chunk]);

  it("lies at its floor inside its bounds and leaves the terrain as it was outside", () => {
    expect(dug.heightAt(13, 21)).toBeCloseTo(-5, 9);
    for (const [x, z] of [[9.9, 21], [17.1, 21], [13, 19.9], [13, 22.5], [30, 5]] as const) expect(dug.heightAt(x, z)).toBeCloseTo(whole.heightAt(x, z), 9);
  });

  it("is no bank to feet beside it, and only the street's own slope counts there", () => {
    for (const [x, z] of [[9.9, 21], [17.1, 21], [13, 19.9], [13, 22.5]] as const) {
      expect(dug.steepAt(x, z)).toBe(false);
      expect(dug.slopeAt(x, z)).toBeCloseTo(whole.slopeAt(x, z), 6);
    }
    expect(dug.slopeAt(13, 21)).toBe(0);
  });

  // G-1831: the shafts are skipped by their box before the distance's root; up to the slope's half span (0.25 m) off
  // an edge, a sample of the slope still falls in the shaft, so the point is still beside it.
  it("is no bank up to the slope's half span off each side, the span's very end too", () => {
    for (const [x, z] of [[9.8, 21], [9.75, 21], [17.2, 21], [17.25, 21], [13, 19.8], [13, 19.75], [13, 22.6]] as const) {
      expect(dug.steepAt(x, z), `${x}, ${z}`).toBe(false);
      expect(dug.slopeAt(x, z)).toBeCloseTo(whole.slopeAt(x, z), 6);
    }
  });

  it("lets a ray through its hole and stops one going into the terrain round it", () => {
    expect(dug.rayHit({ x: 11, y: -3, z: 21 }, { x: 1, y: 0, z: 0 }, 5)).toBeNull();
    expect(whole.rayHit({ x: 11, y: -3, z: 21 }, { x: 1, y: 0, z: 0 }, 5)).toBe(0);
    const t = dug.rayHit({ x: 11, y: -3, z: 21 }, { x: 1, y: 0, z: 0 }, 10);
    expect(t).toBeCloseTo(6, 4);
  });

  it("never stands in for a chunk far off", () => {
    expect(dug.heightAt(60, 21)).toBeCloseTo(whole.heightAt(60, 21), 9);
  });

  // G-377: off a grid line the ray went on through the street's terrain into the shaft, up to the
  // cell's next line, and hit the street's surface where the shaft wins.
  it("lets a ray from the street down into its hole and back up out of it, between the street's grid lines", () => {
    const shaft = new GroundField([chunk], [{ bounds: { minX: 11, maxX: 17, minZ: 20, maxZ: 22.4 }, floor: -5 }]);
    const street = { x: 10.5, y: slope(10.5, 21) + 1, z: 21 };
    const hall = { x: 14, y: -4, z: 21.5 };
    const len = Math.hypot(hall.x - street.x, hall.y - street.y, hall.z - street.z);
    const down = { x: (hall.x - street.x) / len, y: (hall.y - street.y) / len, z: (hall.z - street.z) / len };
    expect(whole.rayHit(street, down, len)).not.toBeNull();
    expect(shaft.rayHit(street, down, len)).toBeNull();
    expect(shaft.rayHit(hall, { x: -down.x, y: -down.y, z: -down.z }, len)).toBeNull();
    // Past the hole the street's terrain stops it again, and the shaft's floor does.
    expect(shaft.rayHit(street, down, 20)).toBeGreaterThan(len);
    expect(shaft.rayHit({ x: 10, y: slope(10, 21) - 0.5, z: 21 }, { x: 1, y: 0, z: 0 }, 5)).toBe(0);
  });
});

describe("a vault under the ground (ADR-0071 stage 4)", () => {
  const slope = (x: number, z: number) => 0.05 * x + 0.02 * z;
  const chunk = { bounds: { minX: 0, maxX: 40, minZ: 0, maxZ: 40 }, terrain: gridOf(0, 0, 5, 9, 9, slope) };
  const vault = { bounds: { minX: 10, maxX: 30, minZ: 10, maxZ: 20 }, floor: -9 };
  const under = new GroundField([chunk], [], [vault]);
  const whole = new GroundField([chunk]);

  it("is the street for feet on it and for every query without feet, and its floor for feet deep under it", () => {
    for (const reach of [Infinity, slope(20, 15) + 0.45, slope(20, 15) - 0.9]) expect(under.heightAt(20, 15, reach)).toBeCloseTo(whole.heightAt(20, 15), 9);
    expect(under.heightAt(20, 15, -7.5)).toBe(-9);
    // Outside it the earth is the terrain's, however deep the feet.
    expect(under.heightAt(31, 15, -7.5)).toBeCloseTo(whole.heightAt(31, 15), 9);
    expect(under.steepAt(20, 15, -7.5)).toBe(false);
  });

  it("lets a ray on under the street through it, and stops one at its edge in the earth or coming down from the street", () => {
    expect(whole.rayHit({ x: 15, y: -7, z: 15 }, { x: 1, y: 0, z: 0 }, 10)).toBe(0);
    expect(under.rayHit({ x: 15, y: -7, z: 15 }, { x: 1, y: 0, z: 0 }, 10)).toBeNull();
    const out = under.rayHit({ x: 15, y: -7, z: 15 }, { x: 1, y: 0, z: 0 }, 30);
    expect(out).toBeGreaterThan(14.9);
    expect(out).toBeLessThan(16.5);
    const down = under.rayHit({ x: 20, y: 10, z: 15 }, { x: 0, y: -1, z: 0 }, 30);
    expect(down).toBeCloseTo(10 - slope(20, 15), 3);
  });
});
