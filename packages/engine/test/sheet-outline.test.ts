import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it, vi } from "vitest";
import { FreeCamera, type Mesh, MeshBuilder, Scene, StandardMaterial, Vector3 } from "../src/babylon";
import { IMPORTED_OUTLINE_WIDTH, SHEET_GLASS_WIDTH, SHEET_HAIR_WIDTH, SHEET_OUTLINE_WIDTH, drawSheetLinesBehind, glassWidth, stepsBehind } from "../src/npr/outline";

import { ToonMaterials } from "../src/npr/toon-material";

/** The drawn lines of the sheet shading (ADR-0142 C2): how wide they are and where they lie. */

describe("the line round a pair of glasses", () => {
  it("is as wide as three quarters of a pixel of 720 lines, 2.5 mm at most, and gone between 3.2 and 5 m", () => {
    // One metre off a lens of 1 a pixel is 1/360 m.
    expect(glassWidth(0.5, 1)).toBeCloseTo((0.75 * 0.5) / 360, 8);
    expect(glassWidth(1.15, 1)).toBeLessThan(SHEET_GLASS_WIDTH);
    expect([1.25, 3.15].map((d) => glassWidth(d, 1))).toEqual([SHEET_GLASS_WIDTH, SHEET_GLASS_WIDTH]);
    expect(glassWidth(3.4, 1)).toBeLessThan(SHEET_GLASS_WIDTH);
    expect(glassWidth(4.1, 1)).toBeCloseTo(SHEET_GLASS_WIDTH / 2, 8);
    expect(glassWidth(4.9, 1)).toBeGreaterThan(0);
    expect([5, 9].map((d) => glassWidth(d, 1))).toEqual([0, 0]);
    // A longer lens has smaller pixels.
    expect(glassWidth(0.5, 2)).toBeCloseTo(glassWidth(0.5, 1) / 2, 8);
  });
});

describe("the widths", () => {
  it("are 3 mm round the body, 3.5 round the hair and 2.5 at most round glasses, and 6 in today's shading", () => {
    expect([IMPORTED_OUTLINE_WIDTH, SHEET_OUTLINE_WIDTH, SHEET_HAIR_WIDTH, SHEET_GLASS_WIDTH]).toEqual([0.006, 0.003, 0.0035, 0.0025]);
  });
  it("are drawn behind only in the sheet shading: today's renderer of lines stays as it is", () => {
    const drawnBy = (sheet: boolean) => { const scene = new Scene(new NullEngine()), own = scene.getOutlineRenderer().render; new ToonMaterials(scene, undefined, null, undefined, true, sheet); return scene.getOutlineRenderer().render === own; };
    expect([drawnBy(false), drawnBy(true)]).toEqual([true, false]);
  });
});

describe("the lines that lie behind", () => {
  it("are so many steps of the depth buffer back: fewer the farther the eye, more the farther the near plane", () => {
    expect(stepsBehind(0.15, 2, 0.1)).toBeCloseTo((0.15 * 0.1 * 2 ** 24) / 4, 6);
    expect(stepsBehind(0.15, 4, 0.1)).toBeCloseTo(stepsBehind(0.15, 2, 0.1) / 4, 6);
    expect(stepsBehind(0.15, 2, 0.2)).toBeCloseTo(stepsBehind(0.15, 2, 0.1) * 2, 6);
  });

  /** What the outline renderer was told when it drew a box whose line is this wide, `d` metres from the eye, and what was left after. */
  const drawn = (width: number, d = 2) => {
    const scene = new Scene(new NullEngine());
    const camera = new FreeCamera("eye", new Vector3(0, 0, -d), scene);
    camera.minZ = 0.1;
    scene.activeCamera = camera;
    camera.getViewMatrix(true);
    const box: Mesh = MeshBuilder.CreateBox("box", { size: 0.2 }, scene);
    box.material = new StandardMaterial("m", scene);
    box.outlineWidth = width;
    box.computeWorldMatrix(true);
    const lines = scene.getOutlineRenderer(), engine = scene.getEngine(), before = [lines.zOffset, lines.zOffsetUnits];
    const seen: { units: number; width: number; states: unknown[][] }[] = [];
    const states = vi.spyOn(engine, "setState");
    lines.render = () => void seen.push({ units: lines.zOffsetUnits, width: box.outlineWidth, states: states.mock.calls.map((c) => [...c]) });
    drawSheetLinesBehind(scene);
    lines.render(box.subMeshes[0]!, {} as never, false);
    expect([lines.zOffset, lines.zOffsetUnits, box.outlineWidth]).toEqual([...before, width]);
    return { ...seen[0]!, all: states.mock.calls.length, last: states.mock.calls.at(-1), before: before[1] };
  };

  it("have the far side alone, but for the hair's, which has both, and the material's own culling is back after", () => {
    for (const width of [SHEET_OUTLINE_WIDTH, SHEET_HAIR_WIDTH, SHEET_GLASS_WIDTH]) {
      const { states, last } = drawn(width);
      expect([states[0]![0], states[0]![4]]).toEqual([width !== SHEET_HAIR_WIDTH, false]);
      expect(last![0]).toBe(true);
    }
  });

  it("are 15 cm behind round the hair, 3 mm round glasses, and where they are round the rest", () => {
    expect(drawn(SHEET_HAIR_WIDTH).units).toBeCloseTo(-stepsBehind(0.15, 2, 0.1), 0);
    expect(drawn(SHEET_GLASS_WIDTH).units).toBeCloseTo(-stepsBehind(0.003, 2, 0.1), 0);
    const body = drawn(SHEET_OUTLINE_WIDTH);
    expect(body.units).toBe(body.before);
    expect(drawn(SHEET_GLASS_WIDTH, 6).width).toBe(0);
  });

  it("leave every other line to the renderer as it was", () => {
    const { states, all } = drawn(0.018);
    expect([states.length, all]).toEqual([0, 0]);
  });
});
