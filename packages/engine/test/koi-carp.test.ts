import type { EntityId, ViewDescriptor } from "@seki/core";
import { describe, expect, it } from "vitest";
import { GAME_PROPS } from "../../sim/src/content/street-props";
import { Constants, type Mesh, MeshClass, type Scene, type ShaderMaterial, type StandardMaterial, Vector3 } from "../src/babylon";
import { KOI_GLOW, KOI_GLOW_GLSL, KoiGlow } from "../src/npr/koi-glow";
import { NEON_STREET_GLSL } from "../src/npr/neon-air";
import { NEON, NEON_GLSL } from "../src/npr/neon-look";
import type { ToonMaterials } from "../src/npr/toon-material";
import { SUPER_MARK } from "../src/npr/toon-panes";
import type { BabylonRenderer, RendererOptions } from "../src/renderer/babylon-renderer";
import { FLIGHT, flightAt, neonAt, waveAt } from "../src/renderer/koi-carp/carp-flight";
import { planCarp } from "../src/renderer/koi-carp/carp-sculpture";
import { LONG, REST } from "../src/renderer/koi-carp/carp-shape";
import { KoiCarp, KoiCarpPlace } from "../src/renderer/koi-carp/koi-carp";
import { isKoiSign } from "../src/renderer/koi-sign";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";
import { type Value, glslProgram, preprocess } from "./glsl-functions";

/** Neon Koi's carp and its hologram in the game (ADR-0143 P4): by which clock they move, at which hour, in which look, and their light on the street. */

const near = (v: number, digits = 3) => expect.closeTo(v, digits) as number;
const FULL: RendererOptions["look"] = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: true, figures: true };
const prop = GAME_PROPS.find((p) => p.view.kind === "neon" && isKoiSign(p.view))!;
const sign = prop.view as Extract<ViewDescriptor, { kind: "neon" }>;
/** The game's clock (its seconds) `t` s after the fish of 22:12 left the sculpture. */
const LEFT = 1334 - flightAt(1334, false)!.t;
const clock = (t: number): number => 60 * (LEFT + t);
const HERE = new Vector3(300, 1.6, -80);

const world = (quality: "low" | "high" = "high", look: RendererOptions["look"] | null = FULL) => {
  const r = nullRenderer(look ? { look } : {}, { quality: quality === "high" ? "medium" : "low" });
  const { stage, materials } = r as unknown as { stage: Stage; materials: ToonMaterials };
  return { r, stage, scene: stage.scene, materials };
};
const mesh = (scene: Scene, name: string): Mesh => scene.getMeshByName(name) as Mesh;
/** One renderer for each quality, in which one carp after the other is built. */
const worlds: Partial<Record<"low" | "high", ReturnType<typeof world>>> = {};
let last: KoiCarp | null = null;
const made = (quality: "low" | "high" = "high") => {
  const w = (worlds[quality] ??= world(quality));
  last?.dispose();
  const carp = new KoiCarp(w.scene, w.materials, quality === "low");
  last = carp;
  carp.setDaylight(0);
  const own = { metal: mesh(w.scene, "koi-carp-metal"), tubes: mesh(w.scene, "koi-carp-tubes"), holo: mesh(w.scene, "koi-carp-holo") };
  const light = own.holo.material as unknown as Pick<ShaderMaterial, keyof ShaderMaterial> & { _vectors3: Record<string, Vector3>; _vectors2: Record<string, { x: number; y: number }>; _arrays3?: unknown };
  const glow = (): { w: number; x: number; y: number; z: number } => (w.materials.neon.koi as unknown as { from: { w: number; x: number; y: number; z: number } }).from;
  const run = (t: number, eye = HERE): void => {
    carp.setClock(clock(t));
    carp.update(eye);
  };
  return { ...w, carp, ...own, light, glow, run, power: () => light._vectors3["power"]!, stageOf: () => light._vectors2["stage"]! };
};
const data = (m: Mesh, kind: string): number[] => Array.from(m.getVerticesData(kind)!);
const apart = (a: readonly number[], b: readonly number[]): number => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

