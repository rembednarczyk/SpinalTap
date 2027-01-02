import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { type CityLook, TODAY_LOOK } from "../src/npr/city-look";
import type { NeonField } from "../src/npr/neon-field";
import { ToonMaterials } from "../src/npr/toon-material";
import { type SpanCable, cablePoint, spanCables, spanLanterns } from "../src/renderer/mapcity/canyon-plan";
import { CellBuilder, type CellBuilderDeps } from "../src/renderer/mapcity/cell-builder";
import { LANTERN_GLOW, lanternBody, lanternGlass } from "../src/renderer/mapcity/lantern";
import { LANTERN_COLORS, STREET_CABLES, cablesIn, lanternSpots, streetLanterns } from "../src/renderer/mapcity/lantern-lines";
import { MapCells } from "../src/renderer/mapcity/map-cells";
import { MAP_SIGNS_VERTEX } from "../src/renderer/mapcity/map-signs";
import { onStretch } from "../src/renderer/mapcity/neon-curtain";
import { LANTERN_SEED, MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { planLanternBodies } from "../src/renderer/mapcity/street-lanterns";
import { MeshSink, type Vec, hexColor } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { glslProgram } from "./glsl-functions";

/** What the lanterns of the full look (ADR-0143 P3b-3) are handed where they are drawn: each its own cable's colour, glass and body turned as one, a hanger that ends at its cable, and a phone's quad that grows from afar. */

const { entries, spans } = clinicCell();
const ground = entries.drawnGround;
const vec = (a: ArrayLike<number>, v: number, size = 3): number[] => Array.from({ length: size }, (_, k) => a[v * size + k]!);

interface Told { readonly at: Vec; readonly color: string }
const rgb = (c: readonly number[]): string => c.slice(0, 3).map((x) => x.toFixed(3)).join(" ");
/** What a cell is to hang by the table and by chance's own cables, whoever draws it. */
const fans = (cables: readonly SpanCable[]): Told[] => cables.flatMap((c) => lanternSpots(c).map((at) => ({ at, color: c.lanterns! })));
const chance = (of: typeof spans, over = ground): Told[] => of.flatMap((s) => spanCables(s, false, over).flatMap((c) => spanLanterns(s, c, 0.2).map((at) => ({ at, color: c.lanterns! }))));

/** The light in the air of the cell built last. */
let lights: NeonField | null = null;
/** The clinic's cell of the full look as the game builds it. */
const build = (lite: boolean, look: Partial<CityLook> = { facades: true }) => {
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, ...look });
  const builder = new CellBuilder({
    scene, entries, shadow: null, lite, materials,
    signs: { material: null, slotFor: () => null, release: () => {} }, water: { material: null }, siteTexts: () => ({}), fara: () => ({ lit: false, kagami: false, vigil: false }), allowsName: () => false,
  } as unknown as CellBuilderDeps);
  const cell = new MapCells(entries).cellOf("2:-1");
  for (const [id, b] of entries.buildings) if (b.cell === cell.key && b.ring.every((p) => p.x > 256 && p.x < 384 && p.z > -128 && p.z < 0)) cell.buildings.add(id);
  builder.cell(cell);
  builder.near(cell, null, () => []);
  lights = materials.neon.field;
  return cell;
};
type Drawn = { getVerticesData(kind: string): ArrayLike<number> | null } | null;
/** The corners of the lanterns' glass in a cell's sign mesh, in its order. */
const glassOf = (mesh: Drawn, seed: number) => {
  const [at, color, uv2] = [mesh!.getVerticesData("position")!, mesh!.getVerticesData("color")!, mesh!.getVerticesData("uv2")!];
  return Array.from({ length: at.length / 3 }, (_, v) => v)
    .filter((v) => Math.round(uv2[v * 2]!) === seed && Math.round(uv2[v * 2 + 1]!) === MAP_SIGN_KIND.tube)
    .map((v) => ({ at: vec(at, v), color: vec(color, v, 4) }));
};
type Corner = ReturnType<typeof glassOf>[number];
/** Holds a cell's lanterns, `size` corners of glass to each, the first `round` of them about its middle, to what it is to hang: each one's place to a millimetre, once, and its colour. */
const holds = (glass: readonly Corner[], size: number, round: number, told: readonly Told[]): void => {
  expect(glass).toHaveLength(told.length * size);
  const left = new Set(told);
  for (let i = 0; i < glass.length; i += size) {
    const own = glass.slice(i, i + size);
    const at = [0, 1, 2].map((k) => own.slice(0, round).reduce((s, c) => s + c.at[k]! / round, 0));
    const one = [...left].find((l) => Math.hypot(l.at.x - at[0]!, l.at.y - at[1]!, l.at.z - at[2]!) < 0.001);
    expect(one, at.join()).toBeDefined();
    left.delete(one!);
    for (const c of own) expect([rgb(c.color), c.color[3]], at.join()).toEqual([rgb(hexColor(one!.color)), LANTERN_GLOW]);
  }
};

