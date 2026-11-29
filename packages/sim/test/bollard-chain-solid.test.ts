import { describe, expect, it } from "vitest";
import { Simulation, WORLD_SCENERY, ground } from "../src";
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