describe("the carp by the game's clock", () => {
  it("swims for 14 s of the player's and is not drawn at all between two flights", () => {
    const c = made();
    const on = [-2, -1.25, 1, 13.9, 14.1, 20].map((t) => (c.run(t), c.holo.isEnabled()));
    expect(on).toEqual([false, true, true, true, false, false]);
    expect(c.glow().w).toBe(0);
  });

  it("stands while the clock does: no vertex, no uniform is written again", () => {
    const c = made();
    c.run(5);
    const was = [data(c.metal, "position"), data(c.tubes, "position"), { ...c.power() }, { ...c.glow() }];
    let writes = 0;
    for (const m of [c.metal, c.tubes]) m.updateVerticesData = (() => (writes++, m)) as Mesh["updateVerticesData"];
    c.run(5);
    expect(writes).toBe(0);
    expect([data(c.metal, "position"), data(c.tubes, "position"), { ...c.power() }, { ...c.glow() }]).toEqual(was);
    c.run(5.1);
    expect(writes).toBeGreaterThan(1);
  });

  it("moves the tail and the fins within 170 m of the eye; from further off the fish of light alone", () => {
    const c = made();
    c.run(5);
    const was = data(c.metal, "position");
    c.run(6, new Vector3(315 - 171, 1.6, -94));
    expect(apart(data(c.metal, "position"), was)).toBe(0);
    expect(c.glow().x).not.toBe(0);
    expect(c.holo.isEnabled()).toBe(true);
    c.run(7, new Vector3(315 - 120, 1.6, -94 + 119));
    expect(apart(data(c.metal, "position"), was)).toBeGreaterThan(0.05);
    const then = data(c.metal, "position");
    c.run(8, new Vector3(315 - 121, 1.6, -94 + 121));
    expect(apart(data(c.metal, "position"), then)).toBe(0);
  });
});

describe("its meshes", () => {
  it("are made to be written again, white until their first light, and only the metal has the fronts' own marks", () => {
    const { scene, materials } = (worlds.high ??= world("high"));
    last?.dispose();
    last = new KoiCarp(scene, materials, false);
    const [metal, tubes] = [mesh(scene, "koi-carp-metal"), mesh(scene, "koi-carp-tubes")];
    for (const m of [metal, tubes]) expect([m.getVertexBuffer("position")!.isUpdatable(), m.getVertexBuffer("color")!.isUpdatable()]).toEqual([true, true]);
    expect(data(tubes, "color")).toEqual(new Array(4 * tubes.getTotalVertices()).fill(1));
    expect([metal.isVerticesDataPresent("uv2"), tubes.isVerticesDataPresent("uv2")]).toEqual([true, false]);
    expect(metal.material === materials.get("facade")).toBe(true);
  });
});

describe("the hours of the hologram", () => {
  it("fades from a daylight of a quarter to nothing at a half, at dusk and at dawn alike, its light on the street with it", () => {
    const c = made();
    const at = (daylight: number): [number, number] => {
      c.carp.setDaylight(daylight);
      c.run(6);
      return [c.power().x, c.glow().w];
    };
    const dusk = [0, 0.2, 0.25, 0.375, 0.48].map(at);
    expect(dusk).toEqual([1, 1, 1, 0.5, 0.08].map((v) => [near(v), near(v)]));
    const dawn = [0.48, 0.375, 0.25, 0.2, 0].map(at);
    expect(dawn).toEqual([...dusk].reverse());
  });

  it("is not there by day, and gone the moment the day comes in the middle of its way", () => {
    const c = made();
    c.run(6);
    expect(c.holo.isEnabled()).toBe(true);
    c.carp.setDaylight(0.51);
    c.carp.update(HERE);
    expect([c.holo.isEnabled(), c.glow().w]).toEqual([false, 0]);
    c.carp.setDaylight(0.49);
    c.carp.update(HERE);
    expect(c.holo.isEnabled()).toBe(true);
  });

  it("has the paint in the floodlights' light by night, 0.62, and in the day's, 1.5, where the ink and the sky's shade are drawn on it", () => {
    const c = made();
    const { paint } = planCarp().metal;
    const i = paint.findIndex((p) => p.lit > 0.7 && p.lit < 1);
    const of = (daylight: number): number[] => {
      c.carp.setDaylight(daylight);
      return data(c.metal, "color").slice(4 * i, 4 * i + 4);
    };
    const own = (k: number): number[] => paint[i]!.c.map((v) => near(v * paint[i]!.lit * k));
    expect(of(0)).toEqual([...own(0.62), 0]);
    expect(of(1)).toEqual([...own(1.5), near(SUPER_MARK)]);
    expect([of(0.49)[3], of(0.51)[3]]).toEqual([0, near(SUPER_MARK)]);
  });
});

