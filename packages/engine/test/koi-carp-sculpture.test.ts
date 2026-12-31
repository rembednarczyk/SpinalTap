import { describe, expect, it } from "vitest";
import { hexColor } from "../src/renderer/mesh-sink";
import { type CarpPlan, FLOODS, type Part, SHOWN, beat, planCarp } from "../src/renderer/koi-carp/carp-sculpture";
import { BEAT, FACES, LONG, type P3, REST, TIP, dot, fins, half, patched, skin, sub, swayAt, unit } from "../src/renderer/koi-carp/carp-shape";
import { plainMeta } from "../src/renderer/mapcity/facade-frame";
import { planKoiSign } from "../src/renderer/koi-sign-plan";
import { find, front } from "./facade2077-mesh";

/** The carp of sheet metal and neon on the terrace over Neon Koi (ADR-0143 P4): its shape, its place, its light and its beat. */

const plan: CarpPlan = planCarp();
const koi = find("w66330644").f;
const at = (part: Part, i: number): P3 => [part.sink.positions[3 * i]!, part.sink.positions[3 * i + 1]!, part.sink.positions[3 * i + 2]!];
const hex = (c: readonly number[]): string => c.map((v) => Math.round(255 * Math.min(1, v)).toString(16).padStart(2, "0")).join("");
/** The faces of a part: their paint, the light on it, their corners, their normal. */
const faces = (part: Part) => {
  const found: { paint: string; lit: number; at: P3[]; n: P3; first: number }[] = [];
  const { sink } = part;
  for (let v = 0; v < sink.vertexCount;) {
    const n = sink.normals.slice(3 * v, 3 * v + 3) as unknown as P3;
    let k = v;
    while (k < sink.vertexCount && part.paint[k]!.c === part.paint[v]!.c && [0, 1, 2].every((c) => sink.normals[3 * k + c] === n[c])) k++;
    found.push({ paint: hex(part.paint[v]!.c), lit: Math.max(...part.paint.slice(v, k).map((p) => p.lit)), at: Array.from({ length: k - v }, (_, i) => at(part, v + i)), n, first: v });
    v = k;
  }
  return found;
};
const METAL = faces(plan.metal);
const PAINT = Object.fromEntries(Object.entries({ bone: "#f4e7cf", shade: "#cdb7b4", red: "#e2401c", wine: "#9c2430", gold: "#f0a63a", ink: "#0d0b14", steel: "#3a3f52", eye: "#ffd98a" }).map(([k, v]) => [k, hex(hexColor(v).slice(0, 3))])) as Record<string, string>;
const span = (list: readonly P3[], c: 0 | 1 | 2): [number, number] => [Math.min(...list.map((p) => p[c])), Math.max(...list.map((p) => p[c]))];
const r2 = (v: number): number => Number(v.toFixed(2));
const NOSE = REST.point(0);
const ahead = (p: P3): number => -dot(sub(p, NOSE), REST.along(0));

describe("the carp's shape", () => {
  it("is 11 m long, thickest behind its gills and thin at the root of its tail", () => {
    expect(LONG).toBeGreaterThan(10);
    expect(LONG).toBeLessThan(12);
    expect([0, 0.1, 0.3, 0.6, 1].map((t) => r2(half(t)))).toMatchInlineSnapshot(`
      [
        0.26,
        0.8,
        1.16,
        0.89,
        0.23,
      ]
    `);
    expect(skin(0.3, 0)[2] / skin(0.3, 90)[1]).toBeCloseTo(0.7, 6);
  });

  it("has its fins and patches where the user's choice has them", () => {
    expect(fins().map((f) => [f.name, f.root.length, ...[0, 1, 2].map((c) => span([...f.root, ...f.edge], c as 0).map(r2))])).toMatchInlineSnapshot(`
      [
        [
          "tailTop",
          7,
          [
            10.28,
            13.04,
          ],
          [
            0,
            1.36,
          ],
          [
            0,
            0.48,
          ],
        ],
        [
          "tailLow",
          7,
          [
            10.28,
            12.53,
          ],
          [
            -1.85,
            0,
          ],
          [
            0,
            0.7,
          ],
        ],
        [
          "back",
          9,
          [
            3.13,
            7.62,
          ],
          [
            0.76,
            1.88,
          ],
          [
            0,
            0,
          ],
        ],
        [
          "breast",
          7,
          [
            2.82,
            4.38,
          ],
          [
            -1.46,
            -0.55,
          ],
          [
            0.55,
            1.61,
          ],
        ],
        [
          "belly",
          5,
          [
            5.85,
            7.25,
          ],
          [
            -1.79,
            -0.86,
          ],
          [
            0.06,
            0.37,
          ],
        ],
        [
          "vent",
          4,
          [
            8.35,
            9.49,
          ],
          [
            -1.25,
            -0.49,
          ],
          [
            0.03,
            0.04,
          ],
        ],
      ]
    `);
    const red = Array.from({ length: 20 }, (_, i) => Array.from({ length: 18 }, (_, k) => (patched((i + 0.5) / 20, k * 20 - 170) ? "#" : ".")).join(""));
    expect(red).toMatchInlineSnapshot(`
      [
        "..................",
        "..................",
        "..................",
        "..................",
        ".........#########",
        ".........#########",
        ".........#########",
        "###...###.........",
        "###...###.#######.",
        ".........#########",
        ".........#########",
        "..........#######.",
        "..................",
        "..........#######.",
        "##.....###########",
        "#.......##########",
        "..................",
        "..................",
        "##################",
        "##################",
      ]
    `);
  });
});

