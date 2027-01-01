// @ts-expect-error The engine is typed for the browser; the test reads the kit off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { ALCHEMIA_CENTRE, ALCHEMIA_PIECES, ALCHEMIA_T0, ALCHEMIA_T1, ARKADY, ARKADY_CENTRE, ARKADY_PIECES, FOODHALL, FOODHALL_INNER, MALL_LEVELS, P1, P2_CUTTING, ROOF_PATHS, ROOF_Y, arkadyLocal } from "@seki/sim";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { pointLightOn } from "../src/npr/toon-point-lights";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit, swatchUv } from "../src/renderer/city-kit-data";
import { alchemiaGeometry } from "../src/renderer/alchemia/alchemia-geometry";
import { ALCHEMIA_DRAW, ALCHEMIA_LAMP_KEY, AlchemiaView, INSIDE_DRAW } from "../src/renderer/alchemia/alchemia-view";
import { builtRoofOver } from "../src/renderer/built-roofs";

/** A mesh of Alchemia's, at most (decision of the user of 19.11: 16 000, the complex fills its whole site). */
/** A mesh of Alchemia's at most (decision of the user of 19.11: triangle budgets may grow; the gates are draw calls and active meshes). */
const ALCHEMIA_TRIANGLES = 40000;
/**
 * The inside's mesh with the gallery's shops (ADR-0093 O2: 24 units on P1 and P2, their shelves of
 * goods some 40 thousand triangles of it; O3: P0's 12 shops, the food hall's kitchens, seating and
 * signs on P3, Fumiko's second place and P0's fountain, 52 342 -> 83 378; the user's decision of 19.11,
 * triangles free, the gates the draw calls and active meshes of `npr-perf`, which the shops and the
 * food hall leave as they were: they are in this mesh; O5: the front's storeys as rooms, 18 units, the
 * arcades, the café and L3's bar, grill and tables, 86 348 -> 135 738, the same decision).
 */
const INSIDE_TRIANGLES = 140000;
/**
 * The tiers' mesh (the front's storeys, the square, the green): its curtains of green drawn as ivy since
 * 20.11, strands of single leaves (some 76 thousand triangles on 270 curtains, the mesh some 24 thousand before
 * them); the user's decision of 19.11, triangles free, the gates the draw calls and active meshes,
 * which the ivy leaves as they were (it is in this mesh).
 */
const TIERS_TRIANGLES = 110000;

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kitData = parseCityKit(file("city-kit.glb"));

/**
 * Alchemia by the investor's plan (ADR-0074 stage 1) in the engine: the simulation's pieces drawn
 * on the city kit's material, the outside within 150 m, the inside with its lamp only near the
 * hall; the budgets of ADR-0074 §7 (a building and an inside up to some 8 thousand triangles each).
 */
