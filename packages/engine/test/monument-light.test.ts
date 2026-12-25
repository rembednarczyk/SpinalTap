import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { MONUMENT_MARK } from "../src/npr/dusk-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { MeshSink } from "../src/renderer/mesh-sink";
import { CellBuilder, type CellBuilderDeps } from "../src/renderer/mapcity/cell-builder";
import { planFarSolids, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import type { FacadeFrame } from "../src/renderer/mapcity/facade-frame";
import { ROOF_STYLE } from "../src/renderer/mapcity/facade-style";
import { type LandmarkFrame, landmarkAt } from "../src/renderer/mapcity/landmarks";
import { MapCells } from "../src/renderer/mapcity/map-cells";
import { clinicCell } from "./facade2077-fixture";
import { cityAround, data } from "./landmark-fixture";

/** The dusk look's mark on the landmarks (ADR-0143 P1b): the Brama Krakowska keeps the night's light, without a browser. */

const { near, frameOf } = cityAround(472.6, -91.2);
const TOWER = "w617597407";
const plans = {
  near: (sink: MeshSink, f: FacadeFrame) => planNearFrames(sink, [f], true, undefined, () => []),
  far: (sink: MeshSink, f: FacadeFrame) => planFarSolids(sink, [f]),
};
const styles = (sink: MeshSink): number[] => sink.uvs2.filter((_, i) => i % 2 === 1);

describe("the light on the monuments", () => {
  it.each(["near", "far"] as const)("marks every vertex of a landmark's %s mesh in the look, and not one without it", (lod) => {
    const [plain, lit] = [new MeshSink(), new MeshSink()];
    plans[lod](plain, frameOf(TOWER));
    plans[lod](lit, { ...frameOf(TOWER), lit: true } as FacadeFrame);
    expect(styles(plain).length).toBeGreaterThan(20);
    expect(Math.max(...styles(plain))).toBeLessThan(MONUMENT_MARK);
    expect(styles(lit)).toEqual(styles(plain).map((s) => s + MONUMENT_MARK));
    expect({ ...lit, uvs2: [] }).toEqual({ ...plain, uvs2: [] });
  });

  it("leaves the houses round it unmarked in the same mesh, planned before it and after it", () => {
    const house = near.map((b) => frameOf(b.id)).find((f) => !("landmark" in f))!;
    const [alone, all] = [new MeshSink(), new MeshSink()];
    plans.near(alone, house);
    planNearFrames(all, [house, { ...frameOf(TOWER), lit: true } as FacadeFrame, house], true, undefined, () => []);
    const n = styles(alone).length;
    expect(styles(all).slice(0, n)).toEqual(styles(alone));
    expect(styles(all).slice(-n)).toEqual(styles(alone));
    expect(Math.min(...styles(all).slice(n, -n))).toBeGreaterThan(MONUMENT_MARK - 1);
  });

  it("is the first power of two over the styles a wall and a roof carry, their shop front's bit on", () => {
    expect(MONUMENT_MARK).toBeGreaterThan(ROOF_STYLE + 1);
    expect(MONUMENT_MARK / 2).toBeLessThanOrEqual(ROOF_STYLE);
    expect(Math.log2(MONUMENT_MARK) % 1).toBe(0);
  });

  it.each([true, false])("asks for it with the dusk in the look and for nothing without it (%s)", (dusk) => {
    const scene = new Scene(new NullEngine());
    const { entries } = clinicCell();
    const [id, house] = [...entries.buildings].find(([, b]) => b.cell === "2:-1" && b.ring.length === 4)!;
    const tower = data(TOWER);
    entries.buildings.set(id, { ...house, landmark: landmarkAt(tower.x, tower.z, tower.outline.length / 2) });
    const builder = new CellBuilder({
      scene, entries, shadow: null, lite: true, materials: new ToonMaterials(scene, undefined, null, { ...TODAY_LOOK, dusk }),
      signs: { material: null, slotFor: () => null, release: () => {} }, water: { material: null }, siteTexts: () => ({}), fara: () => ({ lit: false, kagami: false, vigil: false }), allowsName: () => true,
    } as unknown as CellBuilderDeps);
    const cell = new MapCells(entries).cellOf("2:-1");
    cell.buildings.add(id);
    builder.cell(cell);
    expect(cell.frames).toHaveLength(1);
    expect("landmark" in cell.frames[0]!).toBe(true);
    expect((cell.frames[0] as LandmarkFrame).lit ?? false).toBe(dusk);
  });
});
