import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { CellBuilder, type CellBuilderDeps } from "../src/renderer/mapcity/cell-builder";
import { MapCells, releaseCell } from "../src/renderer/mapcity/map-cells";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { overheadOf } from "../src/renderer/mapcity/facade2077/taken";
import { clinicCell } from "./facade2077-fixture";

/**
 * The clinic's cell with the fronts of 2077 (ADR-0143, P3a) as the game builds it: they are planned once, with its far
 * mesh, and the near mesh, built in the frame the cell comes near and again when the props load, takes them ready.
 */

const build = (facades: boolean, lite = false) => {
  const scene = new Scene(new NullEngine());
  const { entries } = clinicCell();
  const builder = new CellBuilder({
    scene, entries, shadow: null, lite, materials: new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, facades }),
    signs: { material: null, slotFor: () => null, release: () => {} }, water: { material: null }, siteTexts: () => ({}), fara: () => ({ lit: false, kagami: false, vigil: false }), allowsName: () => false,
  } as unknown as CellBuilderDeps);
  const cell = new MapCells(entries).cellOf("2:-1");
  for (const [id, b] of entries.buildings) if (b.cell === cell.key && b.ring.every((p) => p.x > 256 && p.x < 384 && p.z > -128 && p.z < 0)) cell.buildings.add(id);
  builder.cell(cell);
  return { builder, cell };
};

describe("the fronts of 2077 in the clinic's cell (ADR-0143, P3a)", () => {
  it("are planned when the cell is framed, and stand in its near mesh each time it is built", { timeout: 20_000 }, () => {
    const off = build(false);
    expect(off.cell.fronts).toBeNull();
    off.builder.near(off.cell, null, () => []);
    const { builder, cell } = build(true);
    const fronts = cell.fronts!;
    expect(fronts.built.size).toBeGreaterThan(8);
    const own = fronts.sink.vertexCount;
    expect(own).toBeGreaterThan(10_000);
    for (let i = 0; i < 2; i++) {
      builder.near(cell, null, () => []);
      // All of them, less the few air conditioners and dishes they push out (boxes here, without the props' models).
      const more = cell.near!.getTotalVertices() - off.cell.near!.getTotalVertices();
      expect(more).toBeLessThan(own);
      expect(more).toBeGreaterThan(own - 1000);
      expect(cell.fronts).toBe(fronts);
      expect(fronts.sink.vertexCount).toBe(own);
    }
    releaseCell(cell);
    expect(cell.fronts).toBeNull();
  });

  it("are the light ones on a phone", { timeout: 20_000 }, () => {
    const { cell } = build(true, true);
    const of = (lite: boolean) => planFronts2077(cell.frames, lite, overheadOf(cell.spans, clinicCell().entries.drawnGround)).sink.vertexCount;
    expect(cell.fronts!.sink.vertexCount).toBe(of(true));
    expect(of(true)).toBeLessThan(of(false) / 4);
  });
});