/** The corners of the glass with no corner of the dark body behind them: at the same place, in 35% of their colour. */
const bare = (glass: readonly Corner[], near: Drawn): Corner[] => {
  const [at, color] = [near!.getVerticesData("position")!, near!.getVerticesData("color")!];
  const body = new Map<string, number[][]>();
  for (let v = 0; v < at.length / 3; v++) { const key = vec(at, v).join(); body.set(key, [...(body.get(key) ?? []), vec(color, v, 4).slice(0, 3)]); }
  return glass.filter((c) => !(body.get(c.at.join()) ?? []).some((own) => own.every((x, k) => Math.abs(x - c.color[k]! * 0.35) < 1e-4)));
};

describe("where the wet street has the strokes of what hangs (ADR-0143, G-2152)", () => {
  const WET: Partial<CityLook> = { ink: true, dusk: true, neons: true, wet: true };
  /** How far each place is under what hangs in the clinic's cell. */
  const hungAt = (look: Partial<CityLook>, lite = false) => {
    const cell = build(lite, look);
    lights!.aim(320, -64, 0);
    lights!.write(() => false);
    const { hung, step, cells } = lights!;
    const on = ({ x, z }: Vec) => hung[(((Math.floor(z / step) % cells) + cells) % cells) * cells + (Math.floor(x / step) % cells)]! / 255;
    return { cell, on };
  };

  it("is under the fans and chance's lanterns with the fronts of 2077, and without them under chance's alone", { timeout: 20_000 }, () => {
    const full = hungAt({ ...WET, facades: true });
    const told = [...fans(cablesIn(full.cell.bounds)), ...chance(full.cell.spans)];
    expect(told.length).toBeGreaterThan(200);
    for (const { at } of told) expect(full.on(at), `${at.x} ${at.z}`).toBe(1);
    // Today's fronts: the lanterns are in the near mesh, no light among the signs.
    const plain = hungAt(WET);
    const own = chance(plain.cell.spans);
    expect(own.length).toBeGreaterThan(50);
    for (const { at } of own) expect(plain.on(at), `${at.x} ${at.z}`).toBe(1);
    // By the curtains alone, as a dry street's light has it, some of them would hang over nothing.
    const dry = hungAt({ ...WET, wet: false });
    expect(own.filter(({ at }) => dry.on(at) === 0).length).toBeGreaterThan(10);
  });
});