describe("the sculpture", () => {
  it("has its paints where the accepted picture has them (faces, and their span in the world)", () => {
    const rows = Object.entries(PAINT).map(([name, c]) => {
      const own = METAL.filter((f) => f.paint === c);
      return [name, own.length, ...([0, 1, 2] as const).flatMap((k) => span(own.flatMap((f) => f.at), k).map(r2))].join(" ");
    });
    expect(rows).toMatchInlineSnapshot(`
      [
        "bone 62 311.1 320.06 14.93 17.94 -95.22 -92.45",
        "shade 82 310.97 319.99 14.67 17.85 -95.41 -93.04",
        "red 88 308.7 319.93 14.4 18.33 -95.41 -92.08",
        "wine 18 310.66 318.3 15.3 18.33 -95.26 -92.85",
        "gold 26 308.7 317.25 14.19 18.02 -95.24 -92.08",
        "ink 153 310.78 319.99 14.86 17.79 -95.25 -92.39",
        "steel 35 311.7 318.8 12.2 15.92 -95.57 -94.02",
        "eye 4 311.75 319.27 12.43 15.88 -95.05 -92.81",
      ]
    `);
    const tubes = Array.from({ length: plan.tubes.sink.vertexCount }, (_, i) => at(plan.tubes, i));
    expect(([0, 1, 2] as const).map((k) => span(tubes, k).map(r2))).toMatchInlineSnapshot(`
      [
        [
          308.67,
          320.11,
        ],
        [
          13.64,
          18.36,
        ],
        [
          -95.04,
          -92.02,
        ],
      ]
    `);
  });

  it("stands on the terrace over the front, clear of the sign and of the street's side of the ledge", () => {
    const wall = front(koi);
    const steel = METAL.filter((f) => f.paint === PAINT["steel"]).flatMap((f) => f.at);
    expect(span(steel, 1)[0]).toBeCloseTo(koi.eave, 1);
    const all = [...METAL.flatMap((f) => f.at), ...Array.from({ length: plan.tubes.sink.vertexCount }, (_, i) => at(plan.tubes, i))];
    // Over the first floor's sills, where the sign ends, and between the front's two ends.
    expect(span(all, 1)[0]).toBeGreaterThan(koi.eave - 0.05);
    const xs = [wall.a.x, wall.b.x].sort((a, b) => a - b) as [number, number];
    expect(span(all, 0)[0]).toBeGreaterThan(xs[0]);
    expect(span(all, 0)[1]).toBeLessThan(xs[1]);
    expect(span(steel, 2)[1]).toBeLessThan(wall.a.z);
  });

  it("ends in a rounded snout of bone, 18 cm before its skin, with nothing black on it but the line of its mouth", () => {
    const front = METAL.filter((f) => Math.max(...f.at.map(ahead)) > 0.02 && f.at.every((p) => Math.hypot(...sub(p, NOSE)) < 0.6));
    expect(Math.max(...front.filter((f) => f.paint !== PAINT["ink"]).flatMap((f) => f.at.map(ahead)))).toBeCloseTo(TIP, 2);
    const area = (list: typeof METAL): number => list.reduce((s, f) => {
      let a = 0;
      for (let i = 1; i + 1 < f.at.length; i++) {
        const [u, v] = [sub(f.at[i]!, f.at[0]!), sub(f.at[i + 1]!, f.at[0]!)];
        a += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
      }
      return s + a * Math.max(0, -dot(f.n, REST.along(0)));
    }, 0);
    const [ink, rest] = [area(front.filter((f) => f.paint === PAINT["ink"])), area(front.filter((f) => f.paint !== PAINT["ink"]))];
    expect(ink).toBeGreaterThan(0);
    expect(ink / (ink + rest)).toBeLessThan(0.3);
    // Closed: seen from before it the snout covers the whole of the skin's first ring.
    expect(rest).toBeGreaterThan(0.9 * Math.PI * half(0) ** 2 * 0.7);
    for (const f of front) if (f.paint !== PAINT["ink"]) expect([PAINT["bone"], PAINT["shade"]]).toContain(f.paint);
  });

  it("is plain metal for the fronts' paint: no windows, no plaster and no roof of theirs on it", () => {
    const { uvs2 } = plan.metal.sink;
    expect(uvs2).toHaveLength(2 * plan.metal.sink.vertexCount);
    expect(new Set(uvs2)).toEqual(new Set(plainMeta(0.3)));
  });

  it("costs under 2000 triangles, in meshes of its own", () => {
    expect((plan.metal.sink.indices.length + plan.tubes.sink.indices.length) / 3).toBeLessThan(1600);
  });

  it("shines with the sign no more than two hundredths of the wall's 247 m², a tenth of one to spare", () => {
    const sign = planKoiSign(([u, y, w]) => ({ x: u, y, z: w })).light;
    expect(plan.light + sign).toBeLessThan(0.019 * 247);
    expect(plan.light).toBeGreaterThan(3.4);
    // The light is the tubes as wide as they are, and the floodlights' glass.
    expect(FLOODS.x.length * FLOODS.glass[0] * FLOODS.glass[1]).toBeCloseTo(0.108, 6);
    const p = plan.tubes.sink.positions;
    let seen = 0;
    for (let i = 0; i < p.length; i += 12) {
      const [a, b, c] = [0, 1, 3].map((k) => p.slice(i + 3 * k, i + 3 * k + 3) as unknown as P3) as [P3, P3, P3];
      seen += Math.hypot(...sub(b, a)) * Math.hypot(...sub(c, a));
    }
    // A tube of three sides: each is √3 of its half across, together 2.6 times as wide as it is.
    expect(seen / (1.5 * Math.sqrt(3)) / (plan.light - 0.108)).toBeCloseTo(1, 1);
  });

  it("is lit from its foot: brighter below than on its back, never past 1.12, and never under 0.72 by the light alone", () => {
    const bone = METAL.filter((f) => f.paint === PAINT["bone"]);
    const by = (up: boolean): number => {
      const l = bone.filter((f) => (up ? f.n[1] > 0.6 : f.n[1] < 0));
      return l.reduce((s, f) => s + f.lit, 0) / l.length;
    };
    expect(by(false)).toBeGreaterThan(by(true));
    const lit = METAL.filter((f) => f.paint !== PAINT["eye"]).map((f) => f.lit);
    expect([Math.max(...lit), Math.min(...bone.map((f) => f.lit))]).toMatchInlineSnapshot(`
      [
        1.12,
        0.5851743724856943,
      ]
    `);
    expect(SHOWN).toEqual({ night: 0.62, day: 1.5 });
  });

  it("looks out to the street with every scale: no face of its body is turned into it", () => {
    for (const f of METAL.filter((x) => x.paint === PAINT["bone"] || x.paint === PAINT["shade"])) {
      const mid = f.at.reduce<P3>((a, p) => [a[0] + p[0] / f.at.length, a[1] + p[1] / f.at.length, a[2] + p[2] / f.at.length], [0, 0, 0]);
      let s = 0;
      for (let q = 0; q <= LONG; q += 0.1) if (Math.hypot(...sub(REST.point(q), mid)) < Math.hypot(...sub(REST.point(s), mid))) s = q;
      expect(dot(unit(sub(mid, REST.point(s))), f.n)).toBeGreaterThan(0);
    }
  });
});

