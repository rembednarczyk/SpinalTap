import { describe, expect, it } from "vitest";
import type { Scene, ShaderMaterial } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { DISTRICT_PALETTES, lerpPalette } from "../src/npr/district-palette";
import { DUSK, DUSK_LOOK } from "../src/npr/dusk-look";
import type { ToonMaterials } from "../src/npr/toon-material";
import { LAMP_SEED } from "../src/renderer/mapcity/sign-plan";
import { MAP_SIGNS_FRAGMENT } from "../src/renderer/mapcity/map-signs";
import { MapLook } from "../src/renderer/mapcity/map-look";
import { BODY_GLOW } from "../src/renderer/mapcity/skyline-bodies";
import { MOONLIT, TOWER_FRAGMENT } from "../src/renderer/mapcity/skyline-shader";
import type { ScreenFx } from "../src/renderer/screen-fx";
import { nullRenderer } from "./fixtures/null-renderer";
import { type Value, glslProgram } from "./glsl-functions";

/** The neon of the dusk look (ADR-0143 P1b) from the district under the eye to the pixels of the signs and the towers, and the day's haze beside it. */

const luma = (c: readonly number[]): number => 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;
const made = (dusk: boolean) => {
  const r = nullRenderer({ look: { ...TODAY_LOOK, dusk } }) as unknown as { materials: ToonMaterials; fx: ScreenFx; stage: { scene: Scene } };
  const { camera } = (r.fx as unknown as { deps: { camera: { camera: { position: object } } } }).deps;
  const stand = (x: number, z: number, seconds: number) => {
    Object.assign(camera.camera.position, { x, y: 1.6, z });
    for (let t = 0; t < seconds; t += 0.25) r.fx.update(0.25);
  };
  return { ...r, stand };
};
type Held = { _floats: Record<string, number>; _colors3: Record<string, { toHexString(): string }> };
const held = (m: ShaderMaterial) => m as unknown as Held;
const neonOf = (m: ShaderMaterial) => ["neonA", "neonB"].map((n) => held(m)._colors3[n]!.toHexString().toLowerCase());

describe("the neon of the district under the eye", () => {
  it("is on the signs and the towers, goes over in the crossing of a seam, and is on them again after it", () => {
    const { materials, stand, stage } = made(true);
    const map = new MapLook({ scene: stage.scene, materials, quality: "medium" });
    const towers = stage.scene.getMaterialByName("map-skyline") as ShaderMaterial;
    stand(70, -50, 0.25);
    expect(materials.dusk.district.neon).toEqual(DISTRICT_PALETTES["shinsekai-7"].neon);
    map.update(0.1, false);
    for (const m of [map.signs.material, towers]) expect(neonOf(m)).toEqual(DISTRICT_PALETTES["shinsekai-7"].neon);
    stand(785, 350, 1);
    // Half way: neither of the two.
    for (const p of [DISTRICT_PALETTES["shinsekai-7"], DISTRICT_PALETTES.targ]) for (const i of [0, 1] as const) expect(materials.dusk.district.neon[i]).not.toBe(p.neon[i]);
    stand(785, 350, 20);
    expect(materials.dusk.district.neon).toEqual(DISTRICT_PALETTES.targ.neon);
    map.update(0.1, false);
    for (const m of [map.signs.material, towers]) {
      expect(neonOf(m)).toEqual(DISTRICT_PALETTES.targ.neon);
      expect(held(m)._floats["neonGain"]).toBeCloseTo(DUSK_LOOK.neon.gain, 9);
    }
  });

  it("is mixed of both districts' on the way, the first with the first", () => {
    const [a, b] = [{ ...DISTRICT_PALETTES.targ, neon: ["#ff0000", "#000000"] as const }, { ...DISTRICT_PALETTES.kanal, neon: ["#0000ff", "#404040"] as const }];
    expect(lerpPalette(a, b, 0.5).neon.map((c) => c.toLowerCase())).toEqual(["#800080", "#202020"]);
  });
});