describe("what the lanterns are handed where they are drawn (ADR-0143 P3b-3)", () => {
  it("hang in the clinic's cell each in its own cable's colour, the fans' and chance's, glass and body alike", { timeout: 20_000 }, () => {
    const cell = build(false);
    const own = [fans(cablesIn(cell.bounds)), chance(cell.spans)];
    // Every colour of the table is among the fans' there, and more than one among chance's.
    expect(new Set(own[0]!.map((l) => l.color))).toEqual(new Set(LANTERN_COLORS));
    expect(new Set(own[1]!.map((l) => l.color)).size).toBeGreaterThan(1);
    const glass = glassOf(cell.signs, LANTERN_SEED.pane);
    holds(glass, 20, 16, own.flat());
    expect(bare(glass, cell.near).length).toBe(0);
  });

  it("hang as high as their cables where the paving lifts those, glass and body alike", { timeout: 20_000 }, () => {
    // No cable of this cell is lifted, 37 of the city's 1171 are, by up to 2 m: here the paving stands a metre and a half higher.
    const drawn = entries as { drawnGround: typeof ground };
    const raised: typeof ground = (x, z) => { const y = ground(x, z); return y === null ? null : y + 1.5; };
    drawn.drawnGround = raised;
    try {
      const cell = build(false);
      const [told, low] = [chance(cell.spans, raised), chance(cell.spans)];
      expect(told.filter((l) => !low.some((o) => o.at.x === l.at.x && o.at.z === l.at.z && Math.abs(o.at.y - l.at.y) < 0.1)).length).toBeGreaterThan(5);
      const glass = glassOf(cell.signs, LANTERN_SEED.pane);
      holds(glass, 20, 16, [...fans(cablesIn(cell.bounds)), ...told]);
      expect(bare(glass, cell.near).length).toBe(0);
    } finally {
      drawn.drawnGround = ground;
    }
  });

  it("are told to whoever asks for the street's lanterns each in its own cable's colour", () => {
    expect(streetLanterns().map(({ at, color }) => ({ at, color }))).toEqual(fans(STREET_CABLES));
  });

  it("hang on a phone in their cables' colours too, one quad each", { timeout: 20_000 }, () => {
    const cell = build(true);
    holds(glassOf(cell.signs, LANTERN_SEED.flat), 4, 4, fans(cablesIn(cell.bounds)));
  });

  it("turn on their hangers with their glass: every pane lies on its face of the body, whichever way that has turned", () => {
    const turns = streetLanterns().map(({ at, color }) => {
      const [body, glass] = [new MeshSink(), new MeshSink()];
      lanternBody(body, at, color);
      lanternGlass(glass, at, color, false);
      expect(glass.positions).toEqual(body.positions.slice(0, 60));
      // And looks the way that face does: out from the middle over the middle of the pane.
      for (let f = 0; f < 4; f++) {
        const mid = [0, 1, 2].map((k) => [0, 1, 2, 3].reduce((s, i) => s + glass.positions[(f * 4 + i) * 3 + k]! / 4, 0));
        const n = vec(glass.normals, f * 4);
        expect(Math.hypot(mid[0]! - at.x - n[0]! * 0.115, mid[2]! - at.z - n[2]! * 0.115)).toBeLessThan(1e-9);
      }
      return Math.atan2(glass.normals[2]!, glass.normals[0]!);
    });
    expect(Math.max(...turns) - Math.min(...turns)).toBeGreaterThan(0.7);
  });

  it("hang by a thread that ends at the cable: 20 cm over the middle of chance's, 27 of the fans'", () => {
    const tops = (sink: MeshSink, from: number): number[] => Array.from({ length: (sink.vertexCount - from) / 52 }, (_, i) => Math.max(...Array.from({ length: 52 }, (_, v) => sink.positions[(from + i * 52 + v) * 3 + 1]!)));
    const nowhere = { minX: 9e5, maxX: 9e5 + 1, minZ: 0, maxZ: 1 };
    const off = spans.filter((s) => !onStretch(s));
    const loose = new MeshSink();
    planLanternBodies(loose, off, nowhere, false, ground);
    const cords = off.flatMap((s) => spanCables(s, false, ground).flatMap((c) => spanLanterns(s, c, 0)));
    expect(cords.length).toBeGreaterThan(20);
    expect(tops(loose, 0)).toEqual(cords.map((p) => expect.closeTo(p.y, 9)));
    // A fan's cable alone in a cell its middle fills: twelve pieces of it and two hooks, then its lanterns.
    const c = STREET_CABLES[0]!;
    const [x, z] = [(c.a.x + c.b.x) / 2, (c.a.z + c.b.z) / 2];
    const fan = new MeshSink();
    planLanternBodies(fan, [], { minX: x - 0.01, maxX: x + 0.01, minZ: z - 0.01, maxZ: z + 0.01 }, false, ground);
    const cord = lanternSpots(c).map((s) => cablePoint(c, ((s.x - c.a.x) * (c.b.x - c.a.x) + (s.z - c.a.z) * (c.b.z - c.a.z)) / ((c.b.x - c.a.x) ** 2 + (c.b.z - c.a.z) ** 2)).y);
    expect(cord.length).toBeGreaterThan(8);
    expect(tops(fan, 12 * 16 + 2 * 48)).toEqual(cord.map((y) => expect.closeTo(y, 6)));
  });

  it("are on a phone their own size to 82 m and two pixels wide from there on, as much taller", () => {
    const AT: Vec = { x: 10, y: 6, z: -4 };
    const sink = new MeshSink();
    lanternGlass(sink, AT, LANTERN_COLORS[0], true);
    const program = glslProgram(MAP_SIGNS_VERTEX);
    const seen = (dist: number) => {
      const c = [0, 1, 2, 3].map((v) => program.call("main", [], {
        position: vec(sink.positions, v) as [number, number, number], normal: vec(sink.normals, v) as [number, number, number], color: [1, 1, 1, 1], uv: vec(sink.uvs, v, 2) as [number, number], uv2: vec(sink.uvs2, v, 2) as [number, number], uv3: [0, 0],
        cameraPosition: [AT.x + dist * 0.6, AT.y, AT.z + dist * 0.8], viewProjection: 1,
        gl_Position: [0, 0, 0, 0], vUV: [0, 0], vColor: [0, 0, 0, 0], vMeta: [0, 0], vWorld: [0, 0, 0], vFacing: 0, vRod: 0, vAcross: 0, vPane: 0, vSwell: 1, vWater: [0, 0],
      }).out["gl_Position"] as number[]);
      return [Math.hypot(c[1]![0]! - c[0]![0]!, c[1]![2]! - c[0]![2]!), c[2]![1]! - c[1]![1]!];
    };
    for (const dist of [5, 60, 81]) expect(seen(dist), `${dist}`).toEqual([0.23, 0.31].map((v) => expect.closeTo(v, 4)));
    // A pixel is 1.4 mm wide a metre away.
    for (const dist of [84, 120, 200]) {
      const wide = 2 * 0.0014 * dist;
      expect(wide).toBeGreaterThan(0.23);
      expect(seen(dist), `${dist}`).toEqual([wide, (wide * 0.31) / 0.23].map((v) => expect.closeTo(v, 4)));
    }
  });
});
