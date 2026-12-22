// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCityProps, swatchAt } from "../src/renderer/city-props";
import { TROLLEY_LIVERY } from "../src/renderer/vehicle-variants";

/**
 * Lublin's trolleybus in `vehicle-props.glb` (ADR-0058 change of 4.12): Yo.Ri's РоАЗ-5236 in MPK Lublin's
 * livery, its glazing (panes between pillars, the doors' leaves, the windscreen in its frame) and its
 * wheels (a 275/70 R22.5's, round, in the arches), read off the file's triangles.
 */

const bytes = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/vehicle-props.glb", import.meta.url));
const vehicles = parseCityProps(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);

type Vec = readonly [number, number, number];

/** A model's triangles: corners, unit normal, area and swatch name. */
const triangles = (key: string) => {
  const m = vehicles.models.get(key)!;
  const p = (i: number): Vec => [m.positions[i * 3]!, m.positions[i * 3 + 1]!, m.positions[i * 3 + 2]!];
  const out: { a: Vec; b: Vec; c: Vec; n: Vec; area: number; swatch: string }[] = [];
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [p(m.indices[t]!), p(m.indices[t + 1]!), p(m.indices[t + 2]!)];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const len = Math.hypot(n[0]!, n[1]!, n[2]!);
    if (len < 1e-9) continue;
    const i = m.indices[t]!;
    out.push({ a, b, c, n: [n[0]! / len, n[1]! / len, n[2]! / len], area: len / 2, swatch: vehicles.swatches[swatchAt(vehicles, m.uvs[i * 2]!, m.uvs[i * 2 + 1]!)]!.name });
  }
  return out;
};

/** The share of a swatch's area on a model's sides (facing out across, the rounded ends aside) between two heights. */
const sideBands = (key: string): ((swatch: string, lo: number, hi: number) => number) => {
  const at: Record<string, [number, number][]> = {};
  for (const t of triangles(key)) {
    if (t.area < 1e-6 || Math.abs(t.n[0]) < 0.9 || Math.abs((t.a[2] + t.b[2] + t.c[2]) / 3) > 5) continue;
    (at[t.swatch] ??= []).push([(t.a[1] + t.b[1] + t.c[1]) / 3, t.area]);
  }
  return (swatch, lo, hi) => {
    const xs = at[swatch] ?? [];
    const all = xs.reduce((s, [, a]) => s + a, 0);
    const within = xs.reduce((s, [y, a]) => s + (y >= lo && y <= hi ? a : 0), 0);
    return all > 0 ? within / all : 0;
  };
};

/**
 * What a ray along an axis toward the middle meets first on the near model: the swatch at (u, v), the other
 * two coordinates in order (x then y then z), from the `sign` end of `axis`; null where it meets nothing.
 */
const probe = (key: string) => {
  const tris = triangles(key);
  return (axis: 0 | 2, sign: 1 | -1, u: number, v: number): string | null => {
    const [au, av] = axis === 0 ? [1, 2] : [0, 1];
    let best: { d: number; swatch: string } | null = null;
    for (const t of tris) {
      const e0 = [t.b[au]! - t.a[au]!, t.b[av]! - t.a[av]!];
      const e1 = [t.c[au]! - t.a[au]!, t.c[av]! - t.a[av]!];
      const den = e0[0]! * e1[1]! - e1[0]! * e0[1]!;
      if (Math.abs(den) < 1e-12) continue;
      const pu = u - t.a[au]!;
      const pv = v - t.a[av]!;
      const s = (pu * e1[1]! - e1[0]! * pv) / den;
      const r = (e0[0]! * pv - pu * e0[1]!) / den;
      if (s < 0 || r < 0 || s + r > 1) continue;
      const d = sign * (t.a[axis] + s * (t.b[axis] - t.a[axis]) + r * (t.c[axis] - t.a[axis]));
      if (!best || d > best.d) best = { d, swatch: t.swatch };
    }
    return best?.swatch ?? null;
  };
};

