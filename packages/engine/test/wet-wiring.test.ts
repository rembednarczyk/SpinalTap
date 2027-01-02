import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { EntityId, ViewDescriptor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Constants, FreeCamera, GeometryBufferRenderer, type PostProcess, RawTexture, Scene, ShaderStore, Vector3 } from "../src/babylon";
import { type CityLook, TODAY_LOOK, shownLook } from "../src/npr/city-look";
import { MAX_LAMP_STREAKS } from "../src/npr/lamp-streaks";
import { NIGHT_RIG } from "../src/npr/lighting";
import { NEON_SAMPLER } from "../src/npr/neon-look";
import { WET_HUNG_SAMPLER } from "../src/npr/wet-beyond";
import type { RenderQuality } from "../src/npr/quality";
import { ToonMaterials } from "../src/npr/toon-material";
import { WET_MIRROR, WET_MIRROR_LITE, WET_MIX_FRAGMENT, WET_SMALL_FRAGMENT, wetTraceFragment } from "../src/npr/wet-mirror";
import { MAX_WET_PANES, WET_PANE_UNIFORMS, type WetPane } from "../src/npr/wet-panes";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import { lookOfId } from "../src/renderer/mapcity/facade2077/assigned";
import { MapCity, type MapView } from "../src/renderer/mapcity/map-city";
import { MAP_SIGNS_VERTEX } from "../src/renderer/mapcity/map-signs";
import { MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { StreetProps } from "../src/renderer/mapcity/street-props";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";
import { type Value, glslProgram } from "./glsl-functions";

/** How the wet street (ADR-0143 P1c, `?look=mokro`) gets into the programs, the passes and the city, without a browser. */

const WET: CityLook = { ...TODAY_LOOK, ink: true, dusk: true, neons: true, wet: true };
const DRY: CityLook = { ...WET, wet: false };
const near = (v: number, digits = 4) => expect.closeTo(v, digits) as number;
type Parts = { materials: BabylonRenderer["materials"]; stage: Stage; rig: { camera: { _postProcesses: (PostProcess | null)[] } } };
const made = (look: CityLook | undefined, quality: RenderQuality = "medium") => {
  const r = nullRenderer(look ? { look } : {}, { quality }) as unknown as BabylonRenderer;
  const parts = r as unknown as Parts;
  const chain = () => parts.rig.camera._postProcesses.filter((p): p is PostProcess => p !== null);
  /** The buffer the ink reads, with a picture of each kind in it. */
  const drawnDepth = (): void => {
    const { DEPTH_TEXTURE_TYPE, NORMAL_TEXTURE_TYPE } = GeometryBufferRenderer;
    Object.assign(r.lineArt!.geometryBuffer, { getGBuffer: () => ({ textures: ["other", "normal", "depth"] }), getTextureIndex: (type: number) => new Map([[NORMAL_TEXTURE_TYPE, 1], [DEPTH_TEXTURE_TYPE, 2]]).get(type) ?? 0 });
  };
  return { r, drawnDepth, materials: parts.materials, stage: parts.stage, chain, names: () => chain().map((p) => p.name) };
};
/** The names a pass was built with: its effect knows no other, and what is told by another goes nowhere. */
const known = (pass: PostProcess): string[] => {
  const { _parameters, _samplers } = pass as unknown as Record<"_parameters" | "_samplers", string[]>;
  // Babylon adds the scale by itself.
  return [..._parameters, ..._samplers].filter((name) => name !== "scale");
};
const told = (pass: PostProcess): Map<string, unknown[]> => {
  const set = new Map<string, unknown[]>();
  pass.onApplyObservable.notifyObservers(new Proxy({}, { get: () => (name: string, ...values: unknown[]) => known(pass).includes(name) && set.set(name, values) }) as never);
  return set;
};

describe("the wet look", () => {
  it("stands on the ink, the dusk and the neons: without one of them there is none, on a phone, which has no ink's pass, too", () => {
    expect(shownLook(WET, true).wet).toBe(true);
    expect(shownLook(WET, false)).toEqual({ ...WET, ink: false });
    for (const part of ["ink", "dusk", "neons"] as const) for (const lineArt of [true, false]) expect(shownLook({ ...WET, [part]: false }, lineArt).wet, part).toBe(false);
    expect(shownLook(DRY, true).wet).toBe(false);
  });

  it("is in the ground's program and every other of the city's, and what the ground does by itself on a phone alone", () => {
    for (const quality of ["high", "medium", "low"] as const) {
      const { materials } = made(WET, quality);
      expect(materials.mirrorsItself).toBe(quality === "low");
      for (const [preset, ground] of [["mapGround", true], ["mapTerrain", false], ["facade", false], ["dressing", false]] as const) {
        const { defines, uniforms } = materials.get(preset).options;
        expect([defines.includes(WET_MIRROR), defines.includes(WET_MIRROR_LITE)], `${quality} ${preset}`).toEqual([true, ground && quality === "low"]);
        for (const name of WET_PANE_UNIFORMS) expect(uniforms).toContain(name);
      }
    }
  });

  it("is nowhere without it: no define, no pass, no pane, at any quality", () => {
    for (const look of [undefined, DRY, { ...WET, ink: false }]) for (const quality of ["high", "medium", "low"] as const) {
      const { materials, names } = made(look, quality);
      for (const preset of ["mapGround", "mapTerrain", "facade", "dressing", "importedProp"] as const) expect(materials.get(preset).options.defines).not.toContain(WET_MIRROR);
      expect(names().filter((n) => n.startsWith("wet-"))).toEqual([]);
      expect(materials.wet.panes()).toEqual([]);
    }
  });
});

describe("the passes of the wet street", () => {
  it("are the first three, before the paint and the ink; a phone has none", () => {
    for (const quality of ["high", "medium"] as const) for (const paint of [false, true]) {
      const [wet, dry] = [made({ ...WET, paint }, quality).names(), made({ ...DRY, paint }, quality).names()];
      expect(wet.slice(0, 3)).toEqual(["wet-small", "wet-trace", "wet-mix"]);
      expect(wet.slice(3)).toEqual(dry);
    }
    expect(made(WET, "low").names()).toEqual(made(DRY, "low").names());
  });

  it("make their pictures at the whole size, a quarter and a half of it: each pass draws into the next one's", () => {
    const { chain } = made(WET, "high");
    // Babylon keeps a pass's size as the size of the picture it reads.
    expect(chain().slice(0, 3).map((p) => [(p as unknown as { _options: unknown })._options, p.renderTargetSamplingMode])).toEqual([1, 0.25, 0.5].map((size) => [size, Constants.TEXTURE_BILINEAR_SAMPLINGMODE]));
  });

  it("march in 42 steps on high and 24 longer ones on medium", () => {
    const march = (quality: RenderQuality): (string | undefined)[] => {
      made(WET, quality);
      const text = ShaderStore.ShadersStore["sekiWetTraceFragmentShader"]!;
      return [/i < (\d+); i\+\+\) \{\n {4}vec3 a = at/.exec(text)?.[1], / t \*= ([\d.]+);/.exec(text)?.[1]];
    };
    expect([march("high"), march("medium")]).toEqual([["42", "1.2"], ["24", "1.36"]]);
    expect(ShaderStore.ShadersStore["sekiWetTraceFragmentShader"]).toContain("wetGrid(p, r) * sky.a");
    expect(Object.keys(ShaderStore.ShadersStore)).toEqual(expect.arrayContaining(["sekiWetSmallFragmentShader", "sekiWetMixFragmentShader"]));
  });

  it("draw each its own program, and know every name it has: all but the picture a pass is laid on are told", () => {
    for (const quality of ["high", "medium"] as const) {
      const passes = made(WET, quality).chain().slice(0, 3);
      const texts = passes.map((p) => ShaderStore.ShadersStore[`${(p as unknown as { _fragmentUrl: string })._fragmentUrl}FragmentShader`]!);
      expect(texts).toEqual([WET_SMALL_FRAGMENT, wetTraceFragment(quality, true), WET_MIX_FRAGMENT]);
      passes.forEach((pass, i) => {
        const names = [...texts[i]!.matchAll(/^uniform (?:highp )?\w+ (\w+)/gm)].map((m) => m[1]!).sort();
        expect(names.length, pass.name).toBeGreaterThan(1);
        expect(known(pass).sort(), pass.name).toEqual(names);
        expect([...told(pass).keys(), "textureSampler"].sort(), pass.name).toEqual(names);
      });
    }
  });

  it("read the depth the ink has, and the march the grid of the neons: without them nothing is mirrored", () => {
    for (const quality of ["high", "medium"] as const) {
      const { chain, materials, drawnDepth } = made(WET, quality);
      const [, trace, mix] = chain() as [PostProcess, PostProcess, PostProcess];
      const [grid, hung] = [{ name: "the grid" }, { name: "what hangs" }];
      Object.defineProperty(materials.neon, "grid", { get: () => grid });
      Object.defineProperty(materials.neon, "hung", { get: () => hung });
      drawnDepth();
      for (const pass of [trace, mix]) expect(told(pass).get("depthSampler"), `${quality} ${pass.name}`).toEqual(["depth"]);
      expect(told(trace).get(NEON_SAMPLER)).toEqual([grid]);
      expect(told(trace).get(WET_HUNG_SAMPLER)).toEqual([hung]);
    }
  });

  it("are told the lens, the camera, how wet and hazy it is, the sky, the lamps, and each picture they read", () => {
    const { chain, materials, stage } = made(WET, "high");
    const [small, trace, mix] = chain() as [PostProcess, PostProcess, PostProcess];
    const camera = stage.scene.activeCamera!;
    materials.setRig({ ...NIGHT_RIG, fogColor: "#406080", fogDensity: 0.013 });
    materials.wet.setWetness(0.35);
    const { wetness } = materials.wet;
    expect(wetness).toBeGreaterThan(0.3);
    expect(wetness).toBeLessThan(0.95);
    materials.neon.night = 0.7;
    const [w, h] = [stage.engine.getRenderWidth(), stage.engine.getRenderHeight()];
    expect(told(small).get("texel")).toEqual([1 / w, 1 / h]);
    const m = camera.getProjectionMatrix().m;
    for (const pass of [trace, mix]) {
      const set = told(pass);
      expect(set.get("lens")).toEqual([m[0], m[5], m[8], m[9]]);
      expect(set.get("toWorld")).toEqual([camera.getWorldMatrix()]);
      expect(set.get("wet")).toEqual([wetness, near(0.013), 0, 0]);
      expect(set.get("sceneSampler")).toEqual([small]);
    }
    const set = told(trace);
    expect(set.get("size")).toEqual([w, h]);
    expect(set.get("view")).toEqual([camera.getViewMatrix()]);
    // 60% of the haze's light, and how much it is night.
    expect(set.get("sky")).toEqual([...[0x40, 0x60, 0x80].map((c) => near(0.6 * (c / 255) ** 2.2)), 0.7]);
    expect(told(mix).get("smallSampler")).toEqual([trace]);
    expect(told(mix).get("texel")).toEqual([1 / w, 1 / h]);
    expect(told(mix).get("lamps")).toEqual([materials.wet.lampCircles()]);
  });
});

describe("the lens the passes are told", () => {
  it("has its shift, too: a picture off the middle of it is mirrored where it is", () => {
    const { chain, stage } = made(WET, "high");
    const m = stage.scene.activeCamera!.getProjectionMatrix().clone();
    m.setRowFromFloats(2, 0.1, 0.24, m.m[10]!, m.m[11]!);
    stage.scene.activeCamera!.getProjectionMatrix = () => m;
    for (const pass of chain().slice(1, 3)) expect(told(pass).get("lens")).toEqual([m.m[0], m.m[5], near(0.1), near(0.24)]);
  });
});

describe("the light of the neons under the wet look", () => {
  it("falls on the street as the wet look has it, with the grid of a computer and of a phone", () => {
    for (const quality of ["high", "low"] as const) for (const look of [WET, DRY]) expect((made(look, quality).materials.neon.field as unknown as { wet: boolean }).wet).toBe(look.wet);
  });
});

describe("the street lamps' circles", () => {
  it("are where the lamps near the eye hang, whole from a quarter of their light on, and none by day", () => {
    const { materials } = made(WET);
    const { wet } = materials;
    expect(wet.lampCircles()).toEqual(new Array(4 * MAX_LAMP_STREAKS).fill(0));
    wet.setLampStreaks([1, 5, 2, 0.3, 9, 6, 8, 0.1], [0.2, 0.1, 0.1, 1, 0.8, 0.6, 0.4, 1]);
    const [x, y, z, on, x2, y2, z2, on2, ...rest] = wet.lampCircles();
    expect([x, y, z, on, x2, y2, z2, on2]).toEqual([1, 5, 2, near(0.8), 9, 6, 8, 1]);
    expect(rest).toEqual(new Array(4 * (MAX_LAMP_STREAKS - 2)).fill(0));
  });
});

const PANE: WetPane = { x: 5, z: 7, y: 1, top: 3, half: 2, nx: -1, nz: 0, color: [1, 0.5, 0.25], seed: 3 };
type Held = { _vectors4Arrays: Record<string, number[]>; _floats: Record<string, number> };

describe("the panes of the wet ground", () => {
  it("are kept by who gave them, and go with a gift of none", () => {
    const { wet } = made(WET).materials;
    const at = wet.panesGiven;
    wet.givePanes("a", [PANE]);
    wet.givePanes("b", [{ ...PANE, x: 9 }]);
    expect(wet.panes().map((p) => p.x)).toEqual([5, 9]);
    wet.givePanes("a", [{ ...PANE, x: 6 }]);
    expect(wet.panes().map((p) => p.x)).toEqual([6, 9]);
    expect(wet.panesGiven).toBe(at + 3);
    wet.givePanes("a", []);
    expect(wet.panes().map((p) => p.x)).toEqual([9]);
    expect(wet.panesGiven).toBe(at + 4);
    // Nothing went.
    wet.givePanes("a", []);
    expect(wet.panesGiven).toBe(at + 4);
  });

  it("are told to a phone's ground, each as strong as it weighs, also to a material that is made later", () => {
    const { materials } = made(WET, "low");
    const ground = materials.get("mapGround") as unknown as Held;
    expect(ground._floats["paneCount"]).toBe(0);
    const later = made(WET, "low").materials;
    for (const { wet } of [materials, later]) wet.showPanes([{ pane: PANE, weight: 0.5 }, { pane: { ...PANE, x: 8, stone: 2 }, weight: 1 }]);
    for (const m of [ground, later.get("mapGround") as unknown as Held]) {
      expect(m._floats["paneCount"]).toBe(2);
      const all = (name: string) => m._vectors4Arrays[name]!;
      expect(all("paneAt").slice(0, 8)).toEqual([5, 7, -1, 0, 8, 7, -1, 0]);
      expect(all("paneUp").slice(0, 4)).toEqual([1, 3, 2, 3]);
      expect(all("paneColor").slice(0, 8)).toEqual([0.5, 0.25, 0.125, 1, 1, 0.5, 0.25, 2]);
      for (const name of ["paneAt", "paneUp", "paneColor"]) {
        expect(all(name)).toHaveLength(4 * MAX_WET_PANES);
        expect(all(name).slice(8).every((v) => v === 0)).toBe(true);
      }
    }
    expect((materials.get("facade") as unknown as Held)._floats["paneCount"]).toBeUndefined();
  });
});

const box = (x0: number, z0: number, x1: number, z1: number) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];

