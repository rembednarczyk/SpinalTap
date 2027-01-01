import { afterEach, expect, it, vi } from "vitest";
import { FreeCamera, Vector3 } from "../src/babylon";
import { QUALITY_TIERS } from "../src/npr/quality";
import { STAND, fingerStage } from "./finger-measure";
import { readModelFile } from "./game-models";
import { glbWith } from "./glb-with";
import { FLAPS } from "./coat-figure";
import { SheetChains } from "../src/renderer/sheet-chains";
import type { SheetSpec } from "../src/renderer/sheet-file";
import { SHEET } from "./sheet-figure";

/** A figure of the game whose file has a loose sheet on chains (ADR-0132 E3f): the gang's, with the nodes and the entry the generator writes. */

type Stage = ReturnType<typeof fingerStage>;
type Id = Parameters<Stage["views"]["move"]>[0];
const ID = 1 as Id;

const withSheets = (sheets: readonly SheetSpec[]): Uint8Array<ArrayBuffer> =>
  glbWith(readModelFile("ganger.vrm"), (json) => {
    const names = sheets.flatMap((s) => [...s.joints.flat(), ...s.copies.map(([n]) => n)]);
    json.scenes[json.scene ?? 0]!.nodes.push(...names.map((_, i) => json.nodes.length + i));
    json.nodes.push(...names.map((name) => ({ name })));
    json.extras = { ...json.extras, sheets };
  });

/** 4 m from the camera: how large the first joint and the first copy are drawn, the most a chain's end goes in a frame of a run and how far it
 * goes in one on the average, mm, and how large the joint is still drawn a tenth of a second after the camera went out of reach.
 * `fullMotion` false: the runner without every bone of its clip (`?ruch=dawny`). */
const worn = async (reach: number, fullMotion = true): Promise<{ joint: number; copy: number; swing: number; goes: number; left: number }> => {
  const stage = fingerStage(() => ID, { civilian: { url: "z-plachta.vrm" } } as unknown as Parameters<typeof fingerStage>[1], reach, undefined, fullMotion);
  const file = withSheets([SHEET]);
  vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array(file).buffer) }));
  stage.views.spawn(ID, { kind: "npc", preset: "civilian" } as unknown as Parameters<Stage["views"]["spawn"]>[1], STAND);
  await stage.ready();
  stage.scene.activeCamera = new FreeCamera("eye", new Vector3(0, 0, -4), stage.scene);
  stage.scene.activeCamera.computeWorldMatrix();
  for (let i = 0; i < 30; i++) stage.views.update(1 / 30);
  const node = (name: string) => stage.scene.transformNodes.find((n) => n.name.endsWith(`-m-${name}`))!;
  const end = node(SHEET.joints[0]!.at(-1)!);
  let [swing, goes] = [0, 0];
  for (let i = 0; i < 60; i++) {
    const last = end.position.clone();
    stage.views.move(ID, { ...STAND, position: { x: 0, y: 0, z: 0 }, speed: 5 } as Parameters<Stage["views"]["move"]>[1]);
    stage.views.update(1 / 30);
    const by = Vector3.Distance(end.position, last) * 1000;
    swing = Math.max(swing, by);
    goes += by / 60;
  }
  const seen = { joint: node(SHEET.joints[0]![0]!).scaling.z, copy: node(SHEET.copies[0]![0]).scaling.x, swing, goes };
  stage.scene.activeCamera.position.z = -40;
  for (let i = 0; i < 3; i++) stage.views.update(1 / 30);
  const out = { ...seen, left: node(SHEET.joints[0]![0]!).scaling.z };
  stage.scene.getEngine().dispose();
  return out;
};

afterEach(() => void vi.unstubAllGlobals());

it("moves a sheet as cloth near the camera and holds it still beyond the reach and on a phone", async () => {
  const near = await worn(4.1, false);
  expect(near).toMatchObject({ joint: 2, copy: 0 });
  // 154 mm measured; at half the time 103, at twice the time 142.
  expect(near.swing).toBeGreaterThan(148);
  expect(near.swing).toBeLessThan(200);
  // 0.1 s of the 0.35 s in which it gives way: at twice the time it would be 0.79.
  expect(near.left).toBeCloseTo(1.603, 2);
  expect(await worn(3.9)).toEqual({ joint: 0, copy: 2, swing: 0, goes: 0, left: 0 });
  expect(await worn(QUALITY_TIERS.low.sheetReach)).toEqual({ joint: 0, copy: 2, swing: 0, goes: 0, left: 0 });
});

it("moves it no less on one who runs with every bone of the clip (G-2252), without its largest jump", async () => {
  const [full, plain] = [await worn(4.1), await worn(4.1, false)];
  expect(full).toMatchObject({ joint: 2, copy: 0 });
  // 124 mm measured; at half the time 100, at three quarters 167.
  expect(full.swing).toBeGreaterThan(110);
  expect(full.swing).toBeLessThan(145);
  expect(full.goes).toBeGreaterThan(plain.goes);
  expect(full.left).toBeCloseTo(1.603, 2);
});

it("moves the two flaps of a coat as a pair, the right one under the left", async () => {
  const pair = vi.spyOn(SheetChains, "allOf");
  const stage = fingerStage(() => ID, { civilian: { url: "z-plaszczem.vrm" } } as unknown as Parameters<typeof fingerStage>[1], 12);
  const file = withSheets(FLAPS);
  vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array(file).buffer) }));
  stage.views.spawn(ID, { kind: "npc", preset: "civilian" } as unknown as Parameters<Stage["views"]["spawn"]>[1], STAND);
  await stage.ready();
  const made = pair.mock.results.flatMap((r) => r.value as SheetChains[]);
  expect(made.length).toBe(2);
  stage.scene.activeCamera = new FreeCamera("eye", new Vector3(0, 0, -4), stage.scene);
  stage.scene.activeCamera.computeWorldMatrix();
  for (let i = 0; i < 3; i++) stage.views.update(1 / 30);
  expect(made.map((s) => s.moving)).toEqual([1, 1]);
  pair.mockRestore();
  stage.scene.getEngine().dispose();
});

it("reaches as far as an apron is looked at, on a computer only", () => {
  expect([QUALITY_TIERS.low, QUALITY_TIERS.medium, QUALITY_TIERS.high].map((t) => t.sheetReach)).toEqual([0, 12, 12]);
});
