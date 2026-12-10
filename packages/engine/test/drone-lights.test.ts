// @ts-expect-error The engine is typed for the browser; the test reads the kit off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit, swatchUv } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { DRONE_KINDS } from "../src/renderer/drones/drone-flight";
import type { DroneLane, DroneWorld } from "../src/renderer/drones/drone-lanes";
import { type DroneFlash, flashLit } from "../src/renderer/drones/drone-lenses";
import { boxDrone, droneTemplates, propsDrone } from "../src/renderer/drones/drone-models";
import { DroneViews } from "../src/renderer/drones/drone-views";
import { patrolTemplates } from "../src/renderer/drones/patrol-models";

/*
 * G-1155 (the user's report of 6.12): a drone's lights are part of its body, not blocks hung beside it, and its
 * anti-collision lights flash. Every light (a lens, or a strip on a screen) stands on its part of the airframe, nothing
 * of the airframe over it; the navigation lights are red on the left, green on the right and steady; the white strobes
 * flash 40 to 100 times a minute on the game's clock (aviation's convention, FAA AC 20-30, EASA CS-23). G-1176: as an
 * aircraft's anti-collision beacons (14 CFR 25.1401: seen above and below), a drone has a strobe on its top as well as
 * under it, so the player on a roof, over the drone, sees it.
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const data = parseCityKit(file("city-kit.glb"));
const props = mergeCityProps(parseCityProps(file("city-props.glb")), parseCityProps(file("drone-props.glb")));

/** The lights' swatches: what glows on a drone. */
const LIGHTS = ["neon-red", "neon-blue", "neon-green", "neon-amber", "neon-pink", "neon-cyan", "neon-violet", "win-white"];
/** A light's foot no further from the airframe than this (m), and this much room out from its lens (m). */
const FOOT = 0.03;
const CLEAR = 0.1;
/**
 * What glows of a light, across (m): every lens 8 cm or more (at 30 m over the street a few pixels, G-1155 round 2: a
 * strobe's dome of 2 cm in its 5 cm lamp was less than one), the belly light, what the street sees of a drone, 15 cm.
 */
const GLOW = 0.08;
const BELLY = 0.15;
/** A light this many times longer than wide is a strip, read by its length. */
const STRIP = 3;

interface T {
  readonly positions: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint32Array;
  readonly vertexCount: number;
  readonly beam?: number;
  readonly flashes?: readonly DroneFlash[];
}
type V = readonly [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (a: V, d: V, t: number): V => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];

/** The distance from a point to a triangle (Ericson, Real-Time Collision Detection 5.1.5). */
const toTriangle = (p: V, a: V, b: V, c: V): number => {
  const at = (q: V) => Math.hypot(...sub(p, q));
  const [ab, ac, ap] = [sub(b, a), sub(c, a), sub(p, a)];
  const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
  if (d1 <= 0 && d2 <= 0) return at(a);
  const bp = sub(p, b);
  const [d3, d4] = [dot(ab, bp), dot(ac, bp)];
  if (d3 >= 0 && d4 <= d3) return at(b);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(along(a, ab, d1 / (d1 - d3)));
  const cp = sub(p, c);
  const [d5, d6] = [dot(ab, cp), dot(ac, cp)];
  if (d6 >= 0 && d5 <= d6) return at(c);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(along(a, ac, d2 / (d2 - d6)));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return at(along(b, sub(c, b), (d4 - d3) / (d4 - d3 + (d5 - d6))));
  const den = 1 / (va + vb + vc);
  return at(along(along(a, ab, vb * den), ac, vc * den));
};

