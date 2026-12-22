import { describe, expect, it } from "vitest";
import { SpatialHash, segmentDistance } from "@seki/core";
import { Simulation, WORLD_SCENERY, ground } from "../src";
import { CROWD_LANES } from "../src/content/crowd";
import { chainSegments, furnitureProps } from "../src/content/lublin/furniture";
import { input, run, teleportPlayer } from "./helpers";

/** Every chain between the posts of the map's bollard rows, as drawn (G-1034). */
const chains = WORLD_SCENERY.flatMap((s) => (s.view.kind === "street-props" ? s.view.items : [])).flatMap((i) => (i.prop === "bollard" ? chainSegments(i).map((c) => ({ ...c, item: i })) : []));

/** Is (x, z) inside the convex polygon `pts` (either winding)? */
const inside = (pts: readonly { x: number; z: number }[], x: number, z: number): boolean => {
  let sign = 0;
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k]!;
    const b = pts[(k + 1) % pts.length]!;
    const c = Math.sign((b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x));
    if (c === 0) continue;
    if (sign === 0) sign = c;
    else if (c !== sign) return false;
  }
  return true;
};

/** Did the player, walking across the chain at its middle from `side`, get more than 0.3 m past its line? */
const crosses = (sim: Simulation, a: { x: number; z: number }, b: { x: number; z: number }, side: 1 | -1): boolean => {
  const mx = (a.x + b.x) / 2;
  const mz = (a.z + b.z) / 2;
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const nx = -(b.z - a.z) / len;
  const nz = (b.x - a.x) / len;
  teleportPlayer(sim, ground(mx - nx * side * 2, mz - nz * side * 2), Math.atan2(nx * side, nz * side));
  run(sim, 3);
  for (let k = 0; k < 110; k++) {
    sim.step(input({ moveZ: 1 }));
    const p = sim.player()!.position;
    if (((p.x - mx) * nx + (p.z - mz) * nz) * side > 0.3) return true;
  }
  return false;
};

describe("a bollard row's chain is a solid (G-1034)", () => {
  it("gives every chain a thin solid along it, from the ground to over its sag", () => {
    expect(chains.length).toBeGreaterThan(1000);
    for (const { item, from, to } of chains.slice(0, 200)) {
      const solids = furnitureProps([item]).flatMap((p) => p.prisms ?? []);
      const mid = { x: (from.x + to.x) / 2 - item.x, z: (from.z + to.z) / 2 - item.z };
      const over = solids.filter((s) => s.top >= 0.8 && s.bottom <= 0 && inside(s.points, mid.x, mid.z));
      expect(over.length, `chain at ${(item.x + mid.x).toFixed(1)},${(item.z + mid.z).toFixed(1)}`).toBeGreaterThan(0);
    }
  });

  it("stops the player walking across a chain between two posts, from either side", () => {
    const sim = Simulation.create({ seed: 1 });
    // Long enough that the posts at its ends do not stop her: the middle is clear of both.
    const long = chains.filter((c) => Math.hypot(c.to.x - c.from.x, c.to.z - c.from.z) >= 2);
    const pick = long.filter((_, k) => k % Math.max(1, Math.floor(long.length / 8)) === 0).slice(0, 8);
    expect(pick.length).toBe(8);
    for (const { from, to } of pick) for (const side of [1, -1] as const) expect(crosses(sim, from, to, side), `chain ${from.x.toFixed(1)},${from.z.toFixed(1)} → ${to.x.toFixed(1)},${to.z.toFixed(1)}, side ${side}`).toBe(false);
  }, 60_000);
});

/**
 * The crowd's routes keep clear of the chains (G-1057): since #1230 a chain is a solid of the
 * simulation only, not of the crowd's furniture index (its circles round each post looped the
 * squares' routes), so nothing else keeps a route from running through a row. Each leg of a route
 * against every chain near it: no crossing, and the route's line stays a body's width off the chain.
 */
const CHAIN_CLEARANCE = 0.4;

const crossing = (a: { x: number; z: number }, b: { x: number; z: number }, c: { x: number; z: number }, d: { x: number; z: number }): boolean => {
  const side = (p: { x: number; z: number }, q: { x: number; z: number }, r: { x: number; z: number }) => Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
};

/** The legs of every crowd route that cross a chain or pass it closer than `CHAIN_CLEARANCE`. */
const routesOverChains = (lanes: readonly { id: string; points: readonly (readonly [number, number])[] }[]): string[] => {
  const grid = new SpatialHash<(typeof chains)[number]>(8);
  for (const c of chains) grid.insert(c, Math.min(c.from.x, c.to.x), Math.min(c.from.z, c.to.z), Math.max(c.from.x, c.to.x), Math.max(c.from.z, c.to.z));
  const out: string[] = [];
  for (const lane of lanes) {
    const pts = lane.points.map(([x, z]) => ({ x, z }));
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      const r = CHAIN_CLEARANCE;
      for (const c of grid.query(Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r)) {
        const apart = Math.min(
          segmentDistance(c.from.x, c.from.z, a.x, a.z, b.x, b.z),
          segmentDistance(c.to.x, c.to.z, a.x, a.z, b.x, b.z),
          segmentDistance(a.x, a.z, c.from.x, c.from.z, c.to.x, c.to.z),
          segmentDistance(b.x, b.z, c.from.x, c.from.z, c.to.x, c.to.z),
        );
        if (crossing(a, b, c.from, c.to) || apart < r) out.push(`${lane.id} leg ${i} at ${a.x.toFixed(1)},${a.z.toFixed(1)}`);
      }
    }
  }
  return out;
};

describe("the crowd's routes and the bollards' chains (G-1057)", () => {
  it("tells a route across a chain or along it too close", () => {
    const c = chains[0]!;
    const mid = { x: (c.from.x + c.to.x) / 2, z: (c.from.z + c.to.z) / 2 };
    const dx = c.to.x - c.from.x;
    const dz = c.to.z - c.from.z;
    const n = Math.hypot(dx, dz);
    const across = { id: "probe", points: [[mid.x - (dz / n) * 2, mid.z + (dx / n) * 2], [mid.x + (dz / n) * 2, mid.z - (dx / n) * 2]] as const };
    expect(routesOverChains([across])).not.toEqual([]);
  });

  it("runs no crowd route across a chain or within a body's width of one", () => {
    expect(chains.length).toBeGreaterThan(1000);
    expect(routesOverChains(CROWD_LANES)).toEqual([]);
  });
});
