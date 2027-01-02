import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it, vi } from "vitest";
import { FreeCamera, type Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3 } from "../src/babylon";
import { COAT_OUTLINE_WIDTH, IMPORTED_OUTLINE_WIDTH, SHEET_GLASS_WIDTH, SHEET_HAIR_WIDTH, SHEET_OUTLINE_WIDTH, drawSheetLinesBehind, glassWidth, lineShare, stepsBehind } from "../src/npr/outline";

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
  const drawn = (width: number, part = "", d = 2) => {
    const scene = new Scene(new NullEngine());
    const camera = new FreeCamera("eye", new Vector3(0, 0, -d), scene);
    camera.minZ = 0.1;
    scene.activeCamera = camera;
    camera.getViewMatrix(true);
    const box: Mesh = MeshBuilder.CreateBox("box", { size: 0.2 }, scene);
    box.material = new StandardMaterial("m", scene);
    box.outlineWidth = width;
    if (part) box.metadata = { toonSource: { preset: "importedCoat", source: { part } } };
    box.computeWorldMatrix(true);
    const lines = scene.getOutlineRenderer(), engine = scene.getEngine();
    [lines.zOffset, lines.zOffsetUnits] = [0.5, 7];
    const before = [lines.zOffset, lines.zOffsetUnits];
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

  it("are 15 cm behind round the hair, 3 mm round glasses, 3 cm round the skin and where they are round the rest", () => {
    expect(drawn(SHEET_HAIR_WIDTH).units).toBeCloseTo(-stepsBehind(0.15, 2, 0.1), 0);
    expect(drawn(SHEET_GLASS_WIDTH).units).toBeCloseTo(-stepsBehind(0.003, 2, 0.1), 0);
    const body = drawn(SHEET_OUTLINE_WIDTH);
    expect(body.units).toBe(body.before);
    expect(drawn(SHEET_OUTLINE_WIDTH, "skin").units).toBeCloseTo(-stepsBehind(0.03, 2, 0.1), 0);
    expect(drawn(SHEET_OUTLINE_WIDTH, "torso").units).toBe(body.before);
  });

  it("leave every other line to the renderer as it was", () => {
    const { states, all } = drawn(0.018);
    expect([states.length, all]).toEqual([0, 0]);
  });
});