describe("the city under the wet look", () => {
  const cityOf = (look: CityLook, lineArt = true) => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene, NIGHT_RIG, null, look, lineArt);
    const city = new MapCity({ scene, materials, shadow: null, quality: lineArt ? "high" : "low", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene) });
    return { city, materials, scene };
  };
  const shop = { kind: "building", outline: box(20, 0, 46, 12), height: 16, levels: 4, use: "residential", look: 1235, shopfront: true, doorways: [{ at: { x: 27, z: 0 }, width: 1.6, bottom: 0, top: 2.6 }] } as ViewDescriptor as MapView;

  it("gives the street the panes of its shop fronts, and takes them back with the house", () => {
    const { city, materials } = cityOf(WET);
    city.spawn(1, shop, { x: 0, y: 0, z: 0 });
    city.flush();
    const panes = materials.wet.panes();
    expect(panes.length).toBeGreaterThan(5);
    // None in the doorway.
    for (const p of panes) if (p.nz < -0.9) expect(Math.abs(p.x - 27)).toBeGreaterThan(0.8 + p.half - 1e-6);
    city.despawn(1);
    city.flush();
    expect(materials.wet.panes()).toEqual([]);
  });

  it("lights the street before a house with a doorway by the fronts as they are drawn, and without the look as ever", () => {
    const given = (look: CityLook) => {
      const { city, materials } = cityOf(look);
      const all: { x: number; z: number; by?: string }[] = [];
      materials.neon.field!.give = (_, sources) => void all.push(...sources);
      city.spawn(1, shop, { x: 0, y: 0, z: 0 });
      city.flush();
      expect(materials.wet.panes().length > 0).toBe(look.wet);
      return all.filter((s) => (s.by === "shop" || s.by === "venue") && s.z < 0).map((s) => s.x);
    };
    const [wet, dry] = [given(WET), given(DRY)];
    expect(wet).not.toEqual(dry);
    for (const x of wet) expect(Math.abs(x - 27)).toBeGreaterThan(0.8);
  });

  it("counts the fronts on past a doorway in the houses of 2077 alone, and there only where their fronts are drawn", () => {
    /** The middles of the panes on the wall with the doorway. */
    const middles = (look: number, facades: boolean, doorways: boolean): number[] => {
      const { city, materials } = cityOf({ ...WET, facades });
      city.spawn(1, { ...shop, look, ...(doorways ? {} : { doorways: [] }) } as MapView, { x: 0, y: 0, z: 0 });
      city.flush();
      return materials.wet.panes().filter((p) => p.nz < -0.9).map((p) => p.x);
    };
    // Past the doorway, clear of the front it cuts, on either side: the wall may start at either end.
    const of2077 = lookOfId("w66330644");
    for (const [look, facades, on] of [[of2077, true, true], [of2077, false, false], [1235, true, false], [1235, false, false]] as const) {
      const [whole, cut] = [middles(look, facades, false), middles(look, facades, true)];
      const clear = cut.filter((x) => Math.abs(x - 27) > 5);
      expect(clear.length, `${look}`).toBeGreaterThan(2);
      expect(clear.every((x) => whole.some((y) => Math.abs(x - y) < 1e-6)), `${look} ${facades}`).toBe(on);
    }
  });

  it("paves the scraps of lawn, and leaves them to the city without it", () => {
    const codes = (look: CityLook): number[] => {
      const { city } = cityOf(look);
      city.spawn(1, { kind: "ground", surface: "grass", outline: box(30, -20, 34, -16), y: 0 } as unknown as MapView, { x: 0, y: 0, z: 0 });
      city.flush();
      const ground = city.meshes.find((m) => /ground/.test(m.name))!;
      return [...new Set(Array.from(ground.getVerticesData("uv2")!).filter((_, i) => i % 2 === 0))];
    };
    expect(codes(DRY)).toContain(6);
    expect(codes(WET)).not.toContain(6);
    expect(codes(WET)).toContain(3);
  });

  it("leaves a larger lawn of the same cell as it is, laid before the scrap or after it", () => {
    for (const [lawn, scrap] of [[1, 2], [2, 1]] as const) {
      const { city } = cityOf(WET);
      const lay = (id: number, outline: ReturnType<typeof box>): void => void city.spawn(id, { kind: "ground", surface: "grass", outline, y: 0 } as unknown as MapView, { x: 0, y: 0, z: 0 });
      lay(lawn, box(10, -20, 22, -8));
      lay(scrap, box(30, -20, 34, -16));
      city.flush();
      const grounds = city.meshes.filter((m) => /ground/.test(m.name));
      expect(grounds).toHaveLength(1);
      const [at, codes] = [grounds[0]!.getVerticesData("position")!, grounds[0]!.getVerticesData("uv2")!];
      const of = (large: boolean): number[] => [...new Set(Array.from({ length: at.length / 3 }, (_, v) => v).filter((v) => at[3 * v]! < 26 === large).map((v) => codes[2 * v]!))];
      expect([of(true).includes(6), of(true).includes(3), of(false).includes(6), of(false).includes(3)], `${lawn}`).toEqual([true, false, false, true]);
    }
  });

  it("draws no painted streaks of the signs: the street mirrors the signs themselves", () => {
    for (const [look, on] of [[WET, true], [DRY, false]] as const) {
      const { scene } = cityOf(look);
      expect((scene.getMaterialByName("map-signs") as ShaderMaterial).options.defines.includes(WET_MIRROR)).toBe(on);
    }
    /** Where a corner of a quad of a kind is drawn. */
    const drawn = (kind: number, defines: readonly string[]): Value => glslProgram(MAP_SIGNS_VERTEX, defines).call("main", [], { position: [3, 0, 4], normal: [0, 1, 0], color: [1, 1, 1, 1], uv: [0, 0], uv2: [0, kind], uv3: [0, 0], cameraPosition: [0, 1.6, 0], viewProjection: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]] as unknown as number[], vUV: 0, vColor: 0, vMeta: 0, vWorld: [0, 0, 0], vFacing: 0, vWater: 0, vRod: 0, vAcross: 0, vPane: 0, vSwell: 0, gl_Position: [0, 0, 0, 0] }).out["gl_Position"]!;
    for (const kind of [MAP_SIGN_KIND.reflection, MAP_SIGN_KIND.reflection - 0.4, MAP_SIGN_KIND.reflection + 0.4]) expect([drawn(kind, []), drawn(kind, [WET_MIRROR])]).toEqual([[3, 0, 4, 1], [2, 2, 2, 1]]);
    for (const kind of [MAP_SIGN_KIND.reflection - 0.6, MAP_SIGN_KIND.reflection + 0.6]) expect(drawn(kind, [WET_MIRROR])).toEqual([3, 0, 4, 1]);
  });

  it("has a phone's ground told the panes near the eye, and no other's", () => {
    for (const [look, lineArt, told] of [[WET, false, 1], [WET, true, 0], [DRY, false, 0]] as const) {
      const scene = new Scene(new NullEngine());
      const materials = new ToonMaterials(scene, NIGHT_RIG, null, look, lineArt);
      const props = new StreetProps({ scene, materials, quality: lineArt ? "high" : "low", now: () => 0 });
      const ground = materials.get("mapGround") as unknown as Held;
      materials.wet.givePanes("a", [PANE]);
      props.update({ x: 0, y: 2, z: 7 });
      expect(ground._floats["paneCount"] ?? 0).toBe(told);
    }
  });
});

