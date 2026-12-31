import type { EntityId, ViewDescriptor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { GAME_PROPS } from "../../sim/src/content/street-props";
import type { Mesh, StandardMaterial } from "../src/babylon";
import { FAR_TUBE, type FarTube } from "../src/npr/far-tube";
import type { RendererOptions } from "../src/renderer/babylon-renderer";
import { HALO, isKoiSign, tubeTexture } from "../src/renderer/koi-sign";
import { TUBE_ROW, planKoiSign } from "../src/renderer/koi-sign-plan";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";
import { glslProgram } from "./glsl-functions";

/** The letters of Neon Koi's sign from across the street: drawn wider than they are built (ADR-0143 F3). */

type Neon = Extract<ViewDescriptor, { kind: "neon" }>;
const prop = GAME_PROPS.find((p) => p.view.kind === "neon" && isKoiSign(p.view))!;
const FULL: RendererOptions["look"] = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: true, figures: true };
const r = nullRenderer({ look: FULL });
r.spawn(7 as EntityId, prop.view as Neon, { position: { ...prop.center }, yaw: 0, pitch: 0, speed: 0 });
const { scene } = (r as unknown as { stage: Stage }).stage;
const tubes = scene.getMeshByName("e7-tubes") as Mesh;
const plugin = (tubes.material as StandardMaterial).pluginManager!.getPlugin("FarTube") as FarTube;
/** A corner of the tubes as the card puts it, `deep` metres into the picture. */
const put = (position: readonly number[], uv2: readonly number[], deep: number): number[] => {
  const code = plugin.getCustomCode("vertex")!["CUSTOM_VERTEX_UPDATE_POSITION"]!;
  const { out } = glslProgram(`uniform mat4 viewProjection;\nuniform mat4 world;\nattribute vec2 uv2;\nvarying vec3 positionUpdated;\nvoid main(void) {\n${code}\n}`, ["UV2"]).call("main", [], {
    positionUpdated: [...position], uv2: [...uv2], world: 1, viewProjection: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, deep]] as unknown as Value,
  });
  return out["positionUpdated"] as number[];
};
type Value = number | boolean | number[];

const [pos, uv2, uv] = (["position", "uv2", "uv"] as const).map((k) => tubes.getVerticesData(k)!) as [Float32Array, Float32Array, Float32Array];
/** The pieces of the letters' tubes, their first corner and the one across from it. */
const pieces = Array.from({ length: pos.length / 48 }, (_, i) => i * 16).filter((v) => uv2.slice(v * 2, v * 2 + 32).some((x) => x !== 0));
const wide = (v: number, deep: number): number => {
  const [a, b] = [v, v + 15].map((k) => put([...pos.slice(k * 3, k * 3 + 3)], [...uv2.slice(k * 2, k * 2 + 2)], deep)) as [number[], number[]];
  return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
};
/** A straight tube standing on its own: the I at the name's end. */
const straight = pieces.filter((v) => Math.abs(wide(v, 1) - 0.096) < 1e-4)[0]!;