describe("the neon's pixels", () => {
  /** The uniforms as the renderer sets them: what the tubes are drawn with at night on the deptak. */
  const uniforms = () => {
    const { materials, stage } = made(true);
    const map = new MapLook({ scene: stage.scene, materials, quality: "medium" });
    materials.dusk.setLook(0, 0);
    materials.dusk.applyNeon(map.signs.material);
    return { ...held(map.signs.material)._floats, neonA: [1, 0.31, 0.66], neonB: [0.63, 0.42, 1] } as Record<string, Value>;
  };
  const night = uniforms();
  /** A neon tube's pixel on its axis. */
  const tube = (color: readonly number[], defines: readonly string[], over: Record<string, Value> = {}) =>
    glslProgram(MAP_SIGNS_FRAGMENT, defines, { texture2D: () => [0, 0, 0, 0] }).call("main", [], {
      vUV: [0.5, 0.5], vColor: [...color, 1], vMeta: [0.3, 3], vWorld: [0, 5, 0], vFacing: 1, vRod: 0, vPane: 0, vSwell: 1, vWater: [0, 0], cameraPosition: [0, 1.6, 8], time: 0, intensity: 1, fogDensity: 0, reduce: 1, atlas: 0, names: 0, ads: 0, glyphs: 0,
      gl_FragColor: [0, 0, 0, 0], ...night, ...over,
    }).out["gl_FragColor"] as number[];

  it("leans a tube to its district and leaves some of its own hue, so a curtain has more than two colours", () => {
    const green = [0.1, 1, 0.5];
    const [now, today] = [tube(green, [DUSK]), tube(green, [])];
    const hue = (c: readonly number[]) => c.slice(0, 3).map((x) => x / Math.max(...c.slice(0, 3)));
    // The green tube's green falls from all of it to between the violet's 0.42 and its own.
    expect(hue(today)[1]).toBe(1);
    expect(hue(now)[1]!).toBeGreaterThan(0.52);
    expect(hue(now)[1]!).toBeLessThan(0.72);
  });

  it("leaves the light of a lamp and of a lit window its own warm colour in every district", () => {
    const honey = [1, 0.58, 0.22];
    const hue = (over: Record<string, Value>) => tube(honey, [DUSK], over).slice(0, 3).map((x, _, c) => x / Math.max(...c.slice(0, 3)));
    honey.forEach((x, k) => expect(hue({ vMeta: [LAMP_SEED, 3] })[k]).toBeCloseTo(x, 9));
    // And no other tube, up to the seeds next to it: the district's neon takes them to its violet or its pink.
    for (const seed of [0, LAMP_SEED - 1, LAMP_SEED + 1]) expect(hue({ vMeta: [seed, 3] })[2]!).toBeGreaterThan(0.4);
  });

  it("burns brighter by the renderer's gain", () => {
    const violet = [0.63, 0.42, 1];
    const at = (gain: number) => Math.max(...tube(violet, [DUSK], { neonGain: gain }).slice(0, 3));
    expect(Math.max(...tube(violet, [DUSK]).slice(0, 3)) / at(1)).toBeCloseTo(DUSK_LOOK.neon.gain, 9);
    // Brighter than today for the eye to see it, and short of a tube burnt out to white.
    expect(DUSK_LOOK.neon.gain).toBeGreaterThan(1.2);
    expect(DUSK_LOOK.neon.gain).toBeLessThan(2);
  });

  it("runs down the wet ground further than the lamp over it burns brighter, by night alone", () => {
    const streak = (defines: readonly string[], over: Record<string, Value> = {}) => tube([0.2, 0.9, 1], defines, { vMeta: [0.3, 4], vWater: [0, 1], vWorld: [3.3, 0, 0.4], ...over })[2]!;
    expect(streak([])).toBeGreaterThan(0);
    expect(streak([DUSK]) / streak([])).toBeCloseTo(DUSK_LOOK.neon.gain * DUSK_LOOK.wet.streaks, 6);
    expect(streak([DUSK], { neonGain: 1 })).toBeCloseTo(streak([]), 9);
  });

  /** A pixel of a tower's wall, `up` metres over the ground. */
  const tower = (up: number, defines: readonly string[], over: Record<string, Value> = {}) =>
    glslProgram(TOWER_FRAGMENT, [MOONLIT, ...defines]).call("main", [], {
      vLocal: [3, up, 0], vNormal: [0, 0, 1], vColor: [0.2, 1, 0.5, 1], vSeed: 0.37, vDist: 700, moonDir: [0, 1, -1], moonColor: [0.5, 0.6, 1], vTop: 200, vRise: 0.05,
      silhouette: [0.05, 0.05, 0.08], fogColor: [0.1, 0.085, 0.15], cityGlow: [0.17, 0.16, 0.2], fogDensity: 0.004, lit: 1, day: 0, time: 0, gl_FragColor: [0, 0, 0, 0], ...night, ...over,
    }).out["gl_FragColor"] as number[];

  it("tints the towers' bands of light too", () => {
    const band = { vSeed: BODY_GLOW };
    const [now, today] = [tower(120, [DUSK], band), tower(120, [], band)];
    expect(today[1]!).toBeGreaterThan(1.5 * today[2]!);
    expect(now[1]!).toBeLessThan(now[2]!);
  });

  it("lays the towers' feet in the mist of the sky behind them: brighter at the horizon, dark under it, today's by day", () => {
    const mist = (rise: number, day = 0) => luma(tower(2, [DUSK], { vRise: rise, day })) / luma(tower(2, [], { vRise: rise, day }));
    expect(mist(0.05)).toBeGreaterThan(1.3);
    expect(mist(0.05)).toBeLessThan(1.8);
    expect(mist(-0.09)).toBeLessThan(0.75);
    expect(mist(0.05, 1)).toBeCloseTo(1, 9);
  });
});

describe("the day's haze under the look", () => {
  it("is a tone darker on the materials than the player's, and the night's is his", () => {
    const fog = (dusk: boolean, daylight: number) => {
      const { materials, fx } = made(dusk);
      fx.play({ kind: "time-of-day", daylight } as Parameters<ScreenFx["play"]>[0]);
      return luma([1, 3, 5].map((i) => parseInt(materials.currentRig.fogColor.slice(i, i + 2), 16)));
    };
    expect(fog(true, 1) / fog(false, 1)).toBeGreaterThan(0.78);
    expect(fog(true, 1) / fog(false, 1)).toBeLessThan(0.94);
    expect(fog(true, 0)).toBe(fog(false, 0));
  });
});
