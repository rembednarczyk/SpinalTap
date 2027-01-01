import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { StreetPropItem } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Mesh, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import type { FacadeFrame } from "../src/renderer/mapcity/facade-frame";
import { streamCells } from "../src/renderer/mapcity/cell-stream";
import { MAP_LOD } from "../src/renderer/mapcity/map-city";
import { MapCells } from "../src/renderer/mapcity/map-cells";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { StreetProps } from "../src/renderer/mapcity/street-props";

/**
 * In a game stepped by hand (tests that `freeze` and `step`) the near cells' detail and the street furniture build whole
 * in one frame, as the cells' queue does (#1355): in slices, two cells a frame, a teleport's shot under SwiftShader waited
 * 7-9 frames of some 2 s on them (ADR-0134 stage 1's night shot ran out of CI's 90 s).
 */
describe("the city's detail in a game stepped by hand", () => {
  /** Six cells round the eye, each with a facade to build in detail. */
  const cellsRound = () => {
    const cells = new MapCells(new MapEntries());
    for (const key of ["0:0", "1:0", "0:1", "-1:0", "0:-1", "1:1"]) {
      const c = cells.cellOf(key);
      c.dirty = false;
      c.frames = [{} as FacadeFrame];
    }
    return cells;
  };
  const eye = { x: 10, y: 2, z: 10 };
  const build = (c: { near: Mesh | null }) => {
    c.near = { setEnabled: () => {}, dispose: () => {} } as unknown as Mesh;
  };

  it("builds every near cell due in one frame, two a frame in play", () => {
    const played = cellsRound();
    let built = 0;
    const waiting = streamCells(played.all.values(), eye, MAP_LOD.high, (c) => (build(c), built++));
    expect(built).toBe(2);
    expect(waiting).toBe(4);
    const stepped = cellsRound();
    built = 0;
    expect(streamCells(stepped.all.values(), eye, MAP_LOD.high, (c) => (build(c), built++), Infinity, Infinity)).toBe(0);
    expect(built).toBe(6);
  });

  it("bakes a street furniture block in one update, not over a frame's slices", () => {
    // A millisecond a reading: a frame's slice bakes some parts of the block.
    let t = 0;
    const make = () => {
      const scene = new Scene(new NullEngine());
      return new StreetProps({ scene, materials: new ToonMaterials(scene), quality: "low", now: () => t++ });
    };
    const pieces = Array.from({ length: 120 }, (_, i): StreetPropItem => ({ prop: i % 2 ? "bollard" : "bench", x: 10 + (i % 12) * 3, y: 0, z: 10 + Math.floor(i / 12) * 3, yaw: 0, variant: 0 }));
    const [sliced, whole] = [make(), make()];
    for (const p of [sliced, whole]) {
      p.spawn(1, pieces, { x: 0, y: 0, z: 0 });
      p.flush();
    }
    const near = { x: 20, y: 2, z: 20 };
    sliced.update(near);
    whole.update(near, "whole");
    expect(sliced.waiting).toBe(1);
    expect(whole.waiting).toBe(0);
    expect(whole.stats.groups).toBe(1);
  });
});