/** The nearest hit of a ray on a triangle (Möller-Trumbore), Infinity for none. */
const rayHit = (o: V, d: V, a: V, b: V, c: V): number => {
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

interface Light {
  readonly swatch: string;
  /** The lamp's vertices (its lens and the housing round it), and those that glow. */
  readonly verts: readonly number[];
  readonly lit: readonly number[];
  readonly min: V;
  readonly max: V;
}

/**
 * The template's lights (its triangles on a light's swatch, one light per run of triangles sharing corners, with the
 * housing that shares corners with them) and the airframe's triangles: those among the model's own `own` vertices.
 */
const split = (t: T, own = Infinity): { lights: Light[]; frame: [V, V, V][] } => {
  const p = (v: number): V => [t.positions[v * 3]!, t.positions[v * 3 + 1]!, t.positions[v * 3 + 2]!];
  const uv = LIGHTS.map((s) => [s, swatchUv(data, s)] as const);
  const swatchOf = (v: number) => uv.find(([, w]) => Math.abs(t.uvs[v * 2]! - w[0]) < 1e-4 && Math.abs(t.uvs[v * 2 + 1]! - w[1]) < 1e-4)?.[0] ?? null;
  const end = t.beam ?? t.vertexCount;
  const frame: [V, V, V][] = [];
  const parent = new Map<string, string>();
  const find = (k: string): string => (parent.get(k) === k ? k : find(parent.get(k)!));
  const tris: { key: string; tri: number[]; s: string | null }[] = [];
  for (let i = 0; i < t.indices.length; i += 3) {
    const tri = [t.indices[i]!, t.indices[i + 1]!, t.indices[i + 2]!];
    if (tri.some((v) => v >= end)) continue;
    const s = swatchOf(tri[0]!);
    // The airframe is the model's own: a lens's housing (past its vertices) is the lamp's, it holds nothing up.
    if (!s && tri.every((v) => v < own)) {
      frame.push([p(tri[0]!), p(tri[1]!), p(tri[2]!)]);
      continue;
    }
    const keys = tri.map((v) => p(v).map((x) => Math.round(x * 1e4)).join(","));
    for (const k of keys) if (!parent.has(k)) parent.set(k, k);
    for (const k of keys.slice(1)) parent.set(find(k), find(keys[0]!));
    tris.push({ key: keys[0]!, tri, s });
  }
  const groups = new Map<string, { s: string | null; verts: Set<number>; lit: Set<number> }>();
  for (const { key, tri, s } of tris) {
    const g = groups.get(find(key)) ?? { s: null, verts: new Set<number>(), lit: new Set<number>() };
    g.s = g.s ?? s;
    for (const v of tri) g.verts.add(v);
    if (s) for (const v of tri) g.lit.add(v);
    groups.set(find(key), g);
  }
  const lights = [...groups.values()].flatMap(({ s, verts, lit }) => {
    const vs = [...verts];
    const min = [0, 1, 2].map((a) => Math.min(...vs.map((v) => t.positions[v * 3 + a]!))) as unknown as V;
    const max = [0, 1, 2].map((a) => Math.max(...vs.map((v) => t.positions[v * 3 + a]!))) as unknown as V;
    return s ? [{ swatch: s, verts: vs, lit: [...lit], min, max }] : [];
  });
  return { lights, frame };
};

/**
 * How far a light's foot is off the airframe, the room out from its other end, and whether it shows: some ray out of
 * that end (straight out or 45 degrees off it) leaves the airframe, not a light buried in a box. Its foot: of the six
 * ends of its box, those that are a face (three points apart or more: a box's face, a lens's ring, not a dome's
 * crown), the one whose middle is nearest the airframe; out is from there to the opposite end. `glow`: how wide what
 * glows of it is across `out`, the narrower way.
 */
const seat = (t: T, l: Light, frame: readonly [V, V, V][]): { foot: number; room: number; shows: boolean; out: V; glow: number } => {
  const p = (v: number): V => [t.positions[v * 3]!, t.positions[v * 3 + 1]!, t.positions[v * 3 + 2]!];
  const near = (q: V) => Math.min(...frame.map(([a, b, c]) => toTriangle(q, a, b, c)));
  const ends = [0, 1, 2].flatMap((axis) =>
    [l.min[axis]!, l.max[axis]!].map((end, k) => {
      const pts = l.verts.filter((v) => Math.abs(p(v)[axis]! - end) < 2e-4).map(p);
      const apart = new Set(pts.map((q) => q.map((x) => Math.round(x * 1e4)).join(","))).size;
      const mid = pts.reduce<V>((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length, a[2] + q[2] / pts.length], [0, 0, 0]);
      return { axis, k, pts, middle: apart >= 3 ? near(mid) : Infinity };
    }),
  );
  // The face whose middle is nearest the airframe: a strip through a screen stands on the screen, not on its ends.
  const foot = ends.reduce((a, b) => (b.middle < a.middle ? b : a));
  const top = ends.find((e) => e.axis === foot.axis && e.k !== foot.k)!;
  const out = [0, 0, 0] as [number, number, number];
  out[foot.axis] = foot.k === 0 ? 1 : -1;
  const n = top.pts.length;
  const centre = top.pts.reduce<V>((a, q) => [a[0] + q[0] / n, a[1] + q[1] / n, a[2] + q[2] / n], [0, 0, 0]);
  const hit = (d: V) => Math.min(...frame.map(([a, b, c]) => rayHit(centre, d, a, b, c)));
  const room = hit(out);
  // A point of the foot is on the airframe when near it, or sunk: the surface between it and the lens (a lamp's flat
  // foot under a curved keel); a foot in the air has nothing between.
  const depth = l.max[foot.axis]! - l.min[foot.axis]!;
  const sunk = (q: V) => Math.min(...frame.map(([a, b, c]) => rayHit(q, out, a, b, c))) < depth;
  const worst = Math.max(...foot.pts.map((q) => (sunk(q) ? 0 : near(q))));
  const off = [1, 2].flatMap((s) => [1, -1].map((sg): V => {
    const d = [...out] as [number, number, number];
    d[(foot.axis + s) % 3] = sg;
    return [d[0] / Math.SQRT2, d[1] / Math.SQRT2, d[2] / Math.SQRT2];
  }));
  const across = [1, 2].map((s) => {
    const a = (foot.axis + s) % 3;
    const xs = l.lit.map((v) => t.positions[v * 3 + a]!);
    return Math.max(...xs) - Math.min(...xs);
  });
  return { foot: worst, room, shows: [out, ...off].some((d) => hit(d) === Infinity), out, glow: Math.min(...across) };
};

/** Each kind near (from the props and without them) and far, the low patrol's near and far, with the model's own vertices (the rest are lenses). */
const cases = (): [string, T, number][] => {
  const withFile = droneTemplates(data, props);
  const without = droneTemplates(data, null);
  const patrol = patrolTemplates(data, props);
  return [
    ...DRONE_KINDS.flatMap((k): [string, T, number][] => [
      [`${k} near`, withFile[k].near, propsDrone(data, props, k)!.vertexCount],
      [`${k} far`, withFile[k].far, Infinity],
      [`${k} near without the props`, without[k].near, boxDrone(data, k).vertexCount],
    ]),
    ["low patrol near", patrol.near, propsDrone(data, props, "patrol")!.vertexCount],
    ["low patrol far", patrol.far, Infinity],
  ];
};

describe("a drone's lights in its body (G-1155)", () => {
  for (const [name, t, own] of cases()) {
    it(`seats every light of the ${name} on the airframe, nothing over its lens`, () => {
      const { lights, frame } = split(t, own);
      expect(lights.length).toBeGreaterThanOrEqual(5);
      // The low patrol is the patrol drone at PATROL_SCALE: its tolerances shrink with it.
      const k = name.startsWith("low patrol") ? 0.6 : 1;
      for (const l of lights) {
        const { foot, room, shows } = seat(t, l, frame);
        const where = `${l.swatch} at ${l.min.map((x, a) => ((x + l.max[a]!) / 2).toFixed(2)).join(",")}`;
        expect(foot, `${where}: foot off the airframe`).toBeLessThan(FOOT * k);
        expect(room, `${where}: airframe over the lens`).toBeGreaterThan(CLEAR * k);
        expect(shows, `${where}: buried in the airframe`).toBe(true);
      }
    });

    it(`lights the ${name} large enough to read from the street: every lens 8 cm, the belly light 15 cm, a strobe under it`, () => {
      const { lights, frame } = split(t, own);
      const k = name.startsWith("low patrol") ? 0.6 : 1;
      const seats = lights.map((l) => ({ l, ...seat(t, l, frame) }));
      for (const { l, glow } of seats) {
        const where = `${l.swatch} at ${l.min.map((x, a) => ((x + l.max[a]!) / 2).toFixed(2)).join(",")}`;
        // To a millimetre: the courier's stripes are 8 cm tall.
        expect(glow, where).toBeGreaterThan((GLOW - 1e-3) * k);
      }
      const down = seats.filter(({ out }) => out[1] === -1);
      expect(Math.max(...down.filter(({ l }) => l.swatch !== "win-white").map(({ glow }) => glow)), "the belly light").toBeGreaterThan(BELLY * k);
      expect(down.filter(({ l }) => l.swatch === "win-white").length, "a strobe under the hull").toBeGreaterThanOrEqual(1);
    });

    it(`gives the ${name} a light seen from above: a white beacon on its top, its lens looking up, nothing over it, flashing (G-1176)`, () => {
      const { lights, frame } = split(t, own);
      const flashes = t.flashes ?? [];
      const up = lights
        .filter((l) => l.swatch === "win-white")
        .map((l) => ({ l, ...seat(t, l, frame) }))
        .filter(({ out, room }) => out[1] === 1 && room === Infinity);
      expect(up.length, "a beacon looking up, open to the sky").toBeGreaterThanOrEqual(1);
      for (const { l } of up) expect(l.verts.some((v) => flashes.some((f) => v >= f.from && v < f.to)), "the beacon flashes").toBe(true);
    });

    it(`puts the ${name}'s navigation lights red on the left (-x) and green on the right, steady, and flashes its white strobes`, () => {
      const { lights } = split(t, own);
      const mid = (l: Light) => (l.min[0] + l.max[0]) / 2;
      const nav = (s: string) => lights.filter((l) => l.swatch === s && Math.abs(mid(l)) > 0.6);
      expect(nav("neon-red").map((l) => Math.sign(mid(l))), "red").toEqual([-1]);
      expect(nav("neon-green").map((l) => Math.sign(mid(l))), "green").toEqual([1]);
      const strobes = lights.filter((l) => l.swatch === "win-white");
      expect(strobes.length, "strobes").toBeGreaterThanOrEqual(1);
      const flashes = t.flashes ?? [];
      const flashing = (l: Light) => l.verts.some((v) => flashes.some((f) => v >= f.from && v < f.to));
      for (const l of strobes) expect(flashing(l), "strobe flashes").toBe(true);
      for (const l of [...nav("neon-red"), ...nav("neon-green")]) expect(flashing(l), `${l.swatch} steady`).toBe(false);
    });
  }
});

/** A straight lane along +x from (0, 0), 200 m, its level 30 m (as `drone-flight.test.ts`). */
const LANE: DroneLane = { points: Array.from({ length: 51 }, (_, i) => ({ x: i * 4, z: 0 })), levels: Array.from({ length: 51 }, () => 30), length: 200, seed: 7 };

describe("the drones' strobes on the game's clock (G-1155)", () => {
  it("flashes each strobe 40 to 100 times a minute, briefly, the same at the same time", () => {
    for (const [name, t, own] of cases()) {
      const strobes = split(t, own).lights.filter((l) => l.swatch === "win-white");
      const flashes = (t.flashes ?? []).filter((f) => strobes.some((l) => l.verts.includes(f.from)));
      expect(flashes.length, name).toBeGreaterThanOrEqual(1);
      for (const f of flashes) {
        // A minute of the game at 120 steps a second, from another beat per drone.
        for (const beat of [0, 0.37]) {
          let on = 0;
          let rises = 0;
          let was = flashLit(f, -1 / 120, beat);
          for (let k = 0; k < 120 * 60; k++) {
            const lit = flashLit(f, k / 120, beat);
            expect(flashLit(f, k / 120, beat)).toBe(lit);
            if (lit && !was) rises++;
            if (lit) on++;
            was = lit;
          }
          expect(rises, name).toBeGreaterThanOrEqual(40);
          expect(rises, name).toBeLessThanOrEqual(100);
          // A flash, not a blink: lit for well under half the time.
          expect(on / (120 * 60), name).toBeLessThan(0.3);
        }
      }
    }
  });

  /** The drone views over one lane, the eye beside it; `folded()` counts the vertices folded onto the one before (unlit). */
  const views = (eye = { x: 100, y: 2, z: 30 }) => {
    const scene = new Scene(new NullEngine());
    const kit = new CityKit(scene, new ToonMaterials(scene), null, data, { labels: false });
    const world: DroneWorld = { axes: [], roads: [], buildings: [], groundAt: () => 0 };
    const v = new DroneViews({ scene, kit: () => kit, props: () => props, world: () => world, eye: () => eye, quality: "high", plan: () => [LANE] });
    const mesh = () => scene.meshes.find((m) => m.name === "drones")!;
    const folded = (): number => {
      const pos = mesh().getVerticesData(VertexBuffer.PositionKind)!;
      let n = 0;
      for (let i = 3; i < pos.length; i += 3) if (pos[i] === pos[i - 3] && pos[i + 1] === pos[i - 2] && pos[i + 2] === pos[i - 1]) n++;
      return n;
    };
    /** The drawn mesh as a template: what `split` reads. */
    const drawn = (): T => {
      const m = mesh();
      const positions = Float32Array.from(m.getVerticesData(VertexBuffer.PositionKind)!);
      return { positions, uvs: Float32Array.from(m.getVerticesData(VertexBuffer.UVKind)!), indices: Uint32Array.from(m.getIndices()!), vertexCount: positions.length / 3 };
    };
    return { v, folded, drawn };
  };

  it("keeps every lamp a light point seen from the street, 4 milliradians across or more out to 65 m", () => {
    // The eye on the ground 30 m under the lane, 25 m off it: the drones 39 m away and more.
    const eye = { x: 100, y: 0, z: 25 };
    const { v, drawn } = views(eye);
    for (let f = 0; f < 10; f++) v.update(1 / 30, false);
    const t = drawn();
    let seen = 0;
    for (const l of split(t).lights) {
      const xs = [0, 1, 2].map((a) => l.lit.map((k) => t.positions[k * 3 + a]!));
      const [, mid, high] = xs.map((x) => Math.max(...x) - Math.min(...x)).sort((a, b) => a - b);
      // Unlit (folded to a point) or a strip (read by its length): not a lamp to see.
      if (high! < 1e-6 || high! > STRIP * mid!) continue;
      const at = xs.map((x) => x.reduce((a, b) => a + b, 0) / x.length);
      const dist = Math.hypot(at[0]! - eye.x, at[1]! - eye.y, at[2]! - eye.z);
      if (dist > 65) continue;
      seen++;
      expect(mid! / dist, `${l.swatch} ${dist.toFixed(0)} m away`).toBeGreaterThanOrEqual(0.004);
    }
    expect(seen, "lamps in sight").toBeGreaterThanOrEqual(5);
  });

  it("turns the canyon drones' strobes on and off as the game's time runs, held in the reference still, the same on every run", () => {
    const runs = [views(), views()].map(({ v, folded }) => {
      const seen: number[] = [];
      // 3 s of the game at 30 frames a second.
      for (let f = 0; f < 90; f++) {
        v.update(1 / 30, false);
        seen.push(folded());
      }
      const held = folded();
      for (let f = 0; f < 30; f++) v.update(1 / 30, true);
      expect(folded(), "held in the still").toBe(held);
      return seen;
    });
    expect(runs[0]).toEqual(runs[1]);
    expect(new Set(runs[0]).size, "lit and unlit frames").toBeGreaterThan(1);
  });
});
