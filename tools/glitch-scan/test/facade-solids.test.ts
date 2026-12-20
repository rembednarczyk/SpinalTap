import { describe, expect, it } from "vitest";
import { type StreetPropItem, doorLayout, doorVariant } from "../../../packages/core/src";
import { type P2, cleanRing } from "../../../packages/engine/src/renderer/mapcity/polygon";
import { bakeDecal } from "../../../packages/engine/src/renderer/mapcity/decal-models";
import { bake, toWorld } from "../../../packages/engine/src/renderer/mapcity/prop-batch";
import { PLINTH_BAND } from "../../../packages/engine/src/renderer/mapcity/facade-frame";
import { DOOR_FRAME, doorSurround } from "../../../packages/engine/src/renderer/mapcity/prop-door";
import { bakeStreetModel } from "../../../packages/engine/src/renderer/mapcity/street-models";
import { MeshSink } from "../../../packages/engine/src/renderer/mesh-sink";
import { WORLD_STREET_PROPS } from "../../../packages/sim/src/content/street-props";
import { type SolidBox, balconySolids, doorFrameSolids, doorwayFrameSolids, inSolid, meshPoints, piecesInSolids, plateSamples, platesInSolids, plinthShells, trimSolids, triples, wallFurniturePieces } from "./facade-solids";
import { scanProps } from "./patrol-mesh";
import { type Plate, TOUCH, cityTrim, samples } from "./sign-cornice";

