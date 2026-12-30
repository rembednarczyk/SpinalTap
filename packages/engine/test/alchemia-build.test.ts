// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { ALCHEMIA_CENTRE, FRONT_SHOP_DETAIL, GALLERY_DETAIL } from "@seki/sim";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { MeshClass, Scene, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { alchemiaGeometry } from "../src/renderer/alchemia/alchemia-geometry";
import { ALCHEMIA_DRAW, ALCHEMIA_LAMP_KEY, AlchemiaView, FRONT_INSIDE_DRAW } from "../src/renderer/alchemia/alchemia-view";
import { CityKit } from "../src/renderer/city-kit";
import { GeometrySink, type KitModel, parseCityKit } from "../src/renderer/city-kit-data";
import { type CityProps, parseCityProps } from "../src/renderer/city-props";
import { frameSlice } from "../src/renderer/mapcity/frame-slice";
import { toWorld } from "../src/renderer/mapcity/prop-batch";
import { bakeRoomDetail } from "../src/renderer/mapcity/room-detail-models";
import { MeshSink } from "../src/renderer/mesh-sink";
import { nullRenderer } from "./fixtures/null-renderer";

/**
 * Alchemia built over the frames of a game ahead of the eye (G-2265), not in one of some 400 ms: a slice of work a
 * frame, all of it there by the time it is drawn, the same meshes as built at once.
 */