/** Runs of the same swatch along a line of samples: [swatch, length]. */
const runs = (samples: readonly (string | null)[], step: number): [string | null, number][] => {
  const out: [string | null, number][] = [];
  for (const s of samples) {
    const last = out[out.length - 1];
    if (last && last[0] === s) last[1] += step;
    else out.push([s, step]);
  }
  return out;
};

const STEP = 0.02;
const along = (from: number, to: number): number[] => Array.from({ length: Math.round((to - from) / STEP) + 1 }, (_, i) => from + i * STEP);

describe("the trolleybus of vehicle-props.glb (ADR-0058 change of 4.12)", () => {
  it("wears MPK Lublin's livery in bands at the photo's heights: green skirt, white band, glazing, red top", () => {
    const near = sideBands("veh-trolleybus");
    // Green up to 1.13 m, white to 1.43 m (with the arc by the front door, from 0.5 m, and the pillars), red above.
    expect(near("wall-dark", 0, 1.16)).toBeGreaterThan(0.97);
    expect(near("glass-blue", 0.35, 2.66)).toBeGreaterThan(0.97);
    expect(near("wall", 2.6, 3.1) + near("wall", 1.42, 1.5)).toBeGreaterThan(0.97);
    // The phone's and far versions by height alone: the windows' band black.
    for (const key of ["veh-trolleybus-lite", "veh-trolleybus-far"]) {
      const share = sideBands(key);
      expect(share("wall-dark", 0, 1.16), key).toBeGreaterThan(0.97);
      expect(share("paint", 1.1, 1.5), key).toBeGreaterThan(0.97);
      expect(share("dark", 1.46, 2.66), key).toBeGreaterThan(0.97);
      expect(share("wall", 2.6, 3.1) + share("wall", 1.42, 1.5), key).toBeGreaterThan(0.97);
    }
    // The colours as seen: a tint times its swatch's colour, the photo's (car 4035: white #dcdfde, red #e72a34,
    // green #25a63c) as far as the swatch goes; the photo's colours as tints came out a bottle green (#114722).
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const seen = (s: string) => {
      const base = rgb(vehicles.swatches.find((w) => w.name === s)!.color);
      return rgb(TROLLEY_LIVERY[s]!).map((c, k) => Math.round(c * base[k]! * 255));
    };
    for (const [s, want] of [["paint", "#c8ccd4"], ["wall", "#b42a34"], ["wall-dark", "#258c3c"]] as const) {
      seen(s).forEach((c, k) => expect(Math.abs(c - Math.round(rgb(want)[k]! * 255)), `${s} ${k}`).toBeLessThanOrEqual(2));
    }
    // No lettering, numbers or crest: the palette's swatches only, no texture of its own.
    expect(vehicles.models.get("veh-trolleybus")!.skin).toBeUndefined();
  });

  it("has its side windows as panes of at most 1.5 m between black pillars, and the doors' leaves on one side", () => {
    const at = probe("veh-trolleybus");
    const doorSides: number[] = [];
    for (const side of [-1, 1] as const) {
      const windows = runs(along(-5.6, 5.6).map((z) => at(0, side, 2.05, z)), STEP);
      const panes = windows.filter(([s]) => s === "glass-blue");
      // Between two panes a pillar, or a double door's leaves' frame.
      const pillars = windows.filter(([s]) => s === "dark" || s === "trim-light");
      expect(panes.length, `side ${side}`).toBeGreaterThanOrEqual(6);
      for (const [, length] of panes) expect(length, `side ${side}`).toBeLessThan(1.52);
      expect(pillars.length, `side ${side}`).toBeGreaterThanOrEqual(panes.length - 1);
      for (const [, length] of pillars) expect(length, `side ${side}`).toBeGreaterThanOrEqual(0.04);
      expect(windows.every(([s]) => s === "glass-blue" || s === "dark" || s === "trim-light"), `side ${side}`).toBe(true);
      // Below the windows: the doors' glass from the floor, a double door split by its leaves' frames.
      const low = runs(along(-5.6, 5.6).map((z) => at(0, side, 0.8, z)), STEP);
      const doors = low.filter(([s]) => s === "glass-blue");
      if (doors.length) doorSides.push(side);
      if (doors.length) expect(low.filter(([s]) => s === "trim-light").length, `side ${side}`).toBeGreaterThanOrEqual(2);
    }
    expect(doorSides).toHaveLength(1);
  });

  it("has a windscreen in a frame: glass across, black pillars at its sides and under it", () => {
    const at = probe("veh-trolleybus");
    // The front: the end with the headlights (the file's vehicles face -z, the kit's way).
    const lamps = triangles("veh-trolleybus").filter((t) => t.swatch === "headlight");
    const front = Math.sign(lamps.reduce((s, t) => s + t.a[2], 0)) as 1 | -1;
    expect(at(2, front, 0, 2.0)).toBe("glass-blue");
    expect(at(2, front, 0.9, 2.0)).toBe("glass-blue");
    for (const x of [-1.22, 1.22]) expect(at(2, front, x, 2.0), `x ${x}`).toBe("dark");
    expect(at(2, front, 0, 1.5)).toBe("dark");
  });

  it("stands on four round wheels of a 275/70 R22.5 (0.96 m across), inside the body's sides", () => {
    for (const key of ["veh-trolleybus", "veh-trolleybus-lite"]) {
      const tris = triangles(key);
      const wheel = tris.filter((t) => t.swatch === "tyre" || t.swatch === "metal");
      const body = tris.filter((t) => t.swatch !== "tyre" && t.swatch !== "metal");
      const sideAt = Math.max(...body.flatMap((t) => [t.a, t.b, t.c]).filter((p) => p[1] > 0.4 && p[1] < 1.2).map((p) => Math.abs(p[0])));
      const groups = new Map<string, Vec[]>();
      for (const t of wheel) for (const p of [t.a, t.b, t.c]) groups.set(`${Math.sign(p[0])} ${Math.sign(p[2])}`, [...(groups.get(`${Math.sign(p[0])} ${Math.sign(p[2])}`) ?? []), p]);
      expect(groups.size, key).toBe(4);
      for (const [name, pts] of groups) {
        const ys = pts.map((p) => p[1]);
        const zs = pts.map((p) => p[2]);
        const [y0, y1, z0, z1] = [Math.min(...ys), Math.max(...ys), Math.min(...zs), Math.max(...zs)];
        expect(y1 - y0, `${key} ${name}`).toBeGreaterThan(0.9);
        expect(y1 - y0, `${key} ${name}`).toBeLessThan(1.0);
        expect(y0, `${key} ${name}`).toBeCloseTo(0, 2);
        // In its arch, not out past the side.
        expect(Math.max(...pts.map((p) => Math.abs(p[0]))), `${key} ${name}`).toBeLessThan(sideAt - 0.01);
        // Round: its outline's corners all round it at one radius, none more than 40 degrees apart (a simplified
        // wheel's tread collapsed unevenly, its outline a lumpy polygon).
        const [cy, cz, r] = [(y0 + y1) / 2, (z0 + z1) / 2, (y1 - y0) / 2];
        const rim = pts.filter((p) => Math.hypot(p[1] - cy, p[2] - cz) > 0.95 * r).map((p) => Math.atan2(p[1] - cy, p[2] - cz));
        const sorted = [...new Set(rim.map((a) => Math.round(a * 1000) / 1000))].sort((a, b) => a - b);
        const gaps = sorted.map((a, i) => (i ? a - sorted[i - 1]! : a + 2 * Math.PI - sorted[sorted.length - 1]!));
        expect((Math.max(...gaps) * 180) / Math.PI, `${key} ${name}`).toBeLessThan(40);
      }
    }
  });
});
