// @ts-expect-error The engine is typed for the browser; the test reads the kit off disk.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCityKit, swatchUv } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { boxDrone, type DroneTemplate, propsDrone } from "../src/renderer/drones/drone-models";

/*
 * G-1163: the courier's parcel hangs from its hull, not in the air under it. On every version of the drone (the near
 * model of drone-props.glb, tools/city_drones.py, and the boxes drawn far and without the file) something stands on the
 * parcel's top and goes up into the hull: under all its top the hull's underside, as rays up from under it find it, no
 * higher than its top (a centimetre for the rounding of the file), and its top sunk into the hull a few centimetres at
 * most where the hull is highest (as a lamp's foot, `SINK` of tools/city_drones.py).
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const data = parseCityKit(file("city-kit.glb"));
const props = mergeCityProps(parseCityProps(file("city-props.glb")), parseCityProps(file("drone-props.glb")));

/** What glows (a lamp, a stripe): not what the parcel hangs from. */
const LIGHTS = ["neon-red", "neon-blue", "neon-green", "neon-amber", "neon-pink", "neon-cyan", "neon-violet", "win-white"];
/** The hanger's top no further under the hull than this (m), nor sunk into it more than this. */
const GAP = 0.01;
const SUNK = 0.03;

type V = readonly [number, number, number];
type Tri = readonly [V, V, V];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** How far up from `o` a ray meets the triangle (Möller-Trumbore), Infinity for none. */
const upHit = (o: V, [a, b, c]: Tri): number => {
  const d: V = [0, 1, 0];
  const [e1, e2] = [sub(b, a), sub(c, a)];
  const h = cross(d, e2);
  const det = dot(e1, h);
  if (Math.abs(det) < 1e-12) return Infinity;
  const s = sub(o, a);
  const u = dot(s, h) / det;
  const q = cross(s, e1);
  const v = dot(d, q) / det;
  const t = dot(e2, q) / det;
  return u >= 0 && v >= 0 && u + v <= 1 && t > 1e-6 ? t : Infinity;
};

/** The template's parcel (its triangles on `dumpster`) and the rest of its body as parts: runs of triangles sharing corners, lights left out. */
const parts = (t: DroneTemplate): { parcel: Tri[]; rest: Tri[][] } => {
  const p = (v: number): V => [t.positions[v * 3]!, t.positions[v * 3 + 1]!, t.positions[v * 3 + 2]!];
  const at = (s: string) => swatchUv(data, s);
  const on = (v: number, s: string) => Math.abs(t.uvs[v * 2]! - at(s)[0]) < 1e-4 && Math.abs(t.uvs[v * 2 + 1]! - at(s)[1]) < 1e-4;
  const parent = new Map<string, string>();
  const find = (k: string): string => (parent.get(k) === k ? k : find(parent.get(k)!));
  const parcel: Tri[] = [];
  const tris: { key: string; tri: Tri }[] = [];
  for (let i = 0; i < t.indices.length; i += 3) {
    const vs = [t.indices[i]!, t.indices[i + 1]!, t.indices[i + 2]!];
    const tri = vs.map(p) as unknown as Tri;
    if (on(vs[0]!, "dumpster")) parcel.push(tri);
    else if (!LIGHTS.some((s) => on(vs[0]!, s))) {
      const keys = tri.map((q) => q.map((x) => Math.round(x * 1e4)).join(","));
      for (const k of keys) if (!parent.has(k)) parent.set(k, k);
      for (const k of keys.slice(1)) parent.set(find(k), find(keys[0]!));
      tris.push({ key: keys[0]!, tri });
    }
  }
  const groups = new Map<string, Tri[]>();
  for (const { key, tri } of tris) groups.set(find(key), [...(groups.get(find(key)) ?? []), tri]);
  return { parcel, rest: [...groups.values()] };
};

const bounds = (tris: readonly Tri[]): { min: V; max: V } => {
  const pts = tris.flat();
  const min = [0, 1, 2].map((a) => Math.min(...pts.map((q) => q[a]!))) as unknown as V;
  const max = [0, 1, 2].map((a) => Math.max(...pts.map((q) => q[a]!))) as unknown as V;
  return { min, max };
};

const cases = (): [string, DroneTemplate][] => [
  ["near (drone-props.glb)", propsDrone(data, props, "delivery")!],
  ["far and without the file (boxes)", boxDrone(data, "delivery")],
];

describe("the courier's parcel hangs from its hull (G-1163)", () => {
  for (const [name, t] of cases()) {
    it(`hangs the ${name} courier's parcel on a hanger whose top meets the hull's underside`, () => {
      const { parcel, rest } = parts(t);
      expect(parcel.length, "a parcel").toBeGreaterThan(0);
      const box = bounds(parcel);
      const top = box.max[1];
      const inside = (b: { min: V; max: V }) => b.min[0] >= box.min[0] && b.max[0] <= box.max[0] && b.min[2] >= box.min[2] && b.max[2] <= box.max[2];
      // The hanger: a part whose foot is on the parcel's top, within its footprint, up from there.
      const hangers = rest.filter((tris) => {
        const b = bounds(tris);
        return Math.abs(b.min[1] - top) < GAP && inside(b) && b.max[1] > top + GAP;
      });
      expect(hangers.length, "a hanger on the parcel").toBe(1);
      const hanger = hangers[0]!;
      const h = bounds(hanger);
      const hull = rest.filter((tris) => tris !== hanger).flat();
      // Under its middle, its corners and the middles of its sides (a millimetre in), the hull's underside.
      const xs = [h.min[0] + 1e-3, (h.min[0] + h.max[0]) / 2, h.max[0] - 1e-3];
      const zs = [h.min[2] + 1e-3, (h.min[2] + h.max[2]) / 2, h.max[2] - 1e-3];
      const under = xs.flatMap((x) => zs.map((z) => top + Math.min(...hull.map((tri) => upHit([x, top, z], tri)))));
      const highest = Math.max(...under);
      const where = `hanger ${h.min[1].toFixed(3)}..${h.max[1].toFixed(3)} at x ${((h.min[0] + h.max[0]) / 2).toFixed(2)}, z ${((h.min[2] + h.max[2]) / 2).toFixed(2)}, hull ${under.map((y) => y.toFixed(3)).join(" ")}`;
      expect(highest - h.max[1], `${where}: a gap between its top and the hull`).toBeLessThanOrEqual(GAP);
      expect(h.max[1] - highest, `${where}: its top sunk into the hull`).toBeLessThanOrEqual(SUNK);
    });
  }
});
