import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { RenderPort } from "@seki/core";
import { ScenerySync, WORLD_SCENERY_CATALOG, groundY, metroStation } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { RawTexture, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import type { Cell } from "../src/renderer/mapcity/map-cells";
import { MapCity, type MapView } from "../src/renderer/mapcity/map-city";
import { distanceToBox } from "../src/renderer/mapcity/polygon";

/**
 * ADR-0115 commit 5: `MapCity.flush` with a slice of the frame builds the cells due nearest the
 * player first, at least one a frame, and leaves the rest for the next frames; once the queue is
 * through, the city is the one a flush of everything builds, plaques' names too. The way: from the
 * start to Nabrzeże (four chunks in, the Old Town out), and from Nabrzeże to Brama Krakowska (the
 * Old Town's buildings and its names in again).
 */

const START = { x: 319.6, z: -64.9 };
const QUAY = { x: 2690, z: 100 };
const KANAL = metroStation("kanal").arrival;

/** The city's buildings streamed by the scenery's rings: the plaques' names come from them, and the ground would only make it slow. */
const world = (sliced: boolean) => {
  const scene = new Scene(new NullEngine());
  const city = new MapCity({ scene, materials: new ToonMaterials(scene), shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene), now: () => 0 });
  let calls = 0;
  const port = {
    spawn: (id, view, t) => {
      calls++;
      if (view.kind === "building") city.spawn(id, view as MapView, t.position);
    },
    despawn: (id) => {
      calls++;
      city.despawn(id);
    },
  } as Partial<RenderPort> as RenderPort;
  const sync = new ScenerySync(port, WORLD_SCENERY_CATALOG);
  const cells = (city as unknown as { cells: Map<string, Cell> }).cells;
  const due = () => [...cells.values()].filter((c) => c.dirty || c.signsDirty);
  /** The cells due before each sliced frame and those of them it built (or let go, left empty). */
  const log: { built: Cell[]; due: Cell[]; at: { x: number; z: number } }[] = [];
  /** Renderer frames at `at` (`BabylonRenderer.frame`): the rings, the flush (a slice of nothing: one cell), the update. */
  const frames = (n: number, at: { x: number; z: number }) => {
    const eye = { ...at, y: groundY(at.x, at.z) + 1.7 };
    for (let f = 0; f < n; f++) {
      sync.sync(at, []);
      const before = due();
      city.flush(sliced ? 0 : Infinity, at);
      if (sliced && before.length > 0) log.push({ built: before.filter((c) => !c.dirty && !c.signsDirty), due: before, at });
      city.update(1 / 60, eye, false, null, eye, eye);
    }
  };
  /** Until the rings and the queue are through: a frame with no views coming or going and no cell due. */
  const settle = (at: { x: number; z: number }) => {
    let quiet = false;
    for (let f = 0; f < 600 && !quiet; f++) {
      calls = 0;
      frames(1, at);
      quiet = calls === 0 && due().length === 0;
    }
    expect(quiet).toBe(true);
  };
  /** What each cell draws: its plaques' names and the shape of its far, sign, ground and water meshes. */
  const picture = () => {
    const sum = (m: Cell["far"]) => {
      const p = m?.getVerticesData("position");
      if (!p) return "none";
      let s = 0;
      for (let i = 0; i < p.length; i += 3) s += p[i]! * 1.3 + p[i + 1]! * 0.7 + p[i + 2]!;
      return `${p.length / 3}:${s.toFixed(2)}`;
    };
    return new Map([...cells].map(([k, c]) => [k, `${[...c.names].sort().join("|")} far ${sum(c.far)} signs ${sum(c.signs)} ground ${sum(c.ground)} water ${sum(c.water)}`]));
  };
  return { scene, city, frames, settle, picture, log, cells };
};

/** The jumps' frames: a slice of nothing builds one cell, the one nearest the player of those due. */
const nearestFirst = (log: ReturnType<typeof world>["log"]) => {
  expect(log.length).toBeGreaterThan(20);
  for (const { built, due, at } of log) {
    expect(built.length).toBe(1);
    const nearest = Math.min(...due.map((c) => distanceToBox(at.x, at.z, c.bounds)));
    expect(distanceToBox(at.x, at.z, built[0]!.bounds)).toBe(nearest);
  }
};

/**
 * A jump from `from` to `to` in a city that flushes everything and in one that flushes a slice of
 * the frame: the same picture at both ends, and the jump's cells nearest the player first. Two
 * jumps, two tests (each of its own 20 s, the job „Unit test time”).
 */
const jump = (from: { x: number; z: number }, to: { x: number; z: number }) => {
  const whole = world(false);
  const sliced = world(true);
  for (const w of [whole, sliced]) {
    w.frames(2, from);
    w.settle(from);
  }
  expect(sliced.picture()).toEqual(whole.picture());
  sliced.log.length = 0;
  for (const w of [whole, sliced]) w.settle(to);
  expect(sliced.picture(), `at ${to.x}, ${to.z}`).toEqual(whole.picture());
  nearestFirst(sliced.log);
  return { whole, sliced };
};

describe("the map city's cells in a slice of the frame (ADR-0115 commit 5)", () => {
  it("are built nearest the player first, one a frame at least, and end as a flush of everything: out of the Old Town", () => {
    const { whole, sliced } = jump(START, QUAY);
    // The cells left wait in the loading bar's count.
    sliced.frames(1, START);
    expect(sliced.city.waiting).toBeGreaterThan(0);
    whole.scene.dispose();
    sliced.scene.dispose();
  });

  it("are built nearest the player first and end as a flush of everything, plaques' names too: back into the Old Town", () => {
    const { whole, sliced } = jump(QUAY, KANAL);
    whole.scene.dispose();
    sliced.scene.dispose();
  });

  it("count as waiting once the names chosen changed, though the flush before had built every one (ADR-0142 C4)", () => {
    const w = world(false);
    // A game stepped by hand, as the scenes of the perf budget: all else is built in the frame it comes.
    w.city.pace = "whole";
    w.frames(2, START);
    w.settle(START);
    expect(w.city.waiting).toBe(0);
    // In the first frame at the new place the cells come and are built, and its update chooses other names: their signs are of the next frame, and the wet probe's render after it.
    w.frames(1, KANAL);
    const marked = [...w.cells.values()].filter((c) => c.signsDirty).length;
    expect(marked).toBeGreaterThan(0);
    expect([...w.cells.values()].some((c) => c.dirty)).toBe(false);
    expect(w.city.waiting).toBe(marked);
    w.settle(KANAL);
    expect(w.city.waiting).toBe(0);
    // And a cell touched since the last flush, before the next one.
    [...w.cells.values()][0]!.dirty = true;
    expect(w.city.waiting).toBe(1);
    w.scene.dispose();
  });
});
