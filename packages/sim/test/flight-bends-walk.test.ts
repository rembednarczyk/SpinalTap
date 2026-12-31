import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { input, teleportPlayer } from "./helpers";

/**
 * Walking a steps way round its bends, as the player does, on lines side by side across it (G-2278). Each flight's
 * ground is level across it: where two met at an angle their landings left a ledge of half a metre, and half of the
 * way's width stopped whoever walked it.
 */
type P = readonly [number, number];

/** The way `p` moved `v` m to its left, square across its bends, from `ext` m before it to as far past it. */
const line = (p: readonly P[], v: number, ext = 1.3): P[] => {
  const dirs = p.slice(1).map(([x, z], i) => { const l = Math.hypot(x - p[i]![0], z - p[i]![1]); return [(x - p[i]![0]) / l, (z - p[i]![1]) / l] as const; });
  const out = p.map(([x, z], i): P => {
    const [m, n] = [dirs[Math.max(0, i - 1)]!, dirs[Math.min(dirs.length - 1, i)]!];
    const [sx, sz] = [-(m[1] + n[1]), m[0] + n[0]];
    const l = Math.hypot(sx, sz);
    const wide = v / Math.max(0.5, (sz * n[0] - sx * n[1]) / l);
    return [x + (sx / l) * wide, z + (sz / l) * wide];
  });
  const [f, g, a, b] = [dirs[0]!, dirs.at(-1)!, out[0]!, out.at(-1)!];
  return [[a[0] - f[0] * ext, a[1] - f[1] * ext], ...out, [b[0] + g[0] * ext, b[1] + g[1] * ext]];
};

/** How many of the way's points the player gets to, walking from the first. */
const reached = (sim: Simulation, way: readonly P[], sprint = false): number => {
  const [x, z] = way[0]!;
  teleportPlayer(sim, { x, y: sim.streamer.ground.heightAt(x, z), z });
  sim.step();
  let [next, still] = [1, 0];
  while (next < way.length && still < 60) {
    const e = sim.player()!;
    const [tx, tz] = way[next]!;
    if (Math.hypot(tx - e.position.x, tz - e.position.z) < 0.35) { next++; continue; }
    e.yaw = Math.atan2(tx - e.position.x, tz - e.position.z);
    const [px, pz] = [e.position.x, e.position.z];
    sim.step(input({ moveZ: 1, ...(sprint ? { sprint } : {}) }));
    still = Math.hypot(sim.player()!.position.x - px, sim.player()!.position.z - pz) < 0.008 ? still + 1 : 0;
  }
  return next;
};

/** Lines across the way, off its middle (m): the ledge stopped those from 0.3 on. */
const LINES = [-1.3, -0.7, -0.1, 0.3, 0.7, 1.1, 1.3];

describe("walking a steps way round its bends (G-2278)", () => {
  const sim = Simulation.create({ seed: 3 });
  const bent: P[] = [[730.801, 155.009], [734.243, 148.456], [735.821, 143.238], [738.998, 141.736]];

  it.each([["down", false, LINES], ["up", false, LINES], ["up at a run", true, [-1.1, 0, 0.6, 1.1]]] as const)("gets %s w294098693 on every line across it", (dir, sprint, lines) => {
    const ways = lines.map((v) => [v, dir === "down" ? line(bent, v) : line(bent, v).reverse()] as const);
    expect(ways.flatMap(([v, l]) => (reached(sim, l, sprint) < l.length ? [v] : []))).toEqual([]);
  });

  it("gets up the zigzag on the Dominicans' scarp past its bends on its middle, no stop half way of a flight", () => {
    const way: P[] = [[753.675, -149.48], [754.289, -150.481], [762.598, -145.452], [763.31, -146.72], [768.931, -144.073]];
    for (const v of [-0.3, -0.1, 0.1, 0.3]) expect(reached(sim, line(way, v).reverse()), `${v}`).toBeGreaterThanOrEqual(5);
  });
});
