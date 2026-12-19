import type * as Sim from "@seki/sim";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Cell } from "../src/renderer/mapcity/map-cells";
import type { MapCity } from "../src/renderer/mapcity/map-city";
import { START_REACH } from "../src/renderer/renderer-loading";
import type * as NullRenderer from "./fixtures/null-renderer";
import { START } from "./fixtures/tile-ghosts";

/**
 * G-1538: a fixed camera that moves (the Lublin preview's orbit, its keys and `api.view`) brings the cells it reaches
 * in the frames' slices, nearest it first, as the game does: before, every cell coming within its reach was built in
 * one frame. Its first frame, before the plaques' names are chosen, still builds every cell within reach at once (G-1121).
 */

/** The title's camera over Plac Litewski, and a chunk under it and one some 800 m east of it (`renderer-title-city`). */
const EYE = { x: 146, y: 2.2, z: -49 };
const AT = { x: 232, y: 3.5, z: -64 };
const CHUNKS = ["krakowskie-1-0", "podzamcze-2-0"];

const from = (c: Pick<Cell, "bounds">, eye: { x: number; z: number }) => Math.hypot(Math.max(c.bounds.minX - eye.x, 0, eye.x - c.bounds.maxX), Math.max(c.bounds.minZ - eye.z, 0, eye.z - c.bounds.maxZ));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the map city behind a fixed camera that moves (G-1538)", () => {
  it("builds the cells the camera comes to reach in the frames' slices, nearest it first", async () => {
    const sim = (await import("@seki/sim")) as typeof Sim;
    const { nullRenderer } = (await import("./fixtures/null-renderer")) as typeof NullRenderer;
    const renderer = nullRenderer();
    const game = sim.WORLD_SCENERY_CATALOG;
    const catalog: Sim.SceneryCatalog = { chunks: () => game.chunks().filter((c) => CHUNKS.includes(c.id)), itemsOf: (c, t) => game.itemsOf(c, t), viewId: (c, t, i) => game.viewId(c, t, i) };
    const sync = new sim.ScenerySync(renderer, catalog);
    const cells = () => [...((renderer as unknown as { map: { current: MapCity } }).map.current as unknown as { cells: Map<string, Cell> }).cells.values()];
    // A clock that spends a frame's slice on every cell: a slice builds one.
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => (now += 1000));
    renderer.rig.setReferenceView(EYE, AT);
    sync.sync(START, []);
    renderer.frame(1 / 60);
    const near = cells().filter((c) => from(c, EYE) <= START_REACH);
    expect(near.length).toBeGreaterThan(0);
    expect(near.filter((c) => c.dirty).map((c) => c.key)).toEqual([]);
    const beyond = cells().filter((c) => c.dirty);
    expect(beyond.length).toBeGreaterThan(2);
    // The camera jumps east over the cells it did not reach (keys 1 to 8 in the preview), as the preview sets it every frame.
    const b = beyond[0]!.bounds;
    const eye = { x: (b.minX + b.maxX) / 2, y: 60, z: (b.minZ + b.maxZ) / 2 };
    const reached = beyond.filter((c) => from(c, eye) <= START_REACH);
    expect(reached.length).toBeGreaterThan(2);
    const built: number[] = [];
    for (let f = 0; f < 2 * cells().length && reached.some((c) => c.dirty); f++) {
      const due = reached.filter((c) => c.dirty);
      renderer.rig.setReferenceView(eye, { x: eye.x + 50, y: 0, z: eye.z });
      renderer.frame(1 / 60);
      const done = due.filter((c) => !c.dirty);
      built.push(done.length);
      const nearest = Math.min(...due.map((c) => from(c, eye)));
      expect(done.map((c) => from(c, eye))).toEqual([nearest]);
    }
    expect(built).toEqual(reached.map(() => 1));
  });

  it("keeps every cell's signs on a title that does not move, the names chosen round it rebuilding them at once, and slices once it moves", async () => {
    const sim = (await import("@seki/sim")) as typeof Sim;
    const { nullRenderer } = (await import("./fixtures/null-renderer")) as typeof NullRenderer;
    const renderer = nullRenderer();
    const game = sim.WORLD_SCENERY_CATALOG;
    // The chunks round the title's camera: cells with plaques' names some 330-370 m from it (the verifier's probe), and one
    // beyond its reach before and after the move, whose cells wait due all along: the move's own flush finds cells due.
    const ids = [...game.chunks().filter((c) => from(c, EYE) <= 350).map((c) => c.id), "podzamcze-2-2"];
    // Only their buildings, which hold the plaques and give the cells the same keys: the grounds draped over the terrain
    // were three quarters of the test's time (#1854) and hold no names. The views keep their ids in the game's catalog.
    const kept = (c: string, t: Sim.SceneryTier) => game.itemsOf(c, t).flatMap((s, i) => (s.view.kind === "building" ? [i] : []));
    const catalog: Sim.SceneryCatalog = { chunks: () => game.chunks().filter((c) => ids.includes(c.id)), itemsOf: (c, t) => kept(c, t).map((i) => game.itemsOf(c, t)[i]!), viewId: (c, t, i) => game.viewId(c, t, kept(c, t)[i]!) };
    const sync = new sim.ScenerySync(renderer, catalog);
    const cells = () => [...((renderer as unknown as { map: { current: MapCity } }).map.current as unknown as { cells: Map<string, Cell> }).cells.values()];
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => (now += 1000));
    renderer.rig.setReferenceView(EYE, AT);
    sync.sync(START, []);
    renderer.frame(1 / 60);
    const signed = cells().filter((c) => c.signs !== null).map((c) => c.key);
    expect(signed.length).toBeGreaterThan(0);
    // The next frames choose the names round the camera: the cells whose names change rebuild their signs, none goes without.
    const gone: number[] = [];
    for (let f = 0; f < 12; f++) {
      renderer.rig.setReferenceView(EYE, AT);
      renderer.frame(1 / 60);
      gone.push(cells().filter((c) => c.signs === null && signed.includes(c.key)).length);
    }
    expect(gone).toEqual(gone.map(() => 0));
    expect(cells().filter((c) => from(c, EYE) <= START_REACH && (c.dirty || c.signsDirty))).toEqual([]);
    // Once it moves (300 m east, the preview's keys), the cells come in slices again, also those its update marks after the move's flush.
    const eye = { x: EYE.x + 300, y: 60, z: EYE.z };
    const built: number[] = [];
    const due = () => cells().filter((c) => c.dirty || c.signsDirty);
    for (let f = 0; f < 2 * cells().length && (f < 2 || due().some((c) => from(c, eye) <= START_REACH)); f++) {
      const before = due();
      renderer.rig.setReferenceView(eye, { x: eye.x + 50, y: 0, z: eye.z });
      renderer.frame(1 / 60);
      built.push(before.filter((c) => !c.dirty && !c.signsDirty).length);
    }
    expect(built.filter((n) => n > 0).length).toBeGreaterThan(2);
    expect(Math.max(...built)).toBe(1);
  });
});