describe("the wave in the neon", () => {
  const tube = (c: ReturnType<typeof made>, i: number): number => data(c.tubes, "color")[4 * i + 1]! / planCarp().tubes.paint[i]!.c[1];
  const { along } = planCarp();
  const middle = along.findIndex((s) => Math.abs(s - 0.5) < 0.05);

  it("goes through the tubes, dims them while the fish is out and leaves them as they were", () => {
    const c = made();
    for (const t of [-1.2, 1, 2.5]) {
      c.run(t);
      expect(tube(c, middle)).toBeCloseTo(neonAt(flightAt(LEFT + t, false), along[middle]!), 3);
    }
    c.run(17.5);
    expect(tube(c, middle)).toBe(1);
    expect(new Set(data(c.tubes, "color").filter((_, i) => i % 4 === 3))).toEqual(new Set([1]));
  });

  it("lights the scales it goes by, the tail first, and not after it nor by day", () => {
    const c = made();
    const still = data(c.metal, "color");
    const p = planCarp().metal.sink.positions;
    const more = (from: number, to: number): number => {
      const now = data(c.metal, "color");
      return Math.max(...Array.from({ length: p.length / 3 }, (_, i) => i).filter((i) => p[3 * i]! >= from && p[3 * i]! < to).map((i) => now[4 * i]! - still[4 * i]!));
    };
    c.run(-1.75);
    expect(more(309, 312)).toBeGreaterThan(0.2);
    expect(more(318.5, 321)).toBeLessThan(0.02);
    c.run(-0.7);
    expect(more(309, 312)).toBeLessThan(0.02);
    expect(more(318, 321)).toBeGreaterThan(0.2);
    // A scale in the crest: its red times 2.1 and 0.16 more, its green times 1.55 and 0.045 more, its blue times 1.4 and 0.02 more.
    c.run(-1.2);
    const now = data(c.metal, "color");
    const i = Array.from({ length: p.length / 3 }, (_, v) => v).reduce((a, b) => (now[4 * b]! - still[4 * b]! > now[4 * a]! - still[4 * a]! ? b : a));
    // Each scale has the wave's light of its own place between the nose and the tail.
    const [nose, tail] = [REST.point(0)[0], REST.point(LONG)[0]];
    const off = Array.from({ length: p.length / 3 }, (_, v) => {
      const k = waveAt(flightAt(LEFT - 1.2, false), (nose - data(c.metal, "position")[3 * v]!) / (nose - tail));
      return k > 0.02 ? Math.abs(now[4 * v]! - still[4 * v]! * (1 + 1.1 * k) - 0.16 * k) : 0;
    });
    expect(Math.max(...off)).toBeLessThan(1e-4);
    expect(now.slice(4 * i, 4 * i + 3)).toEqual([[2.1, 0.16], [1.55, 0.045], [1.4, 0.02]].map(([times, glow], k) => near(still[4 * i + k]! * times! + glow!, 1)));
    c.run(0.4);
    expect(more(300, 330)).toBeLessThan(1e-6);
    c.carp.setDaylight(1);
    const day = data(c.metal, "color");
    c.run(-1.2);
    expect(apart(data(c.metal, "color"), day)).toBe(0);
  });

  it("leaves no light on the scales when the clock jumps out of it: into the flight, past it, or while the eye was far off", () => {
    const far = new Vector3(315 - 171, 1.6, -94);
    for (const jump of [(c: ReturnType<typeof made>) => c.run(6), (c: ReturnType<typeof made>) => c.run(20), (c: ReturnType<typeof made>) => (c.run(4, far), c.run(4.1))]) {
      const c = made();
      const still = data(c.metal, "color");
      c.run(-1.2);
      expect(apart(data(c.metal, "color"), still)).toBeGreaterThan(0.2);
      jump(c);
      expect(apart(data(c.metal, "color"), still)).toBe(0);
      // Its tubes are as the moment has them too.
      const f = flightAt(c.carp["seconds"], false);
      expect(tube(c, middle)).toBeCloseTo(neonAt(f, along[middle]!), 3);
    }
  });

  it("writes the scales' paint once as the wave leaves them, and not again in the flight", () => {
    const c = made();
    let n = 0;
    const own = c.metal.updateVerticesData.bind(c.metal);
    c.metal.updateVerticesData = ((kind: string, d: Float32Array) => (kind === "color" && n++, own(kind, d))) as Mesh["updateVerticesData"];
    const writes = [-1.2, 6, 6.1, 9].map((t) => (c.run(t), n));
    expect(writes).toEqual([1, 2, 2, 2]);
  });

  it("writes the scales' paint for the wave by night, and by day not at all", () => {
    const writes = (daylight: number): number => {
      const c = made();
      c.carp.setDaylight(daylight);
      let n = 0;
      const own = c.metal.updateVerticesData.bind(c.metal);
      c.metal.updateVerticesData = ((kind: string, d: Float32Array) => (kind === "color" && n++, own(kind, d))) as Mesh["updateVerticesData"];
      c.run(-1.2);
      return n;
    };
    expect([writes(0), writes(1)]).toEqual([1, 0]);
  });
});

