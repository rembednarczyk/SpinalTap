import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import { afterAll, describe, expect, it } from "vitest";
import { hasPython } from "./python.ts";

/*
 * The view cube of ADR-0132 E1 (`tools/blender/characters/`): six orthographic views in a 2.0 m cube, the model's
 * silhouettes against the reference, IoU in per cent and the contours' distance in millimetres. The test lives here
 * because the workspace reads `tools/<x>/test/`; the files it runs are in `tools/blender/characters/test/`. CI runs
 * them in the job "Models in Python"; it has no Blender, so those runs skip there and guard the tool on a machine that builds characters.
 */
const DIR = fileURLToPath(new URL("../characters/", import.meta.url));
const has = (cmd: string, args: string[]): boolean => spawnSync(cmd, args, { encoding: "utf8" }).status === 0;
const numpy = hasPython("numpy");
const pictures = hasPython("numpy, scipy, PIL");
const blender = numpy && has("blender", ["-b", "--factory-startup", "--version"]);
if (!blender) console.info("Pominięte: na tej maszynie nie ma Blendera, więc części postaci i kostka widoków z Blendera nie ruszają; w CI też go nie ma.");
const VIEWS = ["front", "back", "left", "right", "top", "bottom"] as const;
const work = mkdtempSync(join(tmpdir(), "views-test-"));
afterAll(() => rmSync(work, { recursive: true, force: true }));

interface View { iou_pct: number; contour_mm: number; ref_px: number; ref_box_mm: number[]; model_box_mm: number[] }
interface Report { pass: boolean; views: Record<(typeof VIEWS)[number], View> }

/** One run at 256 px (7.8 mm a pixel, under 2 s); `args` adds options of views.py. */
function views(out: string, ref: string, extra: string[] = []): Report {
  const run = spawnSync("python3", ["-I", join(DIR, "views.py"), "--ref", join(DIR, "test", ref), "--model", join(DIR, "test", "figure.py"),
    "--out", join(work, out), "--res", "256", "--no-blend", ...extra], { encoding: "utf8" });
  expect(run.status, run.stderr).toBeLessThan(2);
  return JSON.parse(readFileSync(join(work, out, "report.json"), "utf8")) as Report;
}

const iou = (r: Report): number[] => VIEWS.map((v) => r.views[v].iou_pct);

/** RGBA of one pixel of a PNG written by `pngio.py` (one IDAT, filter 0 on every row). */
function pixel(file: string, row: number, col: number): number[] {
  const png = readFileSync(file);
  const w = png.readUInt32BE(16);
  const raw = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
  const at = row * (1 + 4 * w) + 1 + 4 * col;
  return [...raw.subarray(at, at + 4)];
}