describe("its beat", () => {
  const moved = (part: Part, t: number): Float32Array => {
    const out = Float32Array.from(part.sink.positions);
    beat(part, out, t);
    return out;
  };
  /** How far each vertex goes from its rest at most, by its place along the fish. */
  const reach = (part: Part, period: number, own = (_: number): boolean => true): number => {
    let most = 0;
    for (let t = 0; t < period; t += period / 40) {
      const p = moved(part, t);
      for (let i = 0; i < part.sink.vertexCount; i++) if (own(i)) most = Math.max(most, Math.hypot(...[0, 1, 2].map((c) => p[3 * i + c]! - part.sink.positions[3 * i + c]!)));
    }
    return most;
  };
  const isFin = (i: number): boolean => [PAINT["red"], PAINT["gold"]].includes(hex(plan.metal.paint[i]!.c));

  it("is slow: 7 s to a beat of the tail and 5 to one of the fins, no more than half a metre and a third", () => {
    expect([BEAT.tail, BEAT.fin]).toEqual([7, 5]);
    const tail = (i: number): boolean => at(plan.metal, i)[0] < 311;
    const breast = (i: number): boolean => at(plan.metal, i)[0] > 315 && isFin(i) && plan.metal.joints[i] !== null;
    expect(reach(plan.metal, 7, tail)).toBeGreaterThan(0.4);
    expect(reach(plan.metal, 7, tail)).toBeLessThan(0.56);
    expect(reach(plan.metal, 5, breast)).toBeGreaterThan(0.25);
    expect(reach(plan.metal, 5, breast)).toBeLessThan(0.36);
    const again = (t: number, of: (i: number) => boolean): number => {
      const [a, b] = [moved(plan.metal, 1), moved(plan.metal, 1 + t)];
      return Math.max(...Array.from({ length: plan.metal.sink.vertexCount }, (_, i) => (of(i) ? Math.hypot(...[0, 1, 2].map((c) => a[3 * i + c]! - b[3 * i + c]!)) : 0)));
    };
    expect(again(35, () => true)).toBeLessThan(1e-5);
    expect(again(3.5, tail)).toBeGreaterThan(0.4);
    expect(again(2.5, breast)).toBeGreaterThan(0.2);
  });

  it("leaves its head, its body as far as the second post and its stand where they are", () => {
    expect([swayAt(0), swayAt(0.69 * LONG), swayAt(0.75 * LONG) > 0]).toEqual([0, 0, true]);
    expect(swayAt(1.27 * LONG)).toBeCloseTo(1.1, 6);
    expect(swayAt(1 * LONG)).toBeCloseTo(0.264, 2);
    const p = moved(plan.metal, 1.75);
    METAL.filter((f) => f.paint === PAINT["steel"]).forEach((f) => f.at.forEach((q, k) => expect(p[3 * (f.first + k) + 1]).toBeCloseTo(q[1], 4)));
  });

  it("bends the skin of its tail's root with the fin on it", () => {
    const root = plan.metal.joints.filter((j, i) => j && hex(plan.metal.paint[i]!.c) === PAINT["ink"]).map((j) => j!.sway);
    expect(Math.max(...root)).toBeCloseTo(swayAt(LONG), 6);
    expect(root.length).toBeGreaterThan(50);
  });

  it("carries the tubes on its fins with them", () => {
    const [m, t] = [moved(plan.metal, 1.75), moved(plan.tubes, 1.75)];
    const near = (list: Float32Array, p: readonly number[]): number => {
      let best = Infinity;
      for (let i = 0; i < list.length; i += 3) best = Math.min(best, Math.hypot(list[i]! - p[0]!, list[i + 1]! - p[1]!, list[i + 2]! - p[2]!));
      return best;
    };
    const tail = Array.from({ length: plan.tubes.sink.vertexCount }, (_, i) => i).filter((i) => at(plan.tubes, i)[0] < 309.5);
    expect(tail.length).toBeGreaterThan(50);
    for (const i of tail) expect(near(m, [t[3 * i]!, t[3 * i + 1]!, t[3 * i + 2]!])).toBeLessThan(0.09);
    expect(dot(FACES, FACES)).toBeCloseTo(1, 9);
  });
});
