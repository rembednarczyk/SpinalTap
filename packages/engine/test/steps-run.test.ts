import { STEP_NORM } from "@seki/core";
import { LUBLIN_CHUNKS } from "@seki/sim/lublin";
import { stepBandsOf } from "../../sim/src/content/lublin/terrain-items";
import { describe, expect, it } from "vitest";
import { STEP_LOOK } from "../src/npr/toon-city";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import { planGround } from "../src/renderer/mapcity/cell-ground";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { type P2, boundsOf } from "../src/renderer/mapcity/polygon";
import { osmStepCount, stepRunOf } from "../src/renderer/mapcity/steps-osm";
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

describe("a strip's height over its run's ground (G-2277)", () => {
  /** The heights of a strip's drawn corners over the ground under them, to a tenth of a millimetre. */
  const over = (on: (x: number) => number) => {
    const sink = new MeshSink();
    planSteps(sink, strip(0, 1.5), on, never, undefined, run);
    return [...new Set(Array.from({ length: sink.vertexCount }, (_, i) => (sink.positions[i * 3 + 1]! - on(sink.positions[i * 3]!)).toFixed(4)))];
  };

  it("is a paving's 5 cm at the run's foot, on the ground there and not farther up", () => {
    const lowest = (ring: readonly P2[], on: (x: number) => number) => {
      const sink = new MeshSink();
      planSteps(sink, ring, on, never, undefined, run);
      return Math.min(...Array.from({ length: sink.vertexCount }, (_, i) => i).flatMap((i) => (sink.uvs2[i * 2] === STEP_LOOK.code.riser ? [sink.positions[i * 3 + 1]!] : [])));
    };
    expect(lowest(strip(0, 1.5), ground)).toBeCloseTo(0.05, 6);
    expect(lowest(strip(0, 1.5, 0.2), ground)).toBeCloseTo(0.05, 6);
    expect(lowest(strip(0, 1.5, 0, 0.2), (x) => 2.1 - ground(x))).toBeCloseTo(0.05, 6);
  });

  it("is closed by a kerb down to the ground at each corner of its ends, where that falls under the axis's", () => {
    // The strip's sides at z 0, on the axis, and 1.5, the ground there `low` m lower.
    const foot = (low: number) => {
      const sink = new MeshSink();
      planSteps(sink, strip(0, 1.5), (x, z) => ground(x) - (z > 1 ? low : 0), never, undefined, run);
      const at = (x: number, z: number) => Math.min(...Array.from({ length: sink.vertexCount }, (_, i) => i).flatMap((i) => (Math.abs(sink.positions[i * 3]! - x) + Math.abs(sink.positions[i * 3 + 2]! - z) < 1e-6 && Math.abs(sink.normals[i * 3]!) > 0.99 ? [sink.positions[i * 3 + 1]!] : [])));
      return [at(0, 0), at(0, 1.5), at(6, 0), at(6, 1.5)].map((y) => +y.toFixed(4));
    };
    // Both ends face off the flight, up the run or down it: seen from outside.
    for (const [on, low] of [[ground, 0], [(x: number) => 2.1 - ground(x), 6]] as const) {
      const sink = new MeshSink();
      planSteps(sink, strip(0, 1.5), (x, z) => on(x) - (z > 1 ? 0.6 : 0), never, undefined, run);
      const faces = Array.from({ length: sink.vertexCount }, (_, i) => i).flatMap((i) => (sink.uvs2[i * 2] === STEP_LOOK.code.cheek && Math.abs(sink.normals[i * 3]!) > 0.99 ? [`${sink.positions[i * 3]!.toFixed(0)} ${Math.sign(sink.normals[i * 3]!)}`] : []));
      expect([...new Set(faces)].sort(), `${low}`).toEqual(["0 -1", "6 1"]);
    }
    // Along z too.
    for (const on of [ground, (z: number) => 2.1 - ground(z)]) {
      const sink = new MeshSink();
      planSteps(sink, strip(0, 1.5).map(({ x, z }) => ({ x: z, z: x })), (x, z) => on(z) - (x > 1 ? 0.6 : 0), never, undefined, { a: run.a, b: { x: 0, z: 6 } });
      const faces = Array.from({ length: sink.vertexCount }, (_, i) => i).flatMap((i) => (sink.uvs2[i * 2] === STEP_LOOK.code.cheek && Math.abs(sink.normals[i * 3 + 2]!) > 0.99 ? [`${sink.positions[i * 3 + 2]!.toFixed(0)} ${Math.sign(sink.normals[i * 3 + 2]!)}`] : []));
      expect([...new Set(faces)].sort()).toEqual(["0 -1", "6 1"]);
    }
    expect(foot(0)).toEqual([0, 0, 2.1, 2.1]);
    expect(foot(0.6)).toEqual([0, -0.64, 2.1, 1.46]);
    // A strip that ends short of its run's foot, where the ground is as high as its first tread or over it, too.
    for (const short of [0.15, 0.25]) {
      const sink = new MeshSink();
      planSteps(sink, strip(0, 1.5, short), (x, z) => ground(x) - (z > 1 ? 0.6 : 0), never, undefined, run);
      const under = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => sink.uvs2[i * 2] === STEP_LOOK.code.cheek && sink.normals[i * 3]! < -0.99 && Math.abs(sink.positions[i * 3]! - short) < 1e-6);
      expect(Math.min(...under.map((i) => sink.positions[i * 3 + 1]!)), `${short}`).toBeCloseTo(ground(short) - 0.64, 6);
    }
    // None on level ground.
    const level = new MeshSink();
    planSteps(level, strip(0, 1.5), ground, never, undefined, run);
    expect(Array.from({ length: level.vertexCount }, (_, i) => i).some((i) => level.uvs2[i * 2] === STEP_LOOK.code.cheek && Math.abs(level.normals[i * 3]!) > 0.99)).toBe(false);
    // Over the axis's it stays with the flight, and where the ground is as good as level across, or falls off a bridge's deck.
    for (const level of [-0.08, 0.039, 1.21]) expect(foot(level), `${level}`).toEqual([0, 0, 2.1, 2.1]);
    expect([0.041, 1.19].map((low) => foot(low)[1])).toEqual([-0.081, -1.23]);
  });

  it("is the same all along a run too gentle for a step, or one over a crest: it lies on the ground as paving", () => {
    expect(over((x) => 0.01 * x)).toEqual(["0.0500"]);
    // Level at the ends, 0.4 m up between them from x 1.5 to 4.5: over it, no slab laid through it.
    const sink = new MeshSink();
    planSteps(sink, strip(0, 1.5), (x) => 0.4 * Math.min(1, (3 - Math.abs(x - 3)) / 1.5), never, undefined, run);
    expect(Math.max(...Array.from({ length: sink.vertexCount }, (_, i) => sink.positions[i * 3 + 1]!))).toBeCloseTo(0.45, 6);
  });
});