describe("Alchemia's food hall in the engine (ADR-0074 stage 1)", () => {
  it("draws every piece of the simulation, the outside and the inside within their budgets", () => {
    const { outside, inside, tiers } = alchemiaGeometry(kitData);
    // A box is up to 12 triangles (faces nobody sees left out: a bottom on a floor, a step's back); the frame, the signs and the lights come on top.
    const boxes = (s: { indices: readonly number[] }) => s.indices.length / 3 / 12;
    expect(boxes(outside) + boxes(inside) + boxes(tiers)).toBeGreaterThanOrEqual(0.8 * (ALCHEMIA_PIECES.length + ARKADY_PIECES.length));
    expect(outside.indices.length / 3).toBeLessThanOrEqual(ALCHEMIA_TRIANGLES);
    expect(inside.indices.length / 3).toBeLessThanOrEqual(INSIDE_TRIANGLES);
    // The green tiers of 15.11, a building of their own (ADR-0074 §7).
    expect(tiers.indices.length / 3).toBeGreaterThan(500);
    expect(tiers.indices.length / 3).toBeLessThanOrEqual(TIERS_TRIANGLES);
    // Nothing of it outside the plot round the hall and its ramps, T2 with its stairs, the Arkady with their pavements, and the pavilion on the corner (stage 3).
    const onPlot = (x: number, z: number) => x > FOODHALL.minX - 7 && x < FOODHALL.maxX + 7 && z > FOODHALL.minZ - 7 && z < 94;
    const onCorner = (x: number, z: number) => x > 420.2 && x < 436.6 && z > -9.1 && z < 6.4;
    const onT2 = (x: number, z: number) => x > 423 && x < 445 && z > 74 && z < 122;
    // P-1's ramp in its trench and its stair core's house on the car park (stage 4, `alchemia-parking.test.ts`).
    const byRamp = (x: number, z: number) => x > 409.2 && x < 422 && z > -6 && z < 25;
    // T0's square where the car park was, its pergolas and beds (stage 7): within the car park's outline's box.
    const onSquare = (x: number, z: number) => x > 379.2 && x < 441.3 && z > -9.3 && z < 38.6;
    // P-2's portal and its cutting in the slope down to T2 (stage 5a, `alchemia-p2.test.ts`).
    const byCutting = (x: number, z: number) => x > P2_CUTTING.minX - 0.01 && x < P2_CUTTING.maxX + 0.01 && z > P2_CUTTING.minZ - 0.31 && z < P2_CUTTING.maxZ + 0.01;
    const byArkady = (x: number, z: number) => {
      const q = arkadyLocal(x, z);
      return q.a > -3.2 && q.a < ARKADY.length + 0.2 && q.c > -0.3 && q.c < ARKADY.depth + 5.2;
    };
    for (let i = 0; i < outside.positions.length; i += 3) {
      const [x, z] = [outside.positions[i]!, outside.positions[i + 2]!];
      expect(onPlot(x, z) || onT2(x, z) || byArkady(x, z) || onCorner(x, z) || byRamp(x, z) || onSquare(x, z) || byCutting(x, z), `${x.toFixed(1)},${z.toFixed(1)}`).toBe(true);
    }
  });

  it("draws the green roof's lawns on its paving (stage 7, B1)", () => {
    // The first vertex's uv of the pieces of a kind: every box's vertices share its swatch.
    const uvOf = (pieces: typeof ALCHEMIA_PIECES) => {
      // The lawns are on the green tiers' roof since 15.11: their own mesh.
      const g = alchemiaGeometry(kitData, pieces);
      const s = g.tiers.uvs.length > 0 ? g.tiers : g.outside;
      return [s.uvs[0], s.uvs[1]];
    };
    const kind = (k: string) => ALCHEMIA_PIECES.filter((p) => p.kind === k);
    // The screens' lit bands of B1 went with C4: their pictures are the signs' mesh's (`alchemia-front-signs.test.ts`).
    // The tiers' lawns went with them (ADR-0093 O1); the green roof's come with stage O4.
    const slab = kind("roof").filter((p) => (p.box.x1 - p.box.x0) * (p.box.z1 - p.box.z0) > 100);
    expect(uvOf(slab)).toEqual([...swatchUv(kitData, "trim-light")]);
  });

  it("paves the ways over the roof in the outside's mesh: their flags on over eight tenths of each", () => {
    const { positions, normals } = alchemiaGeometry(kitData, []).outside;
    for (const r of ROOF_PATHS) {
      let area = 0;
      for (let v = 0; v < positions.length / 3; v += 4) {
        const at = [0, 1, 2, 3].map((k) => ({ x: positions[3 * (v + k)]!, y: positions[3 * (v + k) + 1]!, z: positions[3 * (v + k) + 2]! }));
        if (normals[3 * v + 1]! < 0.99 || at.some((p) => Math.abs(p.y - ROOF_Y - 0.012) > 0.001 || p.x < r.x0 || p.x > r.x1 || p.z < r.z0 || p.z > r.z1)) continue;
        area += (Math.max(...at.map((p) => p.x)) - Math.min(...at.map((p) => p.x))) * (Math.max(...at.map((p) => p.z)) - Math.min(...at.map((p) => p.z)));
      }
      expect(area / ((r.x1 - r.x0) * (r.z1 - r.z0)), r.key).toBeGreaterThan(0.8);
    }
  });

  const setup = () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene);
    const kit = new CityKit(scene, materials, null, kitData, { labels: false });
    const eye = { x: ALCHEMIA_CENTRE.x, y: 0, z: ALCHEMIA_CENTRE.z };
    const box = { city: true };
    const view = new AlchemiaView({ scene, materials, kit: () => kit, city: () => box.city, eye: () => eye });
    return { scene, view, eye, box, materials };
  };

  it("draws the outside from afar, the inside and its lamp only near the hall, none without the map city", () => {
    const { scene, view, eye, box, materials } = setup();
    // The outside, the green tiers (15.11) with it, and the inside.
    view.update();
    expect(view.stats.meshes).toBe(3);
    expect(materials.light(ALCHEMIA_LAMP_KEY)).toBeDefined();
    eye.z = FOODHALL.maxZ + INSIDE_DRAW + 3;
    view.update();
    expect(view.stats.meshes).toBe(3);
    eye.z += 10;
    view.update();
    expect(view.stats.meshes).toBe(2);
    expect(materials.light(ALCHEMIA_LAMP_KEY)).toBeUndefined();
    eye.z = ALCHEMIA_CENTRE.z - ALCHEMIA_DRAW - 15;
    view.update();
    expect(view.stats.meshes).toBe(0);
    eye.z = ALCHEMIA_CENTRE.z;
    box.city = false;
    view.update();
    expect(view.stats.meshes).toBe(0);
    expect(scene.meshes.filter((m) => m.name.startsWith("alchemia"))).toHaveLength(3);
  });

  it("draws the outside near the Arkady (ADR-0074 stage 2) when the hall is beyond its distance", () => {
    const { view, eye } = setup();
    eye.x = ARKADY_CENTRE.x + 20;
    eye.z = ARKADY_CENTRE.z + 110;
    expect(Math.hypot(eye.x - ALCHEMIA_CENTRE.x, eye.z - ALCHEMIA_CENTRE.z)).toBeGreaterThan(ALCHEMIA_DRAW + 10);
    view.update();
    // The outside and the green tiers with it.
    expect(view.stats.meshes).toBe(2);
    eye.z = ARKADY_CENTRE.z + ALCHEMIA_DRAW + 15;
    view.update();
    expect(view.stats.meshes).toBe(0);
  });

  it("stays out of the street scenes of npr-perf, all of them farther than it is drawn", () => {
    // Where the scenes' cameras end up (e2e/npr-perf.spec.ts): the start and the walk along the yaw.
    const scenes = [
      { x: 270, z: -81, yaw: Math.PI / 2, walk: 60 },
      { x: 520, z: -63, yaw: Math.atan2(41, 23), walk: 60 },
      { x: 315, z: -92.9, yaw: 0, walk: 0 },
    ];
    for (const s of scenes) {
      for (const k of [0, 1]) {
        const x = s.x + Math.sin(s.yaw) * s.walk * k;
        const z = s.z + Math.cos(s.yaw) * s.walk * k;
        expect(Math.hypot(x - ALCHEMIA_CENTRE.x, z - ALCHEMIA_CENTRE.z)).toBeGreaterThan(ALCHEMIA_DRAW + 10);
        expect(Math.hypot(x - ARKADY_CENTRE.x, z - ARKADY_CENTRE.z)).toBeGreaterThan(ALCHEMIA_DRAW + 10);
      }
    }
  });

  it("stops the rain in the hall and the gallery over it, its stair house, the lift's kiosk and the atrium under its skylight, not on the roof or on T1", () => {
    // Under the gallery's floors (ADR-0093 O1): by the counters, at the foot of the stairs, under the ceiling.
    for (const [x, z] of [[418, 38.5], [430, 55], [402, 40], [411, 34]] as const) expect(builtRoofOver(x, ALCHEMIA_T1 + 1.5, z), `${x},${z}`).toBe(true);
    expect(builtRoofOver(430, FOODHALL.ceiling - 0.1, 45)).toBe(true);
    // In the stair house, the lift's kiosk and on the gallery's P1 over the old roof.
    expect(builtRoofOver(404, ALCHEMIA_T0 + 1.5, 33.5)).toBe(true);
    expect(builtRoofOver(413.5, ALCHEMIA_T0 + 1.5, 33.5)).toBe(true);
    expect(builtRoofOver(430, ALCHEMIA_T0 + 1, 45)).toBe(true);
    // The atrium dry under its skylight since 30.11 (before, the rain fell down to the hall's floor); rain on
    // the gallery's roof and on T1 before the front, as on the car park over P-1; P-1 stays dry.
    expect(builtRoofOver(418, ALCHEMIA_T1 + 1.5, 45)).toBe(true);
    expect(builtRoofOver(420, MALL_LEVELS.roof + 1, 52)).toBe(false);
    expect(builtRoofOver(420, ALCHEMIA_T1 + 1.5, 65)).toBe(false);
    // On the car park in the passage under L2 (in L1's west wing at x 402 since ADR-0093 O5, a room: dry there now).
    expect(builtRoofOver(407.5, ALCHEMIA_T0 + 1, 9)).toBe(false);
    expect(builtRoofOver(402, ALCHEMIA_T0 + 1, 15)).toBe(true);
    expect(builtRoofOver(402, P1.floor + 1.5, 15)).toBe(true);
    // In L2's café and L3's dining room under their slabs; not on L2's terrace before L3, nor on L3's roof.
    expect(builtRoofOver(405, MALL_LEVELS.p2 + 1.5, 7)).toBe(true);
    expect(builtRoofOver(415, MALL_LEVELS.p3 + 1.5, 20)).toBe(true);
    expect(builtRoofOver(405, MALL_LEVELS.p3 + 1.5, 8)).toBe(false);
    expect(builtRoofOver(415, MALL_LEVELS.roof + 1.5, 20)).toBe(false);
  });

  it("lights the hall from its ceiling's fitting, never the ceiling itself: no glow on it seen from the floor (G-509)", () => {
    const { view, materials } = setup();
    view.update();
    const lamp = materials.light(ALCHEMIA_LAMP_KEY)!;
    // The toon shader's thresholds: the lowest band and the highlight's smoothstep start there.
    const BAND = 0.03;
    const HIGHLIGHT = 0.18;
    const down = { x: 0, y: -1, z: 0 };
    const r = FOODHALL_INNER;
    let glow = 0;
    for (let ex = r.minX + 1; ex < r.maxX; ex += 2)
      for (let ez = r.minZ + 1; ez < r.maxZ; ez += 2) {
        const eye = { x: ex, y: FOODHALL.floor + 1.6, z: ez };
        for (let x = r.minX; x <= r.maxX; x += 0.5)
          for (let z = r.minZ; z <= r.maxZ; z += 0.5) {
            const on = pointLightOn(lamp, { x, y: FOODHALL.ceiling, z }, down, eye);
            if (on.diffuse > BAND || on.specular > HIGHLIGHT) glow++;
          }
      }
    expect(glow).toBe(0);
    // The floor under it still lit in full.
    const under = { x: lamp.position.x, y: FOODHALL.floor, z: lamp.position.z };
    expect(pointLightOn(lamp, under, { x: 0, y: 1, z: 0 }, { x: r.minX + 2, y: FOODHALL.floor + 1.6, z: r.minZ + 2 }).diffuse).toBeGreaterThan(0.47);
  });
});