describe("the lines of a figure farther off", () => {
  const TORSO = { toonSource: { preset: "importedCharacter", source: { tone: "cloth" } } };
  it("are whole from 0.36 of a pixel, gone at 0.22, and go out smoothly between", () => {
    // 3 mm under a lens of 2 in a picture of 720 lines: 2.16 / d of a pixel.
    const at = (px: number) => lineShare(2.16 / px, 2, 720);
    expect([at(0.75), at(0.37)]).toEqual([1, 1]);
    expect([at(0.21), at(0.1)]).toEqual([0, 0]);
    expect(at(0.29)).toBeCloseTo(0.5, 6);
    expect([at(0.35), at(0.23)].map((s) => s > 0 && s < 1)).toEqual([true, true]);
    expect(at(0.35)).toBeGreaterThan(0.98);
    expect(at(0.23)).toBeLessThan(0.02);
    // Half the lens or half the lines is twice as far.
    expect(lineShare(8, 1, 720)).toBeCloseTo(lineShare(16, 2, 720), 9);
    expect(lineShare(8, 2, 360)).toBeCloseTo(lineShare(16, 2, 720), 9);
  });

  it("go out nearer on low: whole from 0.55 of a pixel, gone at 0.4", () => {
    const at = (px: number) => lineShare(2.16 / px, 2, 720, false);
    expect([at(0.56), at(0.39)]).toEqual([1, 0]);
    expect([at(0.54), at(0.41)].map((s) => s > 0 && s < 1)).toEqual([true, true]);
    expect(at(0.475)).toBeCloseTo(0.5, 6);
  });

  it("know low by the line-art pass it goes without", () => {
    /** The line of a figure five metres off in the materials of a picture of 720 lines. */
    const drawnWith = (lineArt: boolean) => {
      const scene = new Scene(new NullEngine({ renderWidth: 1280, renderHeight: 720, textureSize: 512, deterministicLockstep: false, lockstepMaxSteps: 1 })), seen: number[] = [];
      const camera = new FreeCamera("eye", new Vector3(0, 0, -5.5), scene), mesh: Mesh = MeshBuilder.CreateBox("torso", { size: 0.2 }, scene);
      camera.fov = 0.9;
      camera.getViewMatrix(true);
      mesh.computeWorldMatrix(true);
      mesh.material = new StandardMaterial("m", scene);
      [mesh.metadata, mesh.outlineWidth] = [TORSO, SHEET_OUTLINE_WIDTH];
      scene.getOutlineRenderer().render = () => void seen.push(mesh.outlineWidth);
      new ToonMaterials(scene, undefined, null, undefined, lineArt);
      scene.getOutlineRenderer().render(mesh.subMeshes[0]!, {} as never, false);
      return seen;
    };
    expect(drawnWith(true)).toEqual([SHEET_OUTLINE_WIDTH]);
    expect(drawnWith(false)[0]).toBeLessThan(SHEET_OUTLINE_WIDTH / 4);
  });

  /** A figure with one mesh, 1.5 m up on a bone, in a picture of 720 lines: the widths its line was drawn with, a frame each `at` metres off. */
  const figure = (width = SHEET_OUTLINE_WIDTH, metadata: object | null = TORSO) => {
    const scene = new Scene(new NullEngine({ renderWidth: 1280, renderHeight: 720, textureSize: 512, deterministicLockstep: false, lockstepMaxSteps: 1 }));
    const camera = new FreeCamera("eye", new Vector3(0, 0, -2), scene);
    camera.minZ = 0.1;
    camera.fov = 0.9;
    const root = new TransformNode("figure", scene), bone = new TransformNode("bone", scene), mesh: Mesh = MeshBuilder.CreateBox("torso", { size: 0.2 }, scene);
    bone.parent = root;
    mesh.parent = bone;
    bone.position.set(0, 1.5, 0);
    mesh.material = new StandardMaterial("m", scene);
    [mesh.metadata, mesh.renderOutline, mesh.outlineWidth] = [metadata, true, width];
    const lines = scene.getOutlineRenderer(), seen: number[] = [];
    lines.render = () => void seen.push(mesh.outlineWidth);
    drawSheetLinesBehind(scene);
    const at = (d: number): number[] => {
      camera.position.z = -d;
      camera.getViewMatrix(true);
      camera.getProjectionMatrix(true);
      for (const n of [root, bone, mesh]) n.computeWorldMatrix(true);
      seen.length = 0;
      lines.render(mesh.subMeshes[0]!, {} as never, false);
      return [...seen];
    };
    return { at, camera, mesh, root };
  };

  it("are there from two metres, not drawn at all from twenty, and back as the eye comes back", () => {
    const { at, mesh } = figure();
    expect(at(2)).toEqual([SHEET_OUTLINE_WIDTH]);
    expect(at(20)).toEqual([]);
    // The scanner, the fade by the camera and the loading screen go by these two: they stay as they were.
    expect([mesh.renderOutline, mesh.outlineWidth]).toEqual([true, SHEET_OUTLINE_WIDTH]);
    expect(at(2)).toEqual([SHEET_OUTLINE_WIDTH]);
  });

  it("are thinner on the way out, never in one go", () => {
    const { at } = figure();
    const way = Array.from({ length: 1201 }, (_, i) => at(3 + i / 100)[0] ?? 0);
    expect([way[0], way.at(-1)]).toEqual([SHEET_OUTLINE_WIDTH, 0]);
    // A centimetre of the way takes under a hundredth of the line.
    for (let i = 1; i < way.length; i++) expect(way[i - 1]! - way[i]!).toBeGreaterThanOrEqual(0);
    expect(Math.max(...way.slice(1).map((w, i) => way[i]! - w))).toBeLessThan(SHEET_OUTLINE_WIDTH / 100);
  });

  it("come back with the sights up: a longer lens brings them nearer", () => {
    const { at, camera } = figure();
    expect(at(16)).toEqual([]);
    camera.fov = 0.3;
    expect(at(16)).toEqual([SHEET_OUTLINE_WIDTH]);
  });

  it("go out by where the figure stands, not by the mesh: all of them at once", () => {
    const near = figure(), far = figure(SHEET_HAIR_WIDTH);
    // The hair of one and the body of the other, each in its own place on the figure.
    far.mesh.position.set(0, 0.2, 2);
    const share = near.at(8)[0]! / SHEET_OUTLINE_WIDTH;
    expect(share).toBeGreaterThan(0.1);
    expect(share).toBeLessThan(0.9);
    expect(far.at(8)[0]! / SHEET_HAIR_WIDTH).toBeCloseTo(share, 9);
    near.root.position.z = -6;
    expect(near.at(8)).toEqual([SHEET_OUTLINE_WIDTH]);
  });

  it("round glasses go out nearer, and are not drawn once they have no width", () => {
    const { at } = figure(SHEET_GLASS_WIDTH);
    expect(at(3)).toHaveLength(1);
    expect(at(6)).toEqual([]);
  });

  it("stay on a coat with loose flaps and on a plate put on it, from afar too", () => {
    expect(figure(COAT_OUTLINE_WIDTH, { toonSource: { preset: "importedCoat", source: { tone: "cloth" } } }).at(40)).toEqual([COAT_OUTLINE_WIDTH]);
    expect(figure(COAT_OUTLINE_WIDTH, null).at(40)).toEqual([COAT_OUTLINE_WIDTH]);
  });

  it("do not go by the distance under a lens without perspective", () => {
    const { at, camera } = figure();
    camera.mode = 1;
    [camera.orthoTop, camera.orthoBottom, camera.orthoLeft, camera.orthoRight] = [1, -1, -1.8, 1.8];
    expect(at(2)).toEqual(at(40));
    expect(at(40)).toEqual([SHEET_OUTLINE_WIDTH]);
  });
});
