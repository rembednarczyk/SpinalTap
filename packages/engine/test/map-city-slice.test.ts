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
 * start to Nabrzeże (four chunks in, the Old Town out) and back to Brama Krakowska (the Old Town's
 * buildings and its names in again).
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

describe("the map city's cells in a slice of the frame (ADR-0115 commit 5)", () => {
  it("are built nearest the player first, one a frame at least, and end as a flush of everything", () => {
    const whole = world(false);
    const sliced = world(true);
    for (const w of [whole, sliced]) {
      w.frames(2, START);
      w.settle(START);
    }
    expect(sliced.picture()).toEqual(whole.picture());
    sliced.log.length = 0;
    for (const stop of [QUAY, KANAL]) {
      for (const w of [whole, sliced]) w.settle(stop);
      expect(sliced.picture(), `at ${stop.x}, ${stop.z}`).toEqual(whole.picture());
    }
    // The jumps' frames: a slice of nothing builds one cell, the one nearest the player of those due.
    expect(sliced.log.length).toBeGreaterThan(20);
    for (const { built, due, at } of sliced.log) {
      expect(built.length).toBe(1);
      const nearest = Math.min(...due.map((c) => distanceToBox(at.x, at.z, c.bounds)));
      expect(distanceToBox(at.x, at.z, built[0]!.bounds)).toBe(nearest);
    }
    // The cells left wait in the loading bar's count.
    sliced.frames(1, QUAY);
    expect(sliced.city.waiting).toBeGreaterThan(0);
    whole.scene.dispose();
    sliced.scene.dispose();
  });
});