describe("Neon Koi's letters from afar", () => {
  it("are as they are built up to 15 m, then 6.3 thousandths of the distance wide, and 17 cm at the most", () => {
    expect(wide(straight, 8)).toBeCloseTo(0.096, 4);
    expect(wide(straight, 15)).toBeCloseTo(0.096, 4);
    expect(wide(straight, 15.5)).toBeGreaterThan(0.0965);
    expect(wide(straight, 20)).toBeCloseTo(0.126, 4);
    expect(wide(straight, 26.5)).toBeCloseTo(0.167, 3);
    expect(wide(straight, 27.5)).toBeCloseTo(0.17, 4);
    expect(wide(straight, 80)).toBeCloseTo(0.17, 4);
    // Two and a half pixels at 720 lines out to 40 m.
    expect(FAR_TUBE.most / (40 * ((2 * Math.tan((62 * Math.PI) / 360)) / 720))).toBeGreaterThan(2.5);
  });

  it("go wider to both sides of their own line, in their own plane, its ends where they were", () => {
    for (const v of pieces) for (let k = 0; k < 16; k++) {
      const [p, d] = [[...pos.slice((v + k) * 3, (v + k) * 3 + 3)], [...uv2.slice((v + k) * 2, (v + k) * 2 + 2)]];
      const q = put(p, d, 20);
      expect(q[2]).toBe(p[2]);
      [0, 1].forEach((a) => expect(q[a]! - p[a]!).toBeCloseTo(d[a]! * (0.063 - 0.048), 6));
      // No corner goes further than a sharp bend's 1.8 half widths.
      expect(Math.hypot(...d)).toBeLessThan(1.81);
    }
    // The two edges go apart, the core's middle stays.
    for (const v of pieces) {
      const d = (k: number): [number, number] => [uv2[(v + k) * 2]!, uv2[(v + k) * 2 + 1]!];
      expect(d(0)[0] * d(15)[0] + d(0)[1] * d(15)[1]).toBeLessThan(0);
      expect(d(7)).toEqual([expect.closeTo(0, 6), expect.closeTo(0, 6)]);
      const across = [pos[(v + 0) * 3]! - pos[(v + 7) * 3]!, pos[v * 3 + 1]! - pos[(v + 7) * 3 + 1]!];
      if (Math.abs(across[1]!) < 1e-6 || pos[v * 3 + 1]! < 0.39) expect(across[0]! * d(0)[0] + across[1]! * d(0)[1]).toBeGreaterThan(0);
    }
  });

  it("are the name's alone, all seven: the carp and the crest stay as thin as they are", () => {
    const plan = planKoiSign(([u, y, w]) => ({ x: u, y, z: w }));
    // The carp begins at 1.85 m to the reader's right, the world's -x.
    const letters = pieces.map((v) => -pos[v * 3]!);
    expect(Math.min(...letters)).toBeLessThan(-3);
    expect(Math.max(...letters)).toBeLessThan(1.85);
    expect(Math.max(...letters)).toBeGreaterThan(1.3);
    const all = Array.from({ length: pos.length / 48 }, (_, i) => i * 16).filter((v) => -pos[v * 3]! < 1.85 && pos[v * 3 + 2]! > 0.28 && Math.abs(uv[v * 2 + 1]! - TUBE_ROW.pink) < 1e-6);
    expect(pieces).toEqual(all);
    expect(plan.tubes.uvs2.length).toBe(plan.tubes.vertexCount * 2);
  });

  it("have the magenta to themselves: the carp's own tubes keep its paler pink and the halo of 0.16 it had", () => {
    const canvases = globalThis as { OffscreenCanvas?: unknown };
    const old = canvases.OffscreenCanvas;
    const painted = (pink?: "magenta"): Set<string> => {
      const seen = new Set<string>();
      canvases.OffscreenCanvas = function (width: number, height: number) {
        const ctx = { fillStyle: "", fillRect: () => void seen.add(ctx.fillStyle) };
        return { width, height, getContext: () => ctx };
      };
      try {
        tubeTexture(scene, `t-${pink}`, pink);
      } finally {
        canvases.OffscreenCanvas = old;
      }
      return seen;
    };
    // 0.16 of 255 is 41, off each channel.
    expect(HALO).toBe(0.16);
    expect([...painted()].sort()).toEqual(["#d61200", "#d64111", "#d66fa3", "#d63d83", "#d69bbb", "#d6b79f"].sort());
    expect(painted("magenta").has("#8c1458")).toBe(true);
    expect(painted("magenta").has("#d63d83")).toBe(false);
  });

  it("says so to the vertex stage alone, for a mesh that tells which way", () => {
    expect(plugin.getCustomCode("fragment")).toBeNull();
    expect(plugin.getClassName()).toBe("FarTube");
    const code = plugin.getCustomCode("vertex")!["CUSTOM_VERTEX_UPDATE_POSITION"]!;
    expect(code.startsWith("#ifdef UV2")).toBe(true);
    expect(code.match(/(?<![\w.])\d+(?![\w.])/g)).toBeNull();
  });
});