describe("Alchemia built over frames (G-2265)", () => {
  const buffer = (name: string): ArrayBuffer =>
    ((b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)((readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url)));
  let data: ReturnType<typeof parseCityKit>;
  let props: CityProps;
  beforeAll(() => {
    data = parseCityKit(buffer("city-kit.glb"));
    const files = parseCityProps(buffer("room-detail-galeria-props.glb"));
    // A model put in place is work too: its vertices as the quads they would be.
    class Counted extends Map<string, KitModel> {
      override get(key: string): KitModel | undefined {
        const m = super.get(key);
        work += (m?.positions.length ?? 0) / 12;
        return m;
      }
    }
    props = { ...files, models: new Counted(files.models) };
  });

  /** Work done so far: quads written, the goods' models put in place; the slice's clock counts it, not the machine's time. */
  let work = 0;
  /** Work a millisecond of the test's clock stands for: a slice of 8 is some 4000 quads. */
  const PER_MS = 500;
  const SLICE = 8;
  const count = () => {
    const { quad } = GeometrySink.prototype;
    vi.spyOn(GeometrySink.prototype, "quad").mockImplementation(function (this: GeometrySink, ...a: Parameters<typeof quad>) {
      work += 1;
      return quad.apply(this, a);
    });
  };
  afterEach(() => void vi.restoreAllMocks());

  /** South of the hall on its axis, `d` m from its middle: the Arkady stands on the other side. */
  const south = (d: number) => ({ x: ALCHEMIA_CENTRE.x, y: 1.6, z: ALCHEMIA_CENTRE.z - d });
  const setup = (withProps = false, now: (() => number) | null = () => work / PER_MS) => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene);
    const kit = new CityKit(scene, materials, null, data, { labels: false });
    const eye = south(1000);
    const box = { kit: kit as CityKit | null, city: true, props: withProps ? props : null };
    const view = new AlchemiaView({ scene, materials, kit: () => box.kit, city: () => box.city, eye: () => eye, props: () => box.props, ...(now ? { now } : {}) });
    const meshes = () => scene.meshes.filter((m) => m.name.startsWith("alchemia"));
    /** A frame of play with the eye at `d` m; the work it did. */
    const frame = (d: number, slice = SLICE): number => {
      Object.assign(eye, south(d));
      const was = work;
      view.update(slice);
      return work - was;
    };
    /** From afar to `d` m in steps no jump is made of. */
    const walkTo = (d: number, from = 400) => {
      for (let at = from; at > d; at -= STEP) frame(at);
      return frame(d);
    };
    return { scene, materials, view, eye, box, meshes, frame, walkTo };
  };
  const vertexData = (m: { getVerticesData(kind: string): ArrayLike<number> | null; getIndices(): ArrayLike<number> | null }) => ({
    positions: Float32Array.from(m.getVerticesData(VertexBuffer.PositionKind)!),
    normals: Float32Array.from(m.getVerticesData(VertexBuffer.NormalKind)!),
    uvs: Float32Array.from(m.getVerticesData(VertexBuffer.UVKind)!),
    colors: Float32Array.from(m.getVerticesData(VertexBuffer.ColorKind)!),
    indices: Uint32Array.from(m.getIndices()!),
  });
  const same = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => a.length === b.length && Array.prototype.every.call(a, (v: number, i: number) => v === b[i]);
  /** Just within the reach the outside is built from: 120 m before it is drawn. */
  const NEAR = ALCHEMIA_DRAW + 119;
  /** The longest move that is no jump, and the shortest that is (m). */
  const [STEP, JUMP] = [29, 31];

  it("does a slice of the work a frame, none before it is near, and is whole before it is drawn", () => {
    count();
    const { view, meshes, frame, walkTo } = setup();
    expect(walkTo(ALCHEMIA_DRAW + 121)).toBe(0);
    const frames: number[] = [];
    while (meshes().length < 3 || meshes().some((m) => m.getTotalIndices() === 0)) {
      frames.push(frame(NEAR));
      expect(frames.length).toBeLessThan(200);
    }
    // A piece may run past the slice, the biggest by less than another one.
    expect(Math.max(...frames)).toBeLessThan(2 * SLICE * PER_MS);
    expect(frames.length).toBeGreaterThan(10);
    expect(view.stats.meshes).toBe(0);
    expect(frame(ALCHEMIA_DRAW - 1)).toBe(0);
    expect(view.stats.meshes).toBe(2);
  });

  /** Frames at `d` m until nothing is left to do there. */
  const settle = (frame: (d: number) => number, d: number) => {
    let quiet = 0;
    for (let n = 0; quiet < 12; n++) {
      quiet = frame(d) === 0 ? quiet + 1 : 0;
      expect(n).toBeLessThan(300);
    }
  };

  it("makes the same meshes as all of it at once: names, material, bounds, every vertex and index", () => {
    count();
    const { scene, meshes, frame, walkTo } = setup();
    walkTo(NEAR);
    settle(frame, NEAR);
    const at = alchemiaGeometry(data);
    for (const [name, sink] of [["alchemia", at.outside], ["alchemia-tiers", at.tiers], ["alchemia-inside", at.inside]] as const) {
      const m = scene.getMeshByName(name) as InstanceType<typeof MeshClass>;
      const got = vertexData(m);
      for (const key of ["positions", "normals", "uvs", "colors"] as const) expect(same(got[key], Float32Array.from(sink[key])), `${name} ${key}`).toBe(true);
      expect(same(got.indices, sink.indices), `${name} indices`).toBe(true);
      const old = new MeshClass("old", scene);
      old.setVerticesData(VertexBuffer.PositionKind, sink.positions, false, 3);
      old.refreshBoundingInfo();
      const [a, b] = [m, old].map((x) => x.getBoundingInfo().boundingBox);
      for (const k of ["x", "y", "z"] as const) {
        expect(a!.minimumWorld[k]).toBeCloseTo(b!.minimumWorld[k], 4);
        expect(a!.maximumWorld[k]).toBeCloseTo(b!.maximumWorld[k], 4);
      }
      old.dispose();
      expect([m.isPickable, m.isWorldMatrixFrozen, m.subMeshes.length]).toEqual([false, true, 1]);
    }
    expect(new Set(meshes().map((m) => m.material)).size).toBe(1);
    expect(meshes()[0]!.material).not.toBeNull();
    expect(meshes()).toHaveLength(3);
  });

  it("is there at once in the first frame and after a jump, as it was", () => {
    const first = setup();
    first.frame(0);
    expect(first.view.stats.meshes).toBe(3);
    expect(first.materials.light(ALCHEMIA_LAMP_KEY)).toBeDefined();
    count();
    // The metro and a teleport: all of it, the inside too, though it is not drawn there yet.
    const jump = setup();
    jump.frame(ALCHEMIA_DRAW - 5 + JUMP);
    jump.frame(ALCHEMIA_DRAW - 5);
    expect([jump.view.stats.meshes, jump.view.stats.insideTriangles > 0]).toEqual([2, true]);
    // A move just short of a jump: the outside, as it is drawn; the inside over the next frames.
    const step = setup();
    step.frame(ALCHEMIA_DRAW - 6 + STEP);
    expect(step.meshes()).toHaveLength(0);
    step.frame(ALCHEMIA_DRAW - 6);
    expect([step.view.stats.meshes, step.view.stats.insideTriangles]).toEqual([2, 0]);
    // The kit there only now, the eye where it was: all at once.
    const late = setup();
    late.box.kit = null;
    late.frame(ALCHEMIA_DRAW - 5);
    late.box.kit = setup().box.kit;
    late.frame(ALCHEMIA_DRAW - 5);
    expect(late.view.stats.insideTriangles).toBeGreaterThan(0);
  });

  it("is built by hand's steps only when it is drawn, then all of it", () => {
    const hand = setup();
    hand.frame(NEAR, Infinity);
    hand.frame(NEAR, Infinity);
    expect(hand.meshes()).toHaveLength(0);
    hand.frame(ALCHEMIA_DRAW - 1 - 10, Infinity);
    expect(hand.view.stats.insideTriangles).toBeGreaterThan(0);
  });

  it("goes in before the slices are done: the rest is finished in that frame", () => {
    count();
    const { view, frame, walkTo, meshes } = setup();
    walkTo(ALCHEMIA_DRAW + 5);
    frame(ALCHEMIA_DRAW - 1);
    expect(view.stats.insideTriangles).toBe(0);
    // Some 50 m in two frames, each short of a jump: the inside is drawn, so it is whole.
    for (let d = ALCHEMIA_DRAW - 20; d > 40; d -= STEP) frame(d);
    frame(40);
    expect(view.stats.meshes).toBe(3);
    const at = alchemiaGeometry(data);
    expect(view.stats.insideTriangles).toBe(at.inside.indices.length / 3);
    expect(meshes()).toHaveLength(3);
  });

  it("stops where the eye leaves and goes on when it is back, nothing twice", () => {
    count();
    const { view, frame, walkTo, meshes } = setup();
    const before = work;
    walkTo(NEAR);
    for (let k = 0; k < 9; k++) frame(NEAR);
    const begun = work;
    for (let d = NEAR + 10; d < 300; d += STEP) frame(d);
    expect(work).toBe(begun);
    expect(view.stats.meshes).toBe(0);
    walkTo(NEAR, 300);
    settle(frame, NEAR);
    const built = work - before;
    const at = alchemiaGeometry(data);
    // All of it at once is as many quads as the frames there and back wrote.
    expect(work - before - built).toBe(built);
    frame(ALCHEMIA_DRAW - 1);
    expect(view.stats).toEqual({ meshes: 2, triangles: (at.outside.indices.length + at.tiers.indices.length) / 3, insideTriangles: at.inside.indices.length / 3 });
    expect(meshes()).toHaveLength(3);
  });

  it("lets go of all it has under way or made, and can start anew", () => {
    count();
    const { scene, materials, view, eye, frame, walkTo, meshes } = setup(true);
    const geometries = scene.geometries.length;
    walkTo(NEAR);
    // Somewhere among the meshes: some of them made.
    for (let n = 0; meshes().length < 2; n++) {
      frame(NEAR);
      expect(n).toBeLessThan(200);
    }
    view.dispose();
    expect([meshes().length, scene.geometries.length]).toEqual([0, geometries]);
    Object.assign(eye, south(0));
    view.update();
    expect([view.stats.meshes, view.goods.shown]).toEqual([3, true]);
    view.dispose();
    expect([meshes().length, scene.geometries.length, materials.light(ALCHEMIA_LAMP_KEY)]).toEqual([0, geometries, undefined]);
  });

  it("bakes the shops' goods after the rest in slices, from their reach on, whole before the inside is drawn", () => {
    count();
    const { scene, view, frame, walkTo, meshes } = setup(true);
    // The front's storeys' south wall is at z = -2 (`FRONT_BOX`): the goods' reach from it.
    const reach = ALCHEMIA_CENTRE.z + 2 + FRONT_INSIDE_DRAW + 80;
    walkTo(reach + 1);
    settle(frame, reach + 1);
    expect(meshes()).toHaveLength(3);
    const frames: number[] = [];
    while (!scene.getMeshByName("alchemia-goods")?.getTotalIndices()) {
      frames.push(frame(reach - 1));
      expect(frames.length).toBeLessThan(200);
    }
    expect(Math.max(...frames)).toBeLessThan(2 * SLICE * PER_MS);
    expect(frames.length).toBeGreaterThan(10);
    expect(view.goods.shown).toBe(false);
    for (let d = reach - 1; d > 100; d -= STEP) expect(frame(d)).toBe(0);
    expect(frame(100)).toBe(0);
    expect(view.goods.shown).toBe(true);
    // The same as all the models put into one sink.
    const sink = new MeshSink();
    for (const p of toWorld([...GALLERY_DETAIL, ...FRONT_SHOP_DETAIL], { x: 0, y: 0, z: 0 })) bakeRoomDetail(sink, props, p, "high");
    const got = vertexData(scene.getMeshByName("alchemia-goods") as InstanceType<typeof MeshClass>);
    for (const key of ["positions", "normals", "uvs", "colors"] as const) expect(same(got[key], Float32Array.from(sink[key])), key).toBe(true);
    expect(same(got.indices, sink.indices)).toBe(true);
  });

  it("makes no mesh of goods the props files have no models of", () => {
    const { view, box, frame, meshes } = setup();
    box.props = { ...props, models: new Map() };
    frame(0);
    expect([meshes().length, view.goods.shown]).toEqual([3, false]);
    // Other files: their goods in the place of the ones there.
    for (let k = 0; k < 2; k++) {
      box.props = { ...props };
      frame(0);
      expect([meshes().length, view.goods.shown]).toEqual([4, true]);
    }
  });

  it("takes the frame's slice from the renderer, all at once in a game stepped by hand, and times it by the machine's clock", () => {
    const r = nullRenderer();
    const { alchemia, loading } = r as unknown as { alchemia: AlchemiaView; loading: { stepped: boolean } };
    const update = vi.spyOn(alchemia, "update");
    r.frame(1 / 60);
    r.frame(1);
    loading.stepped = true;
    r.frame(1 / 60);
    expect(update.mock.calls.map(([slice]) => slice)).toEqual([frameSlice(1000 / 60), frameSlice(1000), Infinity]);
    const { view, frame, meshes } = setup(false, null);
    frame(NEAR);
    frame(NEAR, 0);
    expect(meshes()).toHaveLength(0);
    frame(NEAR, 1e6);
    expect([meshes().length, view.stats.meshes]).toEqual([3, 0]);
  });

  it("starts anew on a new kit", () => {
    const { view, box, frame, meshes } = setup();
    frame(0);
    const old = meshes();
    box.kit = setup().box.kit;
    frame(0);
    expect(meshes()).toHaveLength(3);
    expect(meshes().some((m) => old.includes(m))).toBe(false);
    expect(meshes()[0]!.material).toBe(box.kit!.material);
    expect(view.stats.meshes).toBe(3);
  });
});