const box = (x0: number, z0: number, x1: number, z1: number): P2[] => cleanRing([{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]);
/** The house: its street wall at z = 0, facing -z. */
const house = box(0, 0, 10, 10);
/** A plate on the street wall `off` it, from x0 to x1 and y0 to y1. */
const plate = (x0: number, x1: number, y0: number, y1: number, off: number): Plate => ({ what: "plate", a: [x0, y0, -off], b: [x1, y0, -off], d: [x0, y1, -off] });
/** A door of the map 1.2 m wide and 2.4 m tall at x = 5 on the street wall, facing out (-z). */
const door: StreetPropItem = { prop: "door", x: 5, y: 0, z: 0, yaw: Math.atan2(0, -1), variant: doorVariant({ model: "steel", width: 1.2, height: 2.4 }) };
const doorSolids = (): SolidBox[] => doorFrameSolids([door]);
const found = (p: Plate, solids: readonly SolidBox[]) => platesInSolids([p], solids, [house]);
/** A sink's vertices to the millimetre, as a set. */
const corners = (sink: MeshSink): Set<string> => new Set(Array.from({ length: sink.vertexCount }, (_, i) => [0, 1, 2].map((k) => sink.positions[i * 3 + k]!.toFixed(3).replace(/^-0\.000$/, "0.000")).join(" ")));
/** The boxes drawn as `MeshSink.box` draws them. */
const drawn = (solids: readonly SolidBox[]): MeshSink => {
  const sink = new MeshSink();
  for (const s of solids) sink.box(s.c, s.w, s.h, s.d, [1, 1, 1, 1], { rotY: s.rotY, bottom: false });
  return sink;
};

describe("a facade's prop in a solid sticking out of the facade (G-1672)", () => {
  it("samples a plate's face at the very points of `samples`, flat (G-1831)", () => {
    const turned: Plate = { what: "sign", a: [1.03, 2.2, -0.31], b: [2.71, 2.26, -0.17], d: [1.03, 3.05, -0.33] };
    for (const p of [plate(4.7, 5.3, 2.3, 3.1, 0.16), plate(3.5, 6.5, 2.0, 2.0, 0.1), turned]) expect(triples(plateSamples(p))).toEqual(samples(p));
  });

  describe("a door's surround (prop-in-door-frame)", () => {
    it("reads the surround where the prop blocks bake it: the lintel over the door, 0.2 m out of the wall", () => {
      const lintel = doorSolids().find((s) => s.part === "door lintel")!;
      expect(lintel.c.x).toBeCloseTo(5);
      expect(lintel.c.z).toBeCloseTo(-DOOR_FRAME.depth / 2);
      expect(lintel.c.y).toBeCloseTo(2.4 - DOOR_FRAME.lintel / 2);
      expect([lintel.w, lintel.h, lintel.d].map((v) => +v.toFixed(3))).toEqual([1.2, DOOR_FRAME.lintel, DOOR_FRAME.depth]);
    });

    it("lays its boxes on what the prop blocks bake, for a door turned any way", () => {
      const turned: StreetPropItem = { ...door, x: 3, z: -2, yaw: 0.5 };
      const model = new MeshSink();
      doorSurround(model, doorLayout(turned.variant));
      const baked = new MeshSink();
      bake(baked, model, toWorld([turned], { x: 0, y: 0, z: 0 })[0]!);
      expect(corners(drawn(doorFrameSolids([turned])))).toEqual(corners(baked));
    });

    it("finds a board 0.16 m off the wall whose bottom edge reaches 10 cm down into the lintel", () => {
      const hits = found(plate(4.7, 5.3, 2.3, 3.1, 0.16), doorSolids());
      expect(hits.map((h) => h.part)).toEqual(["door lintel"]);
      expect(hits[0]!.low).toBeGreaterThan(2.29);
      expect(hits[0]!.high).toBeLessThan(2.37);
    });

    it("finds none only touching the lintel's top, behind the wall's face, past the surround's face or beside it", () => {
      expect(found(plate(3.5, 6.5, 2.38, 3.1, 0.16), doorSolids())).toEqual([]);
      expect(found(plate(3.5, 6.5, 2.0, 3.1, -0.05), doorSolids())).toEqual([]);
      expect(found(plate(3.5, 6.5, 2.0, 3.1, 0.205), doorSolids())).toEqual([]);
      expect(found(plate(6.0, 7.0, 0.5, 3.1, 0.1), doorSolids())).toEqual([]);
    });

    it("finds a plate standing in a jamb, under the lintel", () => {
      const hits = found(plate(5.5, 6.5, 0.6, 1.6, 0.1), doorSolids());
      expect(hits.map((h) => h.part)).toEqual(["door jamb"]);
    });
  });

  describe("a box solid by its sides", () => {
    // A balcony's slab 3 m along a wall facing -z, 1.2 m deep, its top at y 6.
    const slab: SolidBox = { building: "b", part: "balcony floor", c: { x: 5, y: 5.93, z: -0.6 }, w: 3, h: 0.14, d: 1.2, rotY: Math.atan2(-0, 1) };

    it("counts a point inside it, none a touch off any face", () => {
      expect(inSolid(slab, 5, 5.93, -0.6)).toBe(true);
      expect(inSolid(slab, 5, 5.93 + 0.07 - 0.02, -0.6)).toBe(false);
      expect(inSolid(slab, 6.5 - 0.005, 5.93, -0.6)).toBe(false);
      expect(inSolid(slab, 5, 5.93, -1.2 + 0.005)).toBe(false);
    });

    it("holds what `MeshSink.box` draws turned by 30 degrees, a touch in from its corners and faces, and nothing a touch out", () => {
      const turned: SolidBox = { ...slab, rotY: Math.PI / 6 };
      const sink = drawn([turned]);
      const vertex = (i: number) => [0, 1, 2].map((k) => sink.positions[i * 3 + k]!);
      // The corners, and the middles of the faces (four corners a quad).
      const points = [...Array.from({ length: sink.vertexCount }, (_, i) => vertex(i)), ...Array.from({ length: sink.vertexCount / 4 }, (_, q) => [0, 1, 2].map((k) => [0, 1, 2, 3].reduce((a, j) => a + vertex(q * 4 + j)[k]!, 0) / 4))];
      for (const v of points) {
        const at = (t: number) => [turned.c.x + (v[0]! - turned.c.x) * t, turned.c.y + (v[1]! - turned.c.y) * t, turned.c.z + (v[2]! - turned.c.z) * t] as const;
        expect(inSolid(turned, ...at(0.5))).toBe(true);
        expect(inSolid(turned, ...at(1.02))).toBe(false);
      }
    });

    it("turns with the wall: a wall facing +x", () => {
      const turned: SolidBox = { ...slab, c: { x: 10.6, y: 5.93, z: 5 }, rotY: Math.atan2(-1, 0) };
      expect(inSolid(turned, 11.1, 5.93, 6.4)).toBe(true);
      expect(inSolid(turned, 11.1, 5.93, 6.6)).toBe(false);
      expect(inSolid(turned, 11.3, 5.93, 5)).toBe(false);
    });

    it("finds a banner hung down into the slab (prop-in-balcony), none under it", () => {
      expect(found(plate(4, 6, 5.0, 5.95, 0.4), [slab]).map((h) => h.part)).toEqual(["balcony floor"]);
      expect(found(plate(4, 6, 4.5, 5.85, 0.4), [slab])).toEqual([]);
    });

    it("leaves a solid's stretch in a building's outline to the checks by the walls", () => {
      const through: SolidBox = { ...slab, c: { x: 5, y: 5.93, z: -0.4 }, d: 1.2 };
      expect(found(plate(4, 6, 5.0, 5.95, -0.1), [through])).toEqual([]);
      expect(found(plate(4, 6, 5.0, 5.95, 0.1), [through])).toHaveLength(1);
    });
  });

  describe("the wall furniture (prop-in-cornice)", () => {
    /** A house number on the street wall at x = 5, as the import lays it: its back on the wall, facing out. */
    const number: StreetPropItem = { prop: "house-plate", x: 5, y: 0, z: 0, yaw: Math.atan2(0, -1), variant: 0 };
    const pieces = wallFurniturePieces([number]);
    const ys = triples(pieces[0]!.points).map((p) => p[1]);
    const [bottom, top] = [Math.min(...ys), Math.max(...ys)];
    /** A string course 0.12 m deep from `from` to `from` + 0.22. */
    const course = (from: number) => trimSolids([{ building: "house", ring: house, bands: [{ out: 0.12, bottom: from, top: from + 0.22 }] }]);
    const cut = (from: number) => piecesInSolids(pieces, course(from), [house]);

    it("samples a mesh's triangles inside every 5 cm, not only at their corners", () => {
      const sink = new MeshSink();
      sink.quad([{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }], { x: 0, y: 0, z: -1 }, [1, 1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0]);
      const points = triples(meshPoints(sink));
      for (const [x, y] of [[0.5, 0.5], [0.33, 0.71], [0.92, 0.08]] as const) expect(Math.min(...points.map((p) => Math.hypot(p[0] - x, p[1] - y)))).toBeLessThan(0.05);
    });

    it("bakes the plate where the prop blocks bake it, on the wall's face", () => {
      expect(pieces).toHaveLength(1);
      expect(top - bottom).toBeGreaterThan(0.1);
      expect(Math.max(...triples(pieces[0]!.points).map((p) => -p[2]))).toBeLessThan(0.12);
    });

    it("finds the plate 8 cm into a course over it, none 2 cm into it or with the course above it", () => {
      expect(cut(top - 0.08).map((h) => h.part)).toEqual(["trim"]);
      expect(cut(top - 0.02)).toEqual([]);
      expect(cut(top + 0.3)).toEqual([]);
    });

    it("holds the course out to a touch short of its face: 2 cm in from it, not 0.5 cm", () => {
      const band = course(1)[0]!;
      expect(band.inside(5, 1.11, -(0.12 - 0.02))).toBe(true);
      expect(band.inside(5, 1.11, -(0.12 - TOUCH.out / 2))).toBe(false);
      expect(band.inside(5, 1.11, -(0.12 + 0.02))).toBe(false);
    });

    it("leaves out the stretch a band breaks round a plate, not 2 cm or 5 cm past either end (G-1668)", () => {
      // x 3..5 on the street wall: u 3.12..5.12 along the band face's edge, which starts at x = -0.12.
      const [band] = trimSolids([{ building: "house", ring: house, bands: [{ out: 0.12, bottom: 1, top: 1.22, gaps: [{ edge: 0, from: 3.12, to: 5.12 }] }] }]);
      expect([3.02, 4, 4.98].map((x) => band!.inside(x, 1.11, -0.06))).toEqual([false, false, false]);
      expect([2.95, 2.98, 5.02, 5.05].map((x) => band!.inside(x, 1.11, -0.06))).toEqual([true, true, true, true]);
    });

    it("bakes a camera as the game draws it on the high quality, its model of the props files on its mast (G-1680)", () => {
      const camera: StreetPropItem = { prop: "cctv", x: 5, y: 0, z: -0.3, yaw: 0, variant: 0 };
      const top = (p: ReturnType<typeof wallFurniturePieces>) => Math.max(...triples(p[0]!.points).map((q) => q[1]));
      const procedural = wallFurniturePieces([camera]);
      const model = wallFurniturePieces([camera], scanProps());
      const sink = new MeshSink();
      expect(bakeStreetModel(sink, scanProps(), toWorld([camera], { x: 0, y: 0, z: 0 })[0]!)).toBe(true);
      expect(top(model)).toBeCloseTo(Math.max(...Array.from({ length: sink.vertexCount }, (_, i) => sink.positions[i * 3 + 1]!)), 3);
      expect(top(procedural) - top(model)).toBeGreaterThan(0.03);
    });
  });

  describe("on the city", () => {
    it("reads the game doorways' surrounds: the clinic's, Neon Koi's and the capsule room's", () => {
      const c = cityTrim();
      const solids = doorwayFrameSolids(c.frames, c.name);
      expect(new Set(solids.map((s) => s.building)).size).toBeGreaterThanOrEqual(3);
      expect(solids.filter((s) => s.part === "doorway lintel").length).toBeGreaterThanOrEqual(3);
    });

    it("reads a doorway's surround on a building under a canopy, as `planNearFrames` draws it", () => {
      const c = cityTrim();
      const withDoor = c.frames.findIndex((f) => doorwayFrameSolids([f], c.name).length > 0);
      const canopy = c.frames.find((f) => f.b.canopy)!.b.canopy;
      const f = c.frames[withDoor]!;
      const covered = doorwayFrameSolids([{ ...f, b: { ...f.b, canopy } }], () => c.name(withDoor));
      expect(covered.length).toBeGreaterThan(0);
      expect(covered).toEqual(doorwayFrameSolids([f], () => c.name(withDoor)));
    });

    it("finds the camera at (-122.9, 59.0), its model of the props files, with its mast in w55897069's string course (G-1680)", () => {
      const camera = Object.values(WORLD_STREET_PROPS)
        .flat()
        .filter((p) => p.prop === "cctv" && Math.hypot(p.x + 122.9, p.z - 59) < 0.5);
      const shells = cityTrim().shells.filter((s) => s.building === "w55897069");
      const hits = piecesInSolids(wallFurniturePieces(camera, scanProps()), trimSolids(shells), shells.map((s) => s.ring));
      expect(hits.map((h) => h.building)).toEqual(["w55897069"]);
      expect(hits[0]!.low).toBeGreaterThan(2.4);
      expect(hits[0]!.high).toBeLessThan(2.6);
    });

    it("reads a plinth band where `planNearBuilding` draws it: from under the foot to over the base, none across the game's doorways", () => {
      const c = cityTrim();
      const named = (n: string) => c.frames.findIndex((_, i) => c.name(i) === n);
      const at = named("w66293199");
      const [shell] = plinthShells([c.frames[at]!], () => "w66293199");
      const b = c.frames[at]!.b;
      expect(shell!.bands).toEqual([{ out: PLINTH_BAND.out, bottom: b.foot - PLINTH_BAND.below, top: b.base + PLINTH_BAND.above }]);
      const withDoor = c.frames.findIndex((f) => doorwayFrameSolids([f], c.name).length > 0);
      expect(plinthShells([c.frames[withDoor]!], c.name)).toEqual([]);
    });

    it("bakes a house number at its own lift as the prop blocks do (`bakeDecal`): (538.3, 66.4) over w66293199's plinth band on the slope (G-1687)", () => {
      const c = cityTrim();
      const at = c.frames.findIndex((_, i) => c.name(i) === "w66293199");
      const plate = Object.values(WORLD_STREET_PROPS)
        .flat()
        .filter((p) => p.prop === "house-plate" && Math.hypot(p.x - 538.3, p.z - 66.4) < 0.5);
      expect(plate).toHaveLength(1);
      const drawn = new MeshSink();
      bakeDecal(drawn, toWorld(plate, { x: 0, y: 0, z: 0 })[0]!);
      const [piece] = wallFurniturePieces(plate, scanProps());
      expect(piece!.points).toEqual(meshPoints(drawn));
      const shells = plinthShells([c.frames[at]!], () => "w66293199");
      expect(piecesInSolids(wallFurniturePieces(plate), trimSolids(shells, "plinth"), shells.map((s) => s.ring))).toEqual([]);
      expect(Math.min(...triples(piece!.points).map((q) => q[1]))).toBeGreaterThan(shells[0]!.bands[0]!.top);
    });

    it("reads Nowy Ratusz's balcony over its portico", () => {
      const c = cityTrim();
      const solids = balconySolids(c.frames, c.name);
      expect(solids.filter((s) => s.part === "balcony floor").length).toBeGreaterThanOrEqual(1);
      expect(solids.every((s) => s.c.y > 5)).toBe(true);
    });
  });
});