describe("the fish of light in the scene", () => {
  it("is one mesh of light: over what is behind it and never in its way, seen wherever it swims, on a phone without its lines", () => {
    for (const quality of ["high", "low"] as const) {
      const c = made(quality);
      expect(c.light.alphaMode).toBe(Constants.ALPHA_PREMULTIPLIED);
      expect([c.light.disableDepthWrite, c.light.needAlphaBlending(), c.holo.isPickable]).toEqual([true, true, false]);
      const box = c.holo.getBoundingInfo().boundingBox;
      expect([box.minimumWorld.asArray(), box.maximumWorld.asArray()]).toEqual([[280, 8, -100], [330, 23, -72]]);
      const text = (c.light.shaderPath as { fragmentSource: string }).fragmentSource;
      expect(text.includes("float bar")).toBe(quality === "high");
      expect(["position", "normal", "color", "mid"].filter((k) => !c.holo.isVerticesDataPresent(k))).toEqual([]);
      // Each of them is read by its program too: without the scales' middles it would not go apart in scales.
      expect(c.light.options.attributes).toEqual(["position", "normal", "color", "mid"]);
    }
  });

  it("is told where its spine is, how far it is out and gone apart, how strong it is, the haze and what it covers", () => {
    const c = made();
    c.run(1);
    const f = flightAt(LEFT + 1, false)!;
    expect([c.stageOf().x, c.stageOf().y]).toEqual([1, 0]);
    expect(c.power().asArray()).toEqual([near(1.5), c.materials.currentRig.fogDensity, near(0.55)]);
    c.run(12);
    expect(c.stageOf().y).toBeCloseTo((12 - FLIGHT.swim + FLIGHT.apart) / FLIGHT.apart, 3);
    expect([c.power().x, c.power().z]).toEqual([near(1), 0]);
    const arrays = (c.light as unknown as { _vectors3Arrays: Record<string, number[]> })._vectors3Arrays;
    expect(["spineAt", "spineUp", "spineOut"].map((k) => arrays[k]!.length)).toEqual([51, 51, 51]);
    expect(f.t).toBeCloseTo(1, 6);
  });

  it("lights the street from its gills to its tail's root: up in 1.6 s as it leaves, and less and less as it goes apart", () => {
    const c = made();
    const left = [-0.5, 0.4, 1.3, 9, 11.8, 13.9].map((t) => (c.run(t), c.glow().w));
    expect(left).toEqual([0, near(0.5, 2), 1, 1, near(0.5 ** 0.8, 2), near((0.1 / 4.4) ** 0.8, 2)]);
    c.run(7);
    const { from, to } = c.materials.neon.koi as unknown as Record<"from" | "to", { x: number; y: number; z: number }>;
    expect(Math.hypot(from.x - to.x, from.y - to.y, from.z - to.z)).toBeGreaterThan(6);
    expect(Math.hypot(from.x - to.x, from.y - to.y, from.z - to.z)).toBeLessThan(8.5);
  });
});

