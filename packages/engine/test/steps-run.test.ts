import { describe, expect, it } from "vitest";
import { MeshSink } from "../src/renderer/mesh-sink";
import type { P2 } from "../src/renderer/mapcity/polygon";
import { planSteps } from "../src/renderer/mapcity/steps-plan";

/** A wide flight's strips along one run (G-2277), up x on ground climbing 0.35 a metre. */
const run = { a: { x: 0, z: 0 }, b: { x: 6, z: 0 } };
const ground = (x: number) => 0.35 * x;
const never = () => false;
/** The steps of a band as drawn: where each tread's front edge starts along the run (its middle), and its height. */
const treads = (ring: readonly P2[], along?: typeof run, on: (x: number, z: number) => number = ground): { x: number; y: number }[] => {
  const sink = new MeshSink();
  planSteps(sink, ring, on, never, undefined, along);
  const out: { x: number; y: number }[] = [];
  for (let t = 0; t + 5 < sink.indices.length; t += 6) {
    const ids = [...sink.indices.slice(t, t + 6)];
    const [xs, ys] = [ids.map((i) => sink.positions[i * 3]!), ids.map((i) => sink.positions[i * 3 + 1]!)];
    if (Math.max(...ys) - Math.min(...ys) < 1e-6) out.push({ x: Math.min(...xs), y: ys[0]! });
  }
  return out;
};
/** A strip from z0 to z1 whose ends lie `foot` and `top` off the run's, its corners askew by `skew`. */
const strip = (z0: number, z1: number, foot = 0, top = 0, skew = 0): P2[] => [{ x: foot, z: z0 + skew }, { x: 6 - top, z: z0 }, { x: 6 - top, z: z1 }, { x: foot, z: z1 + skew }];

describe("the strips of a wide flight drawn along its run (G-2277)", () => {
  it("start every step where the next strip does, whatever their rounded corners", () => {
    const [p, q] = [treads(strip(0, 1.5, 0.05, 0, 0.1), run), treads(strip(1.5, 3, 0, 0.1, -0.1), run)];
    expect(p.length).toBeGreaterThan(8);
    expect(q.length).toBe(p.length);
    p.forEach((t, i) => {
      if (i === 0) return;
      expect(q[i]!.y).toBeCloseTo(t.y, 6);
      expect(q[i]!.x).toBeCloseTo(t.x, 6);
    });
    // By their own boxes, turned by the corners, they do not.
    const [o, n] = [treads(strip(0, 1.5, 0.05, 0, 0.1)), treads(strip(1.5, 3, 0, 0.1, -0.1))];
    expect(o.some((t, i) => Math.abs(t.x - (n[i]?.x ?? 99)) > 0.02)).toBe(true);
  });

  it("are laid from the run's end where they end within 0.3 m of it, from their own farther off", () => {
    const whole = treads(strip(0, 1.5), run);
    const same = (foot: number, top: number) => {
      const cut = treads(strip(0, 1.5, foot, top), run);
      return cut.length === whole.length && cut.every((t, i) => i === 0 || Math.abs(t.x - whole[i]!.x) < 1e-6);
    };
    expect([same(0.29, 0), same(0, 0.29)]).toEqual([true, true]);
    expect([same(0.31, 0), same(0, 0.31)]).toEqual([false, false]);
    // Drawn to the strip's own ends: no gap to the paving it meets there.
    expect(treads(strip(0, 1.5, 0.2), run)[0]!.x).toBeCloseTo(0.2, 6);
  });

  it("read the ground in the middle of a band over the run's axis, else at the strip's side nearest that axis", () => {
    const heights = (z0: number, z1: number) => treads(strip(z0, z1), run, (x, z) => 0.35 * x + 0.1 * z)[0]!.y - treads(strip(z0, z1), run)[0]!.y;
    expect(heights(-1, 2)).toBeCloseTo(0.05, 6);
    expect(heights(1, 2.5)).toBeCloseTo(0.1, 6);
  });
});