describe.skipIf(!numpy)("the view cube's measures (Python, no Blender)", () => {
  it("IoU, contour millimetres, the SVG split and the PNG writer", () => {
    const run = spawnSync("python3", ["-I", join(DIR, "test", "test_metrics.py")], { encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
  });

  it("builds every part of parts.json closed, with its bone and role, in both styles (E2)", () => {
    const run = spawnSync("python3", ["-I", join(DIR, "test", "test_parts.py")], { encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
  });
});

describe.skipIf(!pictures)("the head built from the card (ADR-0132 E3b, Python with scipy and Pillow)", () => {
  // Only the quick cases: the whole file (two fresh builds to the same bytes, limits, expressions, the cable in the
  // clips) takes about 100 s, over the test limit. Run it by hand: python3 -I tools/blender/characters/test/test_head.py
  it("limits, the cable's measures, the shared hash, nothing drawn at random; the shapes of the lips", () => {
    const run = spawnSync("python3", ["-I", join(DIR, "test", "test_head.py"), "Parts", "Lips"], { encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
  });
});

interface GltfNode { name: string; extras?: { part: string; bone: string; role: string; style: string } }
interface Gltf {
  nodes: GltfNode[];
  materials: { name: string; pbrMetallicRoughness: { baseColorFactor: number[]; baseColorTexture?: unknown } }[];
  images?: unknown[];
}

/** One build of Mori's parts in a style (`build.py`, about 2 s). */
function build(out: string, style: string): void {
  const run = spawnSync("python3", ["-I", join(DIR, "build.py"), "--card", join(DIR, "chars", "mori", "character.json"),
    "--style", style, "--out", join(work, out)], { encoding: "utf8" });
  expect(run.status, run.stderr).toBe(0);
}

/** The JSON chunk of a GLB file. */
function gltf(file: string): Gltf {
  const glb = readFileSync(file);
  return JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8")) as Gltf;
}

describe.skipIf(!blender)("the parts of a character in Blender (ADR-0132 E2)", () => {
  it.each(["cyberpunk", "wampiry"])("builds Mori in the style %s: parts named by bones, roles, no colour, the same bytes twice", (style) => {
    build(`${style}-a`, style);
    build(`${style}-b`, style);
    for (const f of ["parts.glb", "build.json"]) {
      expect(readFileSync(join(work, `${style}-b`, f)).equals(readFileSync(join(work, `${style}-a`, f))), f).toBe(true);
    }
    const doc = gltf(join(work, `${style}-a`, "parts.glb"));
    const listed = JSON.parse(readFileSync(join(work, `${style}-a`, "build.json"), "utf8")) as { parts: { part: string; style: string }[] };
    expect(doc.nodes).toHaveLength(listed.parts.length);
    expect(new Set(listed.parts.filter((p) => p.style === style).map((p) => p.part)).size).toBeGreaterThan(4);
    for (const n of doc.nodes) {
      expect(n.extras?.bone, n.name).toMatch(/^J_(Bip|Adj|Sec)_/);
      expect(n.name === n.extras?.bone || n.name.startsWith(`${n.extras?.bone}.`), n.name).toBe(true);
      expect(["skin", "hair", "top", "bottom", "shoes", "accessory", "eye", "brow"]).toContain(n.extras?.role);
    }
    expect(doc.images).toBeUndefined();
    for (const m of doc.materials) {
      expect(m.pbrMetallicRoughness.baseColorFactor, m.name).toEqual([0.5, 0.5, 0.5, 1]);
      expect(m.pbrMetallicRoughness.baseColorTexture, m.name).toBeUndefined();
    }
  });

  it("fits Mori from parts to the cast's ganger.vrm at the game's scale: IoU >= 90 % and contour <= 10 mm in six views", () => {
    const models = fileURLToPath(new URL("../../../packages/app/public/models/", import.meta.url));
    const run = spawnSync("python3", ["-I", join(DIR, "views.py"), "--ref", join(models, "ganger.vrm"), "--ref-scale", "1.06",
      "--model", join(DIR, "chars", "mori", "character.json"), "--out", join(work, "mori"), "--res", "256", "--no-blend"], { encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
    const r = JSON.parse(readFileSync(join(work, "mori", "report.json"), "utf8")) as Report & { groups: Record<string, Record<string, View>> };
    expect(r.pass).toBe(true);
    for (const v of VIEWS) expect(Object.keys(r.groups[v]!), v).toContain("dłonie");
  });
});

describe.skipIf(!blender)("the view cube in Blender (ADR-0132 E1)", () => {
  it("gives the figure against itself 100 % and 0 mm in six views, the same bytes twice", () => {
    const a = views("self-a", "figure.py");
    views("self-b", "figure.py");
    expect(a.pass).toBe(true);
    expect(iou(a)).toEqual([100, 100, 100, 100, 100, 100]);
    expect(VIEWS.map((v) => a.views[v].contour_mm)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(a.views.front.model_box_mm[3]).toBe(1953.12); // the feet on the floor's row (1950 mm = 249.6 px), by pixel centres
    const files = ["report.json", "views.png", ...VIEWS.flatMap((v) => [`ref/${v}.png`, `model/${v}.png`])];
    for (const f of files) expect(readFileSync(join(work, "self-b", f)).equals(readFileSync(join(work, "self-a", f))), f).toBe(true);
    expect(readdirSync(join(work, "self-a")).sort()).toEqual(["model", "ref", "report.json", "times.json", "views.png"]);
  });

  it("sees a 1 cm shift only in the views across it", () => {
    const x = iou(views("shift-x", "figure.py", ["--shift", "0.01,0,0"]));
    const y = iou(views("shift-y", "figure.py", ["--shift", "0,0.01,0"]));
    for (const v of [0, 1, 4, 5]) expect(x[v]).toBeLessThan(100); // front, back, top, bottom
    expect([x[2], x[3]]).toEqual([100, 100]); // left and right look along x
    for (const v of [2, 3, 4, 5]) expect(y[v]).toBeLessThan(100);
    expect([y[0], y[1]]).toEqual([100, 100]);
  });

  it("draws a rectangle of views.svg with a known number of pixels where the frame puts it", () => {
    const r = views("rect", "rect.svg");
    for (const v of VIEWS) {
      expect(r.views[v].ref_px, v).toBe(64 * 128); // 500 x 1000 mm at 7.8125 mm a pixel
      // x 250-750 mm on pixel edges; y 950-1950 mm is 121.6-249.6 px, so rows 122-249 by their centres
      expect(r.views[v].ref_box_mm, v).toEqual([250, 953.12, 750, 1953.12]);
    }
    // The front's square of skin (#d9ad8a) lies over the rectangle (#c9c2b0): later shapes of the SVG on top.
    const front = join(work, "rect", "ref", "front.png");
    const near = (got: number[], want: number[]): void => got.forEach((c, i) => expect(Math.abs(c - want[i]!)).toBeLessThanOrEqual(2));
    near(pixel(front, 144, 64), [0xd9, 0xad, 0x8a, 255]);
    near(pixel(front, 200, 64), [0xc9, 0xc2, 0xb0, 255]);
    expect(pixel(front, 100, 10)[3]).toBe(0);
  });
});