describe("its place in the game", () => {
  const spawn = (look: RendererOptions["look"] | null, view = sign, quality: "low" | "high" = "high") => {
    const w = world(quality, look);
    w.r.spawn(7 as EntityId, view, { position: { ...prop.center }, yaw: 0, pitch: 0, speed: 0 });
    return w;
  };

  it("comes with Neon Koi's sign in the full look alone, with another sign never", () => {
    expect(spawn(FULL).scene.getMeshByName("koi-carp-metal")).not.toBeNull();
    for (const look of [null, { ...FULL!, rooms: false }]) expect(spawn(look).scene.getMeshByName("koi-carp-metal")).toBeNull();
    expect(spawn(FULL, { ...sign, label: "KLINIKA" }).scene.getMeshByName("koi-carp-metal")).toBeNull();
    const text = (quality: "low" | "high"): string => ((spawn(FULL, sign, quality).scene.getMeshByName("koi-carp-holo")!.material as ShaderMaterial).shaderPath as { fragmentSource: string }).fragmentSource;
    expect([text("low").includes("float bar"), text("high").includes("float bar")]).toEqual([false, true]);
  });

  it("is in the glow layer and among what throws a shadow, and goes with the sign and all it had", () => {
    const { r, scene, stage, materials } = world();
    const log = { glow: new Set<string>(), shadow: new Set<string>() };
    const { shadow } = r as unknown as { shadow: { addStaticCaster(m: Mesh): void } };
    const [add, remove, cast] = [stage.glow.addIncludedOnlyMesh.bind(stage.glow), stage.glow.removeIncludedOnlyMesh.bind(stage.glow), shadow.addStaticCaster.bind(shadow)];
    stage.glow.addIncludedOnlyMesh = (m) => (log.glow.add(m.name), add(m));
    stage.glow.removeIncludedOnlyMesh = (m) => (log.glow.delete(m.name), remove(m));
    shadow.addStaticCaster = (m) => (log.shadow.add(m.name), cast(m));
    r.spawn(7 as EntityId, sign, { position: { ...prop.center }, yaw: 0, pitch: 0, speed: 0 });
    const tubes = mesh(scene, "koi-carp-tubes");
    expect([log.glow.has("koi-carp-tubes"), log.glow.has("koi-carp-metal"), log.shadow.has("koi-carp-metal"), log.shadow.has("koi-carp-tubes"), log.shadow.has("koi-carp-holo")]).toEqual([true, false, true, false, false]);
    expect(tubes.material!.pluginManager?.getPlugin("LightMark") ?? null).not.toBeNull();
    const mat = tubes.material as StandardMaterial;
    expect([mat.disableLighting, mat.backFaceCulling, mat.emissiveColor.asArray()]).toEqual([true, false, [0.16, 0.16, 0.16]]);
    // Without the look's marks of light its tubes have none: nothing would read it.
    const bare = spawn({ ...FULL!, ink: false, paint: false, neons: false, wet: false, figures: false });
    expect(bare.materials.cityLook.neons).toBeFalsy();
    expect(mesh(bare.scene, "koi-carp-tubes").material!.pluginManager?.getPlugin("LightMark") ?? null).toBeNull();
    // The metal of the carp and of the sign is the town's own fronts': the walls keep it when the two go.
    const wall = new MeshClass("a-wall", scene);
    const facade = materials.get("facade");
    wall.material = facade;
    r.despawn(7 as EntityId);
    expect([wall.material === facade, scene.materials.includes(facade)]).toEqual([true, true]);
    expect(["koi-carp-metal", "koi-carp-tubes", "koi-carp-holo"].map((n) => scene.getMeshByName(n))).toEqual([null, null, null]);
    expect(["koi-carp-tubes-mat", "koi-carp-holo"].map((n) => scene.getMaterialByName(n))).toEqual([null, null]);
    expect(scene.getTextureByName("koi-carp-tex")).toBeNull();
    expect(log.glow.has("koi-carp-tubes")).toBe(false);
  });

  it("knows the hour it comes at, takes the game's clock from the renderer and is moved in its frame", () => {
    const w = world();
    w.r.props.koi.setClock(clock(6));
    w.r.playEffect({ kind: "time-of-day", daylight: 0.375 } as Parameters<BabylonRenderer["playEffect"]>[0]);
    w.r.spawn(7 as EntityId, sign, { position: { ...prop.center }, yaw: 0, pitch: 0, speed: 0 });
    w.r.props.koi.update(HERE);
    const holo = mesh(w.scene, "koi-carp-holo");
    const power = (): number => (holo.material as unknown as { _vectors3: Record<string, Vector3> })._vectors3["power"]!.x;
    expect(holo.isEnabled()).toBe(true);
    expect(power()).toBeCloseTo(0.5, 3);
    w.r.props.koi.setClock(clock(20));
    w.r.frame(1 / 60, 1 / 60, 1 / 60);
    expect(holo.isEnabled()).toBe(false);
  });

  it("is one: a sign hung again takes the old carp's place", () => {
    const { r, scene } = spawn(FULL);
    r.spawn(8 as EntityId, sign, { position: { ...prop.center }, yaw: 0, pitch: 0, speed: 0 });
    expect(scene.meshes.filter((m) => m.name === "koi-carp-metal")).toHaveLength(1);
    const place = new KoiCarpPlace();
    expect(() => place.drop()).not.toThrow();
    expect(() => place.update(HERE)).not.toThrow();
  });
});

