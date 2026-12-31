// @ts-expect-error Vitest runs in Node; the engine has no Node typings on purpose.
import { readFileSync, writeFileSync } from "node:fs";
// @ts-expect-error as above
import { fileURLToPath } from "node:url";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Constants, type RawTexture, Scene } from "../src/babylon";
import { fileRetriesOf } from "../src/file-retry";
import { TODAY_LOOK } from "../src/npr/city-look";
import { ToonMaterials } from "../src/npr/toon-material";
import { WALL_FILES, type WallFile, wallTexture } from "../src/npr/wall-files";
import { PAINT_SAMPLER, paintBytes } from "../src/npr/wall-paint";
import { WEAR_SAMPLER } from "../src/npr/wall-wear";
import { wearPattern } from "../src/npr/wall-wear-pattern";

/** The files of the walls' patterns (G-2282): that they are what the code paints, and how they reach the materials. */

const BASE = "https://x.pl/gra/textures/";
const env = (globalThis as unknown as { process: { env: Readonly<Record<string, string | undefined>> } }).process.env;
const pathOf = (f: WallFile): string => fileURLToPath(new URL(`../../app/public/textures/${f.file}`, import.meta.url));
const onDisk = (f: WallFile): Uint8Array => new Uint8Array(readFileSync(pathOf(f)));
const bytesOf = (t: RawTexture): Uint8Array => (t.getInternalTexture() as unknown as { _bufferView: Uint8Array })._bufferView;
const settle = async (): Promise<void> => {
  for (let i = 0; i < 4; i++) await new Promise((ok) => setTimeout(ok, 0));
};

describe("the files of the walls' patterns", () => {
  it.each([
    ["paint", () => paintBytes(WALL_FILES.paint.size)],
    ["wear", () => wearPattern(WALL_FILES.wear.size)],
    ["wearLow", () => wearPattern(WALL_FILES.wearLow.size)],
  ] as const)("%s is what the code paints, byte for byte, and its stand-in has the pattern's mean", (key, paint) => {
    const f = WALL_FILES[key];
    const bytes = paint();
    if (env.WALL_FILES === "write") writeFileSync(pathOf(f), bytes);
    const written = onDisk(f);
    const other = written.length === bytes.length ? bytes.findIndex((x, i) => x !== written[i]) : bytes.length;
    expect(other, "after a change of a pattern: WALL_FILES=write pnpm exec vitest run packages/engine/test/wall-files.test.ts").toBe(-1);
    const mean = [0, 1, 2, 3].map((c) => bytes.reduce((sum, x, i) => (i % 4 === c ? sum + x : sum), 0) / (f.size * f.size));
    // The cracks and the net have none: the plain wall.
    mean.forEach((m, c) => expect(Math.abs((f.rest[c] || m) - m), "rgba"[c]).toBeLessThan(1));
  });
});

describe("a pattern's texture", () => {
  const asked: string[] = [];
  let answers: (() => Response)[] = [];
  beforeEach(() => {
    asked.length = 0;
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      return (answers.shift() ?? (() => new Response(new Uint8Array(4 * 256 * 256).fill(7))))();
    });
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    answers = [];
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const stage = () => {
    const engine = new NullEngine();
    return { engine, scene: new Scene(engine) };
  };

  it("holds the means until the file is there, then its bytes, and the start of the game waits for them", async () => {
    const { scene } = stage();
    const t = wallTexture(scene, BASE, WALL_FILES.paint);
    expect([...bytesOf(t).slice(0, 8)]).toEqual([...WALL_FILES.paint.rest, ...WALL_FILES.paint.rest]);
    expect([scene.getWaitingItemsCount(), t.getSize()]).toEqual([1, { width: 256, height: 256 }]);
    await settle();
    expect(asked).toEqual([`${BASE}wall-paint.bin`]);
    expect(new Set(bytesOf(t))).toEqual(new Set([7]));
    expect(bytesOf(t)).toHaveLength(4 * 256 * 256);
    expect(scene.getWaitingItemsCount()).toBe(0);
  });

  it("tiles, keeps its rows as the file has them, and blends its texels and mipmaps", () => {
    const t = wallTexture(stage().scene, null, WALL_FILES.wear);
    const { TEXTURE_WRAP_ADDRESSMODE: wrap, TEXTURE_TRILINEAR_SAMPLINGMODE: trilinear } = Constants;
    expect([t.wrapU, t.wrapV, t.samplingMode, t.anisotropicFilteringLevel, t.noMipmap]).toEqual([wrap, wrap, trilinear, 4, false]);
    expect([t.invertY, t.getInternalTexture()!.invertY]).toEqual([false, false]);
  });

  it("is asked for again after the server failed, without holding the start", async () => {
    answers = [() => new Response("", { status: 503 })];
    const { engine, scene } = stage();
    const t = wallTexture(scene, BASE, WALL_FILES.wearLow);
    await settle();
    expect([scene.getWaitingItemsCount(), bytesOf(t)[0]]).toEqual([0, WALL_FILES.wearLow.rest[0]]);
    fileRetriesOf(engine).update(5);
    await settle();
    expect([asked.length, bytesOf(t)[0]]).toEqual([2, 7]);
  });

  it.each([
    ["there is none", () => new Response("", { status: 404 })],
    ["it is cut short", () => new Response(new Uint8Array(12))],
  ])("keeps the means when %s, and does not ask again", async (_, answer) => {
    answers = [answer];
    const { engine, scene } = stage();
    const t = wallTexture(scene, BASE, WALL_FILES.paint);
    await settle();
    fileRetriesOf(engine).update(60);
    await settle();
    expect([asked.length, bytesOf(t)[0], scene.getWaitingItemsCount()]).toEqual([1, WALL_FILES.paint.rest[0], 0]);
  });

  it.each(["texture", "scene"])("is left alone when its %s was let go of before the file came", async (what) => {
    const { scene } = stage();
    const t = wallTexture(scene, BASE, WALL_FILES.paint);
    (what === "scene" ? scene : t).dispose();
    await settle();
    expect(scene.getWaitingItemsCount()).toBe(0);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it.each([
    ["a phone", false, ["wall-paint.bin", "wall-wear-low.bin"]],
    ["the desk", true, ["wall-paint.bin", "wall-wear.bin"]],
  ] as const)("is asked for once by the materials of %s, and never in the player's game", (_, lineArt, files) => {
    const { scene } = stage();
    const m = new ToonMaterials(scene, undefined, BASE, { ...TODAY_LOOK, facades: true, paint: true }, lineArt);
    const own = (preset: "facade" | "mapGround" | "metal") => (m.get(preset) as unknown as { _textures: Record<string, RawTexture> })._textures;
    const facade = own("facade");
    expect(facade[PAINT_SAMPLER]).toBe(own("mapGround")[PAINT_SAMPLER]);
    expect([facade[PAINT_SAMPLER]!.name, facade[WEAR_SAMPLER]!.name]).toEqual(files);
    expect(own("metal")[PAINT_SAMPLER]).toBeUndefined();
    expect(asked).toEqual(files.map((f) => BASE + f));
    new ToonMaterials(stage().scene, undefined, BASE).get("facade");
    expect(asked).toHaveLength(2);
  });
});