describe("the map's count of steps on a strip (G-840, G-2277)", () => {
  /** A run of the map counted by it, and a strip of its flight as long as it. */
  const strips = LUBLIN_CHUNKS.flatMap((c) => c.ground.filter((g) => g.surface === "steps").map((g) => Array.from({ length: g.outline.length >> 1 }, (_, i) => ({ x: g.outline[2 * i]!, z: g.outline[2 * i + 1]! }))));
  const main = strips.find((r) => stepRunOf(r)?.id === "w1305889408/0")!;

  it("is laid by the ground's plan: as many risers as it has, whatever the norm would take", () => {
    const { a, b } = stepRunOf(main)!;
    expect(osmStepCount(main)).toBe(40);
    // 0.165 m a step: the norm alone would lay more of them.
    const slope = (40 * 0.165) / Math.hypot(b.x - a.x, b.z - a.z) ** 2;
    const on = (x: number, z: number) => ((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) * slope;
    const [x0, z0] = [Math.floor(a.x / 10) * 10 - 20, Math.floor(a.z / 10) * 10 - 20];
    const e = new MapEntries();
    e.terrains.set(1, { grid: { originX: x0, originZ: z0, cell: 10, cols: 7, rows: 7, heights: Array.from({ length: 49 }, (_, i) => on(x0 + (i % 7) * 10, z0 + Math.floor(i / 7) * 10)) }, open: undefined, bounds: { minX: x0, maxX: x0 + 60, minZ: z0, maxZ: z0 + 60 }, mesh: null });
    e.addGround(100, { surface: "steps", ring: main, y: 0, bounds: boundsOf(main), cell: "" });
    const sink = new MeshSink();
    planGround(sink, new MeshSink(), e, 100);
    const risers = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => sink.uvs2[i * 2] === STEP_LOOK.code.riser).length / 4;
    expect(risers).toBe(40);
    const free = new MeshSink();
    planSteps(free, main, on, never, undefined, { a, b });
    expect(Array.from({ length: free.vertexCount }, (_, i) => i).filter((i) => free.uvs2[i * 2] === STEP_LOOK.code.riser).length / 4).not.toBe(40);
  });

  it("is of a strip with an area alone: a line along the run has neither count nor run", () => {
    const { a, b } = stepRunOf(main)!;
    expect([stepRunOf([a, b]), osmStepCount([a, b])]).toEqual([undefined, undefined]);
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

  it("goes from the tread's edge down 4 cm into the ground, and along a landing leans hardly at all", () => {
    const sink = new MeshSink();
    planSteps(sink, own, (x) => ground(Math.min(x, 4)), never, undefined, run);
    const side = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => sink.uvs2[i * 2] === STEP_LOOK.code.cheek);
    // Each quad's first two corners are its foot.
    side.forEach((i, k) => {
      const [x, y] = [sink.positions[i * 3]!, sink.positions[i * 3 + 1]!];
      if (k % 4 < 2) expect(y, x.toFixed(2)).toBeCloseTo(ground(Math.min(x, 4)) - 0.04, 5);
      else expect(y, x.toFixed(2)).toBeGreaterThan(ground(Math.min(x, 4)) - 0.04);
    });
    const top = side.filter((i) => sink.uvs2[i * 2 + 1] === 0 && sink.normals[i * 3 + 1]! > 0.99);
    expect(top.length).toBeGreaterThan(0);
    for (const i of top) expect(sink.normals[i * 3]).toBeCloseTo(-0.02, 3);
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
    // The strips drawn: a bend's outer corner (`outerCorner`) is ground alone.
    const drawn = new Set(LUBLIN_CHUNKS.flatMap((c) => c.ground.flatMap((g) => (g.surface === "steps" ? [g.outline.join(",")] : []))));
    const off = LUBLIN_CHUNKS.flatMap((c) => stepBandsOf(c.id)).flatMap(({ a, b, rings }) =>
      rings.filter((ring) => drawn.has(flat(ring))).flatMap((ring) => {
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