describe("the panes a phone's ground is told", () => {
  it("are those the camera looks at, not the ones behind it", () => {
    const scene = new Scene(new NullEngine());
    const materials = new ToonMaterials(scene, NIGHT_RIG, null, WET, false);
    const props = new StreetProps({ scene, materials, quality: "low", now: () => 0 });
    const ground = materials.get("mapGround") as unknown as Held;
    const eye = { x: 0, y: 2, z: 7 };
    const camera = new FreeCamera("eye", new Vector3(eye.x, eye.y, eye.z), scene);
    scene.activeCamera = camera;
    // One on each side of the eye, each wall looking at it.
    const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
    materials.wet.givePanes("a", ways.map(([x, z]) => ({ ...PANE, x: 5 * x, z: 7 + 5 * z, nx: -x, nz: -z })));
    for (const [x, z] of ways) {
      camera.setTarget(new Vector3(eye.x + x, eye.y, eye.z + z));
      props.update(eye);
      expect([ground._floats["paneCount"], ...ground._vectors4Arrays["paneAt"]!.slice(0, 2)], `${x} ${z}`).toEqual([1, 5 * x, 7 + 5 * z]);
    }
  });
});

describe("the game's own signs and lamps under the wet look", () => {
  const SIGN: ViewDescriptor = { kind: "neon", size: { x: 2, y: 1, z: 0.1 }, color: "#ffb000", facing: "z-" };
  const LAMP = { kind: "lamp", color: "#ffd090", height: 4 } as unknown as ViewDescriptor;
  const world = (look: CityLook) => {
    const { r, materials, stage } = made(look);
    const spawn = (id: number, view: ViewDescriptor, y: number): void => r.spawn(id as EntityId, view, { position: { x: 0.5, y, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
    const ground = (): void => spawn(8, { kind: "terrain", grid: { originX: -20, originZ: -20, cell: 5, cols: 9, rows: 9, heights: Array.from({ length: 81 }, () => 0) } } as ViewDescriptor, 0);
    return { r, spawn, ground, panes: () => materials.wet.panes(), painted: () => stage.scene.meshes.filter((m) => m.name.endsWith("-refl")).length };
  };

  it("give the street the board of a sign, which comes and goes with it", () => {
    const w = world(WET);
    w.ground();
    w.spawn(7, SIGN, 3.5);
    expect(w.panes()).toEqual([expect.objectContaining({ x: near(0.5), y: near(3), top: near(4), half: 1, nz: near(-1) })]);
    w.r.despawn(7 as EntityId);
    expect(w.panes()).toEqual([]);
    const dry = world(DRY);
    dry.spawn(7, SIGN, 3.5);
    expect(dry.panes()).toEqual([]);
  });

  it("give none of a sign under the street, whether the street or the sign came first", () => {
    const after = world(WET);
    after.ground();
    after.spawn(7, SIGN, -4.5);
    expect(after.panes()).toEqual([]);
    const before = world(WET);
    before.spawn(7, SIGN, -4.5);
    expect(before.panes()).toHaveLength(1);
    before.ground();
    expect(before.panes()).toEqual([]);
  });

  it("have no painted reflection there, and theirs in every other look", () => {
    for (const view of [SIGN, LAMP]) {
      const painted = (look: CityLook): number => { const w = world(look); w.ground(); w.spawn(7, view, view === SIGN ? 3.5 : 0); return w.painted(); };
      expect([painted(WET), painted(DRY), painted(TODAY_LOOK)], view.kind).toEqual([0, 1, 1]);
    }
  });
});
