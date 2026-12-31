import { STEP_NORM } from "@seki/core";
import { LUBLIN_CHUNKS } from "@seki/sim/lublin";
import { stepBandsOf } from "../../sim/src/content/lublin/terrain-items";
import { describe, expect, it } from "vitest";
import { STEP_LOOK } from "../src/npr/toon-city";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { planGround } from "../src/renderer/mapcity/cell-ground";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { type P2, boundsOf } from "../src/renderer/mapcity/polygon";
import { stepRunOf } from "../src/renderer/mapcity/steps-osm";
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
    // Down the run as up it.
    const fall = (x: number) => 2.1 - ground(x);
    const [d, e] = [treads(strip(0, 1.5, 0.25), run, fall), treads(strip(1.5, 3, 0, 0.1), run, fall)];
    expect(d.length).toBe(e.length);
    d.forEach((t) => {
      const twin = e.find((k) => Math.abs(k.y - t.y) < 1e-6)!;
      if (t.x > 0.3) expect(twin.x).toBeCloseTo(t.x, 6);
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

  it("read the ground on the run's axis, wherever across it they lie: one flight over a slope across it", () => {
    const heights = (z0: number, z1: number) => treads(strip(z0, z1), run, (x, z) => 0.35 * x - 0.06 * z)[0]!.y - treads(strip(z0, z1), run)[0]!.y;
    expect([heights(-1, 2), heights(1, 2.5), heights(-2.5, -1)].map((y) => +y.toFixed(6))).toEqual([0, 0, 0]);
  });

  it("stand on their own ground where it lies over the axis's by a riser: a wall between them would bury the axis's treads", () => {
    const foot = (bank: number) => treads(strip(1.5, 3), run, (x, z) => 0.35 * x + (z > 1.4 ? bank : 0))[0]!.y - treads(strip(1.5, 3), run)[0]!.y;
    expect(foot(STEP_NORM.riserMin - 0.01)).toBeCloseTo(0, 6);
    expect(foot(STEP_NORM.riserMin + 0.01)).toBeCloseTo(STEP_NORM.riserMin + 0.01, 6);
    // Below the axis's they stay with the flight, its side down to the ground.
    expect(foot(-0.5)).toBeCloseTo(0, 6);
    // A bank a quarter of a metre long is seen, a post's width is not.
    const bank = (x0: number, half: number) => treads(strip(1.5, 3), run, (x, z) => 0.35 * x + (z > 1.4 && Math.abs(x - x0) < half ? 0.4 : 0)).length === treads(strip(1.5, 3), run).length;
    expect([bank(3.4, 0.13), bank(3.375, 0.1)]).toEqual([false, true]);
    // Told all along the band, not at its ends alone.
    expect(treads(strip(1.5, 3), run, (x, z) => 0.35 * x + (z > 1.4 && Math.abs(x - 3) < 0.2 ? 0.4 : 0)).length).not.toBe(treads(strip(1.5, 3), run).length);
  });

  it("lie all level or all as paving on a run that hardly rises, wherever their own ends are cut", () => {
    const flat = (top: number) => {
      const sink = new MeshSink();
      planSteps(sink, strip(0, 1.5, 0, top), (x) => 0.0018 * x, never, undefined, run);
      return new Set(Array.from({ length: sink.vertexCount }, (_, i) => sink.positions[i * 3 + 1]!.toFixed(4))).size;
    };
    // 1.08 cm over the run, under 1 cm to the shorter strip's own end.
    expect(flat(0)).toBeGreaterThan(2);
    expect(flat(0.29)).toBeGreaterThan(2);
  });
});

describe("the side of a strip where its flight's strips stand uneven (G-2277)", () => {
  const riser = hexColor(STEP_LOOK.riser)[0];
  const tread = hexColor(STEP_LOOK.tread)[0];
  /** The red of each side drawn along the strip's edge at `z`, by the other bands beside it. */
  const sides = (own: readonly P2[], z: number, others: readonly (readonly P2[])[], surface: "steps" | "square" = "steps"): number[] => {
    const e = new MapEntries();
    e.terrains.set(1, { grid: { originX: -10, originZ: -10, cell: 10, cols: 4, rows: 4, heights: Array.from({ length: 16 }, (_, i) => ground((i % 4) * 10 - 10)) }, open: undefined, bounds: { minX: -10, maxX: 20, minZ: -10, maxZ: 20 }, mesh: null });
    [own, ...others].forEach((ring, i) => e.addGround(100 + i, { surface: i === 0 ? "steps" : surface, ring: [...ring], y: 0, bounds: boundsOf(ring), cell: "" }));
    const sink = new MeshSink();
    planGround(sink, new MeshSink(), e, 100);
    return Array.from({ length: sink.vertexCount }, (_, i) => i).flatMap((i) => (sink.uvs2[i * 2] === STEP_LOOK.code.cheek && Math.abs(sink.positions[i * 3 + 2]! - z) < 1e-6 ? [sink.colors[i * 4]!] : []));
  };
  const own = strip(0, 1.5);

  it("has the treads' colour by another strip, a riser's at the flight's own side", () => {
    const by = (z: number) => sides(own, z, [strip(1.5, 3)]);
    expect(by(1.5).length).toBeGreaterThan(20);
    expect(new Set(by(1.5).map((c) => c.toFixed(4)))).toEqual(new Set([tread.toFixed(4)]));
    expect(new Set(by(0).map((c) => c.toFixed(4)))).toEqual(new Set([riser.toFixed(4)]));
  });

  it("has it by steps alone, no farther than a hand off and only along them", () => {
    const red = (others: P2[][], surface?: "square") => new Set(sides(own, 1.5, others, surface).map((c) => c.toFixed(4)));
    expect(red([strip(1.5, 3)], "square")).toEqual(new Set([riser.toFixed(4)]));
    expect(red([strip(1.54, 3)])).toEqual(new Set([tread.toFixed(4)]));
    expect(red([strip(1.56, 3)])).toEqual(new Set([riser.toFixed(4)]));
    expect(red([strip(1.5, 3, 3)]).size).toBe(2);
  });
});

describe("the ground baked level under the map's flights (G-2278)", () => {
  it("is of the run each of their strips is drawn along, at a bend too", () => {
    const flat = (ring: readonly P2[]) => ring.flatMap((p) => [p.x, p.z]).join(",");
    let [strips, along] = [0, 0];
    const off = LUBLIN_CHUNKS.flatMap((c) => stepBandsOf(c.id)).flatMap(({ a, b, rings }) =>
      rings.flatMap((ring) => {
        strips++;
        const run = stepRunOf(ring);
        if (run) along++;
        // None: a sliver at a chunk's edge, drawn by its own box.
        return !run || flat([run.a, run.b]) === flat([a, b]) ? [] : [`${run.id}: ${flat(ring)}`];
      }),
    );
    expect(strips).toBeGreaterThan(150);
    expect(along).toBeGreaterThan(strips * 0.95);
    expect(off).toEqual([]);
  });
});
