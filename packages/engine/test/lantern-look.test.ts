import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { DUSK, DUSK_LOOK } from "../src/npr/dusk-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { lineBoxes, patrolWorldOf } from "../src/renderer/drones/patrol-world";
import { LANTERN_DROP, type Span, cablePoint, findSpans, planNearCanyon, spanCables, spanLanterns } from "../src/renderer/mapcity/canyon-plan";
import { CellBuilder, type CellBuilderDeps } from "../src/renderer/mapcity/cell-builder";
import { LANTERN_GLOW, lanternBody, lanternGlass } from "../src/renderer/mapcity/lantern";
import { LANTERN, LANTERN_COLORS, STREET_CABLES, cablesIn, lanternSpots, streetLanterns } from "../src/renderer/mapcity/lantern-lines";
import { MapCells } from "../src/renderer/mapcity/map-cells";
import { MAP_SIGNS_FRAGMENT, MAP_SIGNS_VERTEX } from "../src/renderer/mapcity/map-signs";
import { onStretch } from "../src/renderer/mapcity/neon-curtain";
import { LANTERN_SEED, MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { planLanternBodies, planLanternGlass } from "../src/renderer/mapcity/street-lanterns";
import { MeshSink, type Vec, hexColor } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { type Value, glslProgram } from "./glsl-functions";

/** The lantern of the full look (ADR-0143 P3b-3): its body, its glass as the sign shader draws it, and the cell that hangs it. */

const AT: Vec = { x: 10, y: 6, z: -4 };
const RED = LANTERN_COLORS[3];
const vec = (a: readonly number[], v: number): [number, number, number] => [a[v * 3]!, a[v * 3 + 1]!, a[v * 3 + 2]!];
const glass = (lite: boolean): MeshSink => { const s = new MeshSink(); lanternGlass(s, AT, RED, lite); return s; };

/** Every corner of a sign mesh as the vertex stage puts it out. */
const stage = (s: MeshSink, eye: readonly number[]) => {
  const program = glslProgram(MAP_SIGNS_VERTEX);
  return Array.from({ length: s.vertexCount }, (_, v) => {
    const { out } = program.call("main", [], {
      position: vec(s.positions, v), normal: vec(s.normals, v), color: [1, 1, 1, 1], uv: [s.uvs[v * 2]!, s.uvs[v * 2 + 1]!], uv2: [s.uvs2[v * 2]!, s.uvs2[v * 2 + 1]!], uv3: [0, 0], cameraPosition: [...eye], viewProjection: 1,
      gl_Position: [0, 0, 0, 0], vUV: [0, 0], vColor: [0, 0, 0, 0], vMeta: [0, 0], vWorld: [0, 0, 0], vFacing: 0, vRod: 0, vAcross: 0, vPane: 0, vSwell: 1, vWater: [0, 0],
    });
    return { at: (out["gl_Position"] as number[]).slice(0, 3) as [number, number, number], pane: out["vPane"] as number, swell: out["vSwell"] as number, rod: out["vRod"] as number };
  });
};
/** A point of a pane as the fragment stage lights it. */
const light = (uv: readonly number[], over: Record<string, Value> = {}, defines: readonly string[] = [DUSK]) => (glslProgram(MAP_SIGNS_FRAGMENT, defines, { texture2D: () => [0, 0, 0, 0] }).call("main", [], {
  vUV: [...uv], vColor: [...hexColor(RED).slice(0, 3), LANTERN_GLOW], vMeta: [LANTERN_SEED.pane, 3], vWorld: [0, 5, 0], vFacing: 1, vRod: 0, vAcross: 0, vPane: 0.001, vSwell: 1, vWater: [0, 0], cameraPosition: [0, 1.6, 3], time: 0, intensity: 1, fogDensity: 0, reduce: 1, atlas: 0, names: 0, ads: 0, glyphs: 0,
  gl_FragColor: [0, 0, 0, 0], neonA: [1, 0.31, 0.66], neonB: [0.63, 0.42, 1], neonShare: DUSK_LOOK.neon.share, neonGain: DUSK_LOOK.neon.gain, ...over,
}).out["gl_FragColor"] as number[]).slice(0, 3);
const sum = (c: readonly number[]): number => c.reduce((s, x) => s + x, 0);

describe("a lantern of the full look (ADR-0143 P3b-3)", () => {
  it("is a dark body in its colour under a cap, hung by a thread from the cable", () => {
    const s = new MeshSink();
    lanternBody(s, AT, RED);
    expect(s.vertexCount).toBe(4 * (5 + 6 + 2));
    const ys = Array.from({ length: s.vertexCount }, (_, v) => vec(s.positions, v)[1] - AT.y);
    expect(Math.min(...ys)).toBeCloseTo(-LANTERN.high / 2, 9);
    expect(Math.max(...ys)).toBeCloseTo(LANTERN.hang, 9);
    // The body's paint a third of its colour, painted and not lit.
    expect(s.colors.slice(0, 4).map((x, k) => x / [...hexColor(RED).slice(0, 3), 1][k]!)).toEqual([0.35, 0.35, 0.35, 1].map((x) => expect.closeTo(x, 9)));
    // Its faces have one normal, so that the ink draws no line over the glass where they meet.
    expect(new Set(Array.from({ length: 20 }, (_, v) => vec(s.normals, v).join()))).toEqual(new Set(["0,-1,0"]));
    // The cap reaches over it by an eighth, and is three centimetres thick.
    const caps = Array.from({ length: 24 }, (_, i) => vec(s.positions, 20 + i));
    const wide = Math.max(...caps.map((p) => Math.hypot(p[0] - AT.x, p[2] - AT.z))) * Math.SQRT2;
    expect(wide / LANTERN.wide).toBeCloseTo(1.13, 9);
    expect(Math.max(...caps.map((p) => p[1])) - Math.min(...caps.map((p) => p[1]))).toBeCloseTo(0.03, 9);
    // The body is square to its cap: they have turned together.
    const turn = (p: readonly number[]) => ((Math.atan2(p[2]! - AT.z, p[0]! - AT.x) * 180) / Math.PI + 720) % 90;
    expect(Math.abs(turn(vec(s.positions, 0)) - turn(caps[0]!))).toBeLessThan(1e-6);
    // Hung short, straight under the cable, it needs no thread.
    const short = new MeshSink();
    lanternBody(short, AT, RED, LANTERN.high / 2 + 0.02);
    expect(short.vertexCount).toBe(4 * (5 + 6));
    for (const [over, faces] of [[0.029, 11], [0.031, 13]] as const) {
      const b = new MeshSink();
      lanternBody(b, AT, RED, LANTERN.high / 2 + over);
      expect(b.vertexCount, `${over}`).toBe(4 * faces);
    }
    // The thread is 16 mm wide and seen from either end of the street.
    expect([44, 48].map((v) => vec(s.normals, v)[0])).toEqual([1, -1]);
    const thread = Array.from({ length: 4 }, (_, i) => vec(s.positions, 44 + i)[2]);
    expect(Math.max(...thread) - Math.min(...thread)).toBeCloseTo(0.016, 9);
    // They do not all hang alike, and none turns past 46 degrees.
    const yaws = streetLanterns().map(({ at }) => { const b = new MeshSink(); lanternBody(b, at, RED); const [p, q] = [vec(b.positions, 0), vec(b.positions, 1)]; return Math.atan2(p[0] - q[0], q[2] - p[2]); });
    expect(Math.min(...yaws)).toBeLessThan(0.05);
    expect(Math.max(...yaws)).toBeGreaterThan(0.75);
    expect(Math.max(...yaws)).toBeLessThan(0.8);
  });

  it("has five panes of glass a hair before the body, one quad on a phone turned to the eye", () => {
    const s = glass(false);
    expect([s.vertexCount, glass(true).vertexCount]).toEqual([20, 4]);
    expect(new Set(s.uvs2.filter((_, i) => i % 2 === 1))).toEqual(new Set([MAP_SIGN_KIND.tube]));
    const eye = [AT.x + 3, AT.y - 1, AT.z];
    stage(s, eye).forEach((c, v) => {
      // Towards the eye by a hair, so that it grows no wider and two panes meet at a corner.
      const p = vec(s.positions, v);
      const far = Math.hypot(...p.map((x, k) => eye[k]! - x));
      c.at.forEach((x, k) => expect(x).toBeCloseTo(p[k]! + ((eye[k]! - p[k]!) / far) * (0.004 + 0.0015 * far), 6));
      expect([c.swell, c.rod]).toEqual([1, 0]);
    });
    // The phone's quad stands upright across the line of sight, as large as the lantern, whichever way it is seen, its front to the eye.
    for (const turn of [0, 1, 2.5, 4]) {
      const flat = glass(true);
      const from = [AT.x + Math.cos(turn) * 5, AT.y - 2, AT.z + Math.sin(turn) * 5];
      const c = stage(flat, from).map((x) => x.at);
      const mid = [0, 1, 2].map((k) => c.reduce((m, p) => m + p[k]! / 4, 0));
      mid.forEach((x, k) => expect(x).toBeCloseTo([AT.x, AT.y, AT.z][k]!, 5));
      expect(Math.hypot(c[1]![0] - c[0]![0], c[1]![2] - c[0]![2])).toBeCloseTo(LANTERN.wide, 5);
      expect(c[2]![1] - c[1]![1]).toBeCloseTo(LANTERN.high, 5);
      expect((c[1]![0] - c[0]![0]) * Math.cos(turn) + (c[1]![2] - c[0]![2]) * Math.sin(turn)).toBeCloseTo(0, 3);
      // Wound as `MeshSink.quad` winds a face towards its normal: seen from the front, clockwise.
      const [a, b, d] = [0, 1, 2].map((i) => c[flat.indices[i]!]!) as unknown as [number[], number[], number[]];
      const [e, f] = [b.map((x, k) => x - a[k]!), d.map((x, k) => x - a[k]!)];
      const cross = [e[1]! * f[2]! - e[2]! * f[1]!, 0, e[0]! * f[1]! - e[1]! * f[0]!];
      expect(cross[0]! * Math.cos(turn) + cross[2]! * Math.sin(turn), `${turn}`).toBeLessThan(0);
    }
  });

  it("is two pixels wide from afar, larger about its own middle and as much dimmer, one even light on every pane", () => {
    const s = glass(false);
    const share = (dist: number) => (dist * 0.0014) / 0.23;
    for (const [dist, swell] of [[60, 1], [81, 1], [120, 240 * 0.0014 / 0.23], [200, 400 * 0.0014 / 0.23]] as const) {
      const out = stage(s, [AT.x + dist * 0.6, AT.y, AT.z + dist * 0.8]);
      expect(out[0]!.pane, `${dist}`).toBeCloseTo(share(dist), 3);
      out.forEach((c) => expect(c.swell, `${dist}`).toBeCloseTo(swell, 2));
      const from = [dist * 0.6, 0, dist * 0.8].map((x) => (x / dist) * (0.004 + dist * 0.0015));
      out.slice(0, 16).forEach((c, v) => {
        const p = vec(s.positions, v);
        const at = [AT.x, AT.y, AT.z];
        c.at.forEach((x, k) => expect(x - at[k]! - from[k]!, `${dist} ${v}`).toBeCloseTo((p[k]! - at[k]!) * c.swell, 2));
      });
      // Its foot goes straight down with them.
      expect(out[16]!.at[1]! - AT.y).toBeCloseTo((-LANTERN.high / 2) * out[16]!.swell, 2);
    }
    const heart = [0.5, 0.45];
    expect(sum(light(heart, { vSwell: 2 }, [])) / sum(light(heart, {}, []))).toBeCloseTo(0.25, 2);
    // A frame at 6% of the pane stands sharp close by; from 35 m there is none, nor a heart: one light all over the pane.
    const rim = (px: number) => [0.03, 0.08, 0.15].map((x) => sum(light([x, 0.5], { vPane: px })) / sum(light([0.5, 0.5], { vPane: px })));
    expect(rim(0.001)[0]).toBeLessThan(0.15);
    expect(rim(0.001)[2]).toBeGreaterThan(0.6);
    for (const x of rim(0.22)) expect(x).toBeCloseTo(1, 6);
  });

  it("is a frame of four dark sides round a pale heart, its own colour at its top and its foot, no brighter than the screen", () => {
    const [mid, top, foot] = [[0.5, 0.45], [0.5, 0.88], [0.5, 0.12]].map((uv) => light(uv));
    const red = hexColor(RED);
    // The frame: an eighth of its colour, its own light.
    for (const uv of [[0.04, 0.5], [0.96, 0.5], [0.5, 0.04], [0.5, 0.96]]) light(uv).forEach((v, k) => expect(v / red[k]!, `${uv}`).toBeCloseTo(0.12, 3));
    for (const uv of [[0.11, 0.5], [0.89, 0.5], [0.5, 0.11], [0.5, 0.89]]) expect(sum(light(uv)), `${uv}`).toBeGreaterThan(0.3);
    // The heart: a fifth of the way from vermilion to cream, or it would go coral; the rest its colour, less bright.
    expect(mid![1]! / mid![0]!).toBeGreaterThan(0.36);
    expect(mid![1]! / mid![0]!).toBeLessThan(0.48);
    for (const c of [top!, foot!]) {
      expect(c[1]! / c[0]!).toBeLessThan(red[1]! / red[0]! + 0.2);
      expect(sum(c)).toBeLessThan(sum(mid!) * 0.75);
      expect(sum(c)).toBeGreaterThan(sum(mid!) * 0.2);
    }
    // The night's gain takes it to its full strength and no further.
    expect(sum(mid!) / sum(light([0.5, 0.45], { neonGain: 1 }))).toBeCloseTo(1 / 0.92, 3);
    expect(sum(light([0.5, 0.45], { neonGain: 3 }))).toBeCloseTo(sum(mid!), 6);
    // The district's neon leaves its colour alone: amber stays amber by the violet clinic.
    expect(light([0.5, 0.88], {}, [])).toEqual(light([0.5, 0.88], { neonGain: 1 }, [DUSK]));
    // It flickers by an eighth at most, and not at all with flashes reduced.
    const beat = (reduce: number) => Array.from({ length: 40 }, (_, i) => sum(light([0.5, 0.88], { time: i * 0.2, reduce, neonGain: 1, vColor: [...red.slice(0, 3), 0.9] })));
    expect(Math.min(...beat(0)) / Math.max(...beat(0))).toBeCloseTo(0.84, 1);
    expect(new Set(beat(1)).size).toBe(1);
  });

  it("is out by day: glass of its own colour alone, half of its light at night", () => {
    const day = { intensity: 0.45, neonGain: 1 };
    const [noon, night] = [light([0.5, 0.45], day), light([0.5, 0.45])];
    const red = hexColor(RED);
    expect(noon[1]! / noon[0]!).toBeCloseTo(red[1]! / red[0]!, 6);
    expect(sum(noon)).toBeLessThan(sum(night) * 0.25);
    expect(sum(noon)).toBeGreaterThan(sum(night) * 0.03);
    expect(sum(light([0.5, 0.45], { ...day, intensity: 0.75 }))).toBeGreaterThan(sum(noon) * 2);
  });

  it("changes no other tube: a seed on either side of its own stays where it is built and burns as it did", () => {
    for (const seed of [LANTERN_SEED.pane - 1, LANTERN_SEED.flat + 1]) {
      const s = glass(false);
      for (let v = 0; v < s.vertexCount; v++) s.uvs2[v * 2] = seed;
      stage(s, [AT.x + 200, AT.y, AT.z]).forEach((c, v) => { expect(c.at).toEqual(vec(s.positions, v)); expect(c.pane).toBe(0); });
    }
    const s = glass(false);
    for (let v = 0; v < s.vertexCount; v++) s.uvs2[v * 2 + 1] = MAP_SIGN_KIND.blade;
    expect(stage(s, [AT.x + 200, AT.y, AT.z]).every((c) => c.pane === 0)).toBe(true);
  });
});

describe("the lanterns in the game's cells (ADR-0143 P3b-3)", () => {
  const { entries } = clinicCell();
  const ground = entries.drawnGround;
  const build = (facades: boolean, lite: boolean) => {
    const scene = new Scene(new NullEngine());
    const builder = new CellBuilder({
      scene, entries, shadow: null, lite, materials: new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, facades }),
      signs: { material: null, slotFor: () => null, release: () => {} }, water: { material: null }, siteTexts: () => ({}), fara: () => ({ lit: false, kagami: false, vigil: false }), allowsName: () => false,
    } as unknown as CellBuilderDeps);
    const cell = new MapCells(entries).cellOf("2:-1");
    for (const [id, b] of entries.buildings) if (b.cell === cell.key && b.ring.every((p) => p.x > 256 && p.x < 384 && p.z > -128 && p.z < 0)) cell.buildings.add(id);
    builder.cell(cell);
    builder.near(cell, null, () => []);
    return cell;
  };
  const corners = (mesh: { getVerticesData(kind: string): ArrayLike<number> | null } | null) => {
    const p = mesh!.getVerticesData("position")!;
    return new Set(Array.from({ length: p.length / 3 }, (_, v) => [0, 1, 2].map((k) => Math.fround(p[v * 3 + k]!)).join()));
  };
  const missing = (s: MeshSink, has: ReadonlySet<string>) => Array.from({ length: s.vertexCount }, (_, v) => vec(s.positions, v).map(Math.fround).join()).filter((x) => !has.has(x)).length;
  const planned = (spans: readonly Span[], lite: boolean, bounds: Parameters<typeof cablesIn>[0]) => {
    const [near, signs] = [new MeshSink(), new MeshSink()];
    planLanternBodies(near, spans, bounds, lite, ground);
    planLanternGlass(signs, spans, bounds, lite, ground);
    return { near, signs };
  };

  it("hang with the parameter alone, in the meshes the cell has: cables and bodies near, glass among the signs, chance's cables off the stretch", { timeout: 20_000 }, () => {
    const [full, today] = [build(true, false), build(false, false)];
    const { near, signs } = planned(full.spans, false, full.bounds);
    expect([missing(near, corners(full.near)), missing(signs, corners(full.signs))]).toEqual([0, 0]);
    expect(missing(signs, corners(today.signs))).toBe(signs.vertexCount);
    expect(full.spans.filter((s) => s.cableless).length).toBeGreaterThan(5);
    for (const s of full.spans) expect(s.cableless ?? false).toBe(onStretch(s));
    expect(today.spans.some((s) => s.cableless)).toBe(false);
    // Today's cell has chance's cables with their boxes, corner for corner; the full look's none of those boxes.
    const old = new MeshSink();
    planNearCanyon(old, today.spans, false, ground);
    expect(missing(old, corners(today.near))).toBe(0);
    const bare = new MeshSink();
    planNearCanyon(bare, full.spans, false, ground, true);
    expect(missing(bare, corners(full.near))).toBe(0);
    const boxed = new MeshSink();
    planNearCanyon(boxed, full.spans, false, ground);
    expect(missing(boxed, corners(full.near))).toBe(boxed.vertexCount - bare.vertexCount);
    // Six faces to a box.
    const boxes = full.spans.flatMap((s) => spanCables(s, false, ground).flatMap((c) => spanLanterns(s, c, 0.2))).length;
    expect(boxes).toBeGreaterThan(0);
    expect(boxed.vertexCount - bare.vertexCount).toBe(boxes * 24);
  });

  it("are glass alone on a phone, one quad each, on the fans' cables: no more than 3000 triangles in the cell and no mesh more", { timeout: 20_000 }, () => {
    const [full, today] = [build(true, true), build(false, true)];
    const { near, signs } = planned(full.spans, true, full.bounds);
    expect([missing(near, corners(full.near)), missing(signs, corners(full.signs))]).toEqual([0, 0]);
    const own = cablesIn(full.bounds);
    expect(signs.vertexCount).toBe(own.reduce((n, c) => n + lanternSpots(c).length, 0) * 4);
    expect(near.vertexCount).toBe(own.length * 5 * 16);
    expect((signs.indices.length + near.indices.length) / 3).toBeLessThan(3000);
    expect([full.near, full.signs].map((m) => m !== null)).toEqual([today.near, today.signs].map((m) => m !== null));
  });

  it("hang on cables 5 cm thick in twelve pieces that sag as they are told, five on a phone", () => {
    const [c] = STREET_CABLES;
    const mid = { x: (c!.a.x + c!.b.x) / 2, z: (c!.a.z + c!.b.z) / 2 };
    const box = { minX: mid.x - 0.01, maxX: mid.x + 0.01, minZ: mid.z - 0.01, maxZ: mid.z + 0.01 };
    expect(cablesIn(box)).toEqual([c]);
    for (const [lite, pieces] of [[false, 12], [true, 5]] as const) {
      const { near } = planned([], lite, box);
      const line = Array.from({ length: pieces * 16 }, (_, v) => vec(near.positions, v));
      expect(near.vertexCount - (lite ? 0 : lanternSpots(c!).length * 52 + 2 * 48)).toBe(pieces * 16);
      // Each piece's upright face from its start to its end, as thick at both.
      for (let i = 0; i < pieces; i++) for (const [at, low, up] of [[i, 0, 3], [i + 1, 1, 2]] as const) {
        const on = cablePoint(c!, at / pieces);
        expect(line[i * 16 + up]![1] - line[i * 16 + low]![1]).toBeCloseTo(0.048, 9);
        expect((line[i * 16 + up]![1] + line[i * 16 + low]![1]) / 2).toBeCloseTo(on.y, 9);
      }
    }
  });

  it("belong each to one cell, and those of chance's cables hang where the boxes of today hang, no lower", () => {
    const boxes = [-1, 0].flatMap((z) => [1, 2, 3].map((x) => ({ minX: x * 128, maxX: (x + 1) * 128, minZ: z * 128, maxZ: (z + 1) * 128 })));
    const told = boxes.flatMap((b) => cablesIn(b));
    expect(told).toHaveLength(STREET_CABLES.length);
    expect(new Set(told).size).toBe(STREET_CABLES.length);
    // Its middle on a cell's near edges is in it, on the far ones in the next.
    const own = STREET_CABLES[7]!;
    const [x, z] = [(own.a.x + own.b.x) / 2, (own.a.z + own.b.z) / 2];
    const has = (minX: number, minZ: number) => cablesIn({ minX, maxX: minX + 40, minZ, maxZ: minZ + 40 }).includes(own);
    expect([has(x, z), has(x - 39.9, z - 39.9), has(x + 0.1, z), has(x, z + 0.1), has(x - 40, z), has(x, z - 40)]).toEqual([true, true, false, false, false, false]);
    const spans = clinicCell().spans.filter((s) => !onStretch(s) && spanCables(s, false, ground).some((c) => c.lanterns));
    const nowhere = { minX: 9e5, maxX: 9e5 + 1, minZ: 0, maxZ: 1 };
    const { near, signs } = planned(spans, false, nowhere);
    const spots = spans.flatMap((s) => spanCables(s, false, ground).flatMap((c) => spanLanterns(s, c, 0.2)));
    expect(spots.length).toBeGreaterThan(20);
    expect(signs.vertexCount).toBe(spots.length * 20);
    const low = (k: number) => Math.min(...Array.from({ length: 20 }, (_, i) => vec(signs.positions, k * 20 + i)[1]));
    spots.forEach((p, k) => {
      expect(low(k)).toBeCloseTo(p.y - LANTERN.high / 2, 9);
      expect(p.y + 0.2 - low(k)).toBeLessThanOrEqual(LANTERN_DROP);
    });
    expect(near.vertexCount).toBe(spots.length * 52);
  });

  it("are in the low patrols' air as they hang, in boxes three metres long a patrol flies over, and only with the parameter", () => {
    const boxes = lineBoxes(() => true);
    expect(boxes.every((b) => b.leap && b.pad === 0)).toBe(true);
    const longest = Math.max(...boxes.map((b) => Math.max(...b.ring.map((p) => Math.hypot(p.x - b.ring[0]!.x, p.z - b.ring[0]!.z)))));
    expect(longest).toBeLessThan(3.1);
    expect(longest).toBeGreaterThan(2.9);
    let from = 0;
    for (const c of STREET_CABLES) {
      const n = Math.ceil(Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z) / 3);
      const own = boxes.slice(from, (from += n));
      own.forEach((b, i) => {
        const ys = [0, 0.25, 0.5, 0.75, 1].map((k) => cablePoint(c, (i + k) / n).y);
        expect(b.top - Math.max(...ys)).toBeCloseTo(0.05, 9);
        // The lanterns' feet, 42.5 cm under the cable, are in it with a centimetre to spare; under a bare cable its half alone.
        expect(Math.min(...[0, 0.5, 1].map((k) => cablePoint(c, (i + k) / n).y)) - b.bottom).toBeCloseTo(c.lanterns ? 0.435 : 0.05, 9);
        // Two lanterns' half across and more, however they have turned.
        const across = Math.min(Math.hypot(b.ring[1]!.x - b.ring[0]!.x, b.ring[1]!.z - b.ring[0]!.z), Math.hypot(b.ring[2]!.x - b.ring[1]!.x, b.ring[2]!.z - b.ring[1]!.z));
        expect(across).toBeCloseTo(0.34, 6);
      });
    }
    expect(from).toBe(boxes.length);
    const west = lineBoxes((x) => x < 300).length;
    expect(west).toBeGreaterThan(40);
    expect(west).toBeLessThan(boxes.length - 40);
    const air = (facades: boolean) => patrolWorldOf([], [[{ x: 280, z: -82 }, { x: 360, z: -84 }]], () => 0, () => false, () => 0, undefined, facades).air.prisms;
    expect(air(false)).toEqual([]);
    expect(air(true).length).toBeGreaterThan(100);
    expect(findSpans(clinicCell().frames[0]!, () => null)).toEqual([]);
  });
});