describe("its light on the walls and the street", () => {
  const program = glslProgram(KOI_GLOW_GLSL, [KOI_GLOW.define]);
  /** The fish 6 m long along x over (0, 0), its nose at -3. */
  const at = (power: number) => ({ koiGlowFrom: [-3, 16, 0, power], koiGlowTo: [3, 16, 0, 0] });
  const wall = (p: number[], power = 1): number[] => program.call("koiGlowOnWall", [p], at(power)).value as number[];
  const street = (p: number[], power = 1): number[] => program.call("koiGlowOnStreet", [p], at(power)).value as number[];

  it("reaches a wall 15 m from the fish and the street 9.5 m beside it, by the square of how near they are", () => {
    expect([wall([0, 16, 0])[3], wall([0, 16, 7.5])[3], wall([0, 16, 14.9])[3]! > 0, wall([0, 16, 15.1])[3], wall([0, 0.9, 0])[3]]).toEqual([5, near(1.25), true, 0, 0]);
    expect([street([0, 0])[3], street([0, 4.75])[3], street([0, 9.4])[3]! > 0, street([0, 9.6])[3], street([-12.4, 0])[3]! > 0]).toEqual([near(0.42), near(0.105), true, 0, true]);
    expect([wall([0, 16, 0], 0.5)[3], street([0, 0], 0.5)[3]]).toEqual([2.5, near(0.21)]);
    expect([wall([0, 16, 0], 0), street([0, 0], 0)]).toEqual([[0, 0, 0, 0], [0, 0, 0, 0]]);
  });

  it("has every number of its shader's text written as the card wants it, with a point", () => {
    const calls = [...KOI_GLOW_GLSL.matchAll(/(?:koiGlowBy|vec3|vec4)\(([^;]*)\)/g)].flatMap(([, own]) => [...own!.matchAll(/(?<![\w.])\d+(?![\w.])/g)].map(([n]) => n));
    expect(calls).toEqual([]);
    expect(KOI_GLOW_GLSL).toContain("15.0, 5.0, vec3(1.0, 0.26, 0.2)");
  });

  it("is ice by its head and coral from a third of it on", () => {
    const share = (x: number): number[] => wall([x, 16, 0]).slice(0, 3).map((v) => v / 5);
    // Off the nose along the way it is the nose's: between the two.
    const k = 0.25 / 0.6;
    const e = k * k * (3 - 2 * k);
    expect(share(-3)).toEqual([[0.25, 1], [0.75, 0.26], [1, 0.2]].map(([ice, coral]) => near(ice! + (coral! - ice!) * e)));
    expect(share(-0.8)).toEqual([near(1), near(0.26), near(0.2)]);
    expect(share(3)).toEqual([near(1), near(0.26), near(0.2)]);
    expect(street([3, 0]).slice(0, 3).map((v) => v / 0.42)).toEqual([near(1), near(0.24), near(0.2)]);
  });

  it("is added where the neons' light is read, and in the programs of the look with the neons and the carp alone", () => {
    const { materials } = made();
    const wall_ = materials.get("facade").options;
    expect([wall_.defines.includes(KOI_GLOW.define), KOI_GLOW.uniforms.every((u) => wall_.uniforms.includes(u))]).toEqual([true, true]);
    expect(materials.get("mapGround").options.defines).toContain(KOI_GLOW.define);
    expect(materials.get("vendingGlow").options.defines).not.toContain(KOI_GLOW.define);
    for (const look of [{ ...FULL!, rooms: false }, { ...FULL!, neons: false }]) expect(world("high", look).materials.get("facade").options.defines).not.toContain(KOI_GLOW.define);
    const around = (defines: string[]): number[] =>
      glslProgram(preprocess(NEON_GLSL, defines), [], { texture: () => [0.5, 0, 0, 0.5] as Value }).call("neonAround", [[0, 16, 0]], { ...at(1), neonField: 0 }).value as number[];
    const [without, with_] = [around([NEON]), around([NEON, KOI_GLOW.define])];
    expect(with_.map((v, i) => v - without[i]!)).toEqual(wall([0, 16, 0]).map((v) => near(v)));
    const ground = (defines: string[]): number =>
      (glslProgram(`vec3 lit(vec3 color, float streetDrawn, float selfLit) {\n${preprocess(NEON_STREET_GLSL, defines)}\n return color; }\n${preprocess(KOI_GLOW_GLSL, defines)}`, [], { neonStreet: (c) => c!, neonOnGround: () => [0, 0, 0, 0], neonKnown: () => 1 })
        .call("lit", [[0, 0, 0], 0.5, 1], { ...at(1), vWorldPos: [3, 0, 0] }).value as number[])[0]!;
    expect(ground([NEON, "MAP_GROUND", KOI_GLOW.define])).toBeCloseTo(0.21, 3);
    expect(ground([NEON, "MAP_GROUND"])).toBe(0);
  });

  it("is written to each program that shows it, to one made while it swims at once, and once more when it is gone", () => {
    const glow = new KoiGlow();
    const log: Record<string, { w: number; x: number }[]> = { a: [], b: [] };
    const ends: number[] = [];
    const m = (k: "a" | "b") => ({ setVector4: (name: string, v: { w: number; x: number }) => void (name === "koiGlowFrom" ? log[k]!.push({ ...v }) : name === "koiGlowTo" && ends.push(v.x)) }) as unknown as ShaderMaterial;
    glow.apply(m("a"));
    glow.set({ from: [1, 2, 3], to: [4, 5, 6], power: 0.7 });
    glow.apply(m("b"));
    glow.set(null);
    glow.set(null);
    expect([log["a"]!.map((v) => [v.w, v.x]), log["b"]!.map((v) => v.w)]).toEqual([[[0, 0], [0.7, 1], [0, 1]], [0.7, 0]]);
    expect(ends).toEqual([0, 4, 4, 4, 4]);
  });

  it("reaches the walls' programs through the neons' own", () => {
    const c = made();
    const facade = c.materials.get("facade") as unknown as { _vectors4: Record<string, { w: number }> };
    // A program with the neons' light and without the carp's is told nothing of it.
    const other = world("high", { ...FULL!, rooms: false }).materials.get("facade") as unknown as typeof facade;
    expect([other._vectors4["neonAt"] !== undefined, other._vectors4["koiGlowFrom"]]).toEqual([true, undefined]);
    c.run(6);
    expect(facade._vectors4["koiGlowFrom"]!.w).toBe(1);
    c.carp.dispose();
    last = null;
    expect(facade._vectors4["koiGlowFrom"]!.w).toBe(0);
  });
});
