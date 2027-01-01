import type { EffectDescriptor, EntityId, Transform, ViewDescriptor } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { ParticleSystem } from "../src/babylon";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import type { GameplayFxEvent } from "../src/renderer/screen-fx";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";

/**
 * A new game or a load clears the renderer (`BabylonRenderer.clear`): nothing of the game before may stay in it. The
 * class of G-1875 (Tessen's drones hung over the street till the page was reloaded) and of G-1898 (the overdrive's
 * look stayed on the screen): a part with state of its own that `clear` did not reach. So the tests know no part by
 * name: the first walks everything the renderer holds for the ids of the views, the second compares the picture
 * (passes, meshes, particles, the grade, the flash light) with the one before the effect. The tables are typed by the
 * kinds of `RenderPort`: a new kind of view or effect does not compile till it stands here, and then fails till
 * `clear` lets go of it.
 */

const at = (x: number, z = 0): Transform => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0 });
const square = [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }, { x: 0, z: 4 }];
const size = { x: 2, y: 2, z: 2 };

/** At least one view of each kind, as the simulation may spawn them. */
const VIEWS: { readonly [K in ViewDescriptor["kind"]]: readonly Extract<ViewDescriptor, { kind: K }>[] } = {
  heroine: [{ kind: "heroine" }],
  npc: [{ kind: "npc", preset: "civilian" }],
  enemy: [{ kind: "enemy", preset: "ganger" }],
  crowd: [{ kind: "crowd", look: 3, umbrella: true }],
  vehicle: [
    { kind: "vehicle", model: "sedan", tint: 1 },
    { kind: "vehicle", model: "van", tint: 1, parked: true },
  ],
  drone: [{ kind: "drone" }],
  block: [
    { kind: "block", size, material: "concrete" },
    { kind: "block", size, material: "metal", rungs: 1 },
    { kind: "block", size, material: "concrete", interior: true },
    { kind: "block", size, material: "concrete", skin: { style: "shop", front: "x+" } },
  ],
  building: [{ kind: "building", outline: square, height: 6, levels: 2, use: "residential", look: 1 }],
  terrain: [{ kind: "terrain", grid: { originX: 0, originZ: 0, cell: 8, cols: 2, rows: 2, heights: [0, 0, 0, 0] } }],
  ground: [{ kind: "ground", surface: "square", outline: square }],
  "street-props": [{ kind: "street-props", items: [] }],
  "road-marking": [{ kind: "road-marking", marking: "edge", line: [{ x: 0, z: 0 }, { x: 4, z: 0 }] }],
  neon: [{ kind: "neon", size, color: "#ff00aa", label: "BAR" }],
  lamp: [{ kind: "lamp", color: "#ffffff" }],
  water: [{ kind: "water", size }],
  loot: [
    { kind: "loot", style: "bag", best: null },
    { kind: "loot", style: "weapon", look: "pistol", best: null },
  ],
};

/** The first of the views' ids: no other number in the renderer is as high. */
const FIRST = 7_340_033;

/** Which of `ids` a renderer keeps and where, as paths of its fields: everything it reaches but Babylon's own objects. */
const holding = (root: object, ids: ReadonlySet<unknown>): Map<unknown, string[]> => {
  const found = new Map<unknown, string[]>();
  const seen = new Set<object>();
  const queue: [string, unknown][] = [["renderer", root]];
  for (let next = queue.pop(); next; next = queue.pop()) {
    const [path, value] = next;
    if (ids.has(value)) found.set(value, [...(found.get(value) ?? []), path]);
    if (typeof value !== "object" || value === null || seen.has(value) || ArrayBuffer.isView(value)) continue;
    if (typeof (value as { getClassName?: unknown }).getClassName === "function") continue;
    seen.add(value);
    if (value instanceof Map) for (const [k, v] of value) queue.push([`${path}(key)`, k], [`${path}(value)`, v]);
    else if (value instanceof Set) for (const v of value) queue.push([`${path}(member)`, v]);
    else for (const k of Object.keys(value)) queue.push([`${path}.${k}`, (value as Record<string, unknown>)[k]]);
  }
  return found;
};

describe("the views after a clear of the renderer (G-1875)", () => {
  it("keeps the id of no view, whatever its kind, nor of the scanner's focus", () => {
    const r = nullRenderer();
    const views = Object.values(VIEWS).flat();
    const ids = views.map((_, i) => (FIRST + i) as EntityId);
    views.forEach((v, i) => r.spawn(ids[i]!, v, at(i * 3)));
    for (const id of ids) r.setActivity(id, "phone");
    r.effects.setScanFocus(ids[1]!);
    r.frame(1 / 60);
    // Every view is somewhere: the walk sees the registries.
    const held = holding(r, new Set(ids));
    expect(views.filter((_, i) => !held.has(ids[i]!)).map((v) => v.kind)).toEqual([]);
    r.clear();
    // The map's views are let go of with the next frame (G-1121).
    r.frame(1 / 60);
    expect([...holding(r, new Set(ids)).values()].flat()).toEqual([]);
  });

  it("brings a character under the id a drone had, and lets go of the character, not of the drone", () => {
    const r = nullRenderer();
    const id = FIRST as EntityId;
    r.spawn(id, { kind: "drone" }, at(1));
    r.clear();
    r.spawn(id, { kind: "npc", preset: "civilian" }, at(5));
    r.attachCamera(id);
    expect(r.cameraTargetTransform?.position.x).toBe(5);
    r.despawn(id, "unloaded");
    expect(r.cameraTargetTransform).toBeNull();
  });
});

const SEKI = FIRST as EntityId;
const GANGER = (FIRST + 1) as EntityId;
const chest = { x: 0, y: 1.2, z: 1 };

/**
 * Every effect of `RenderPort`, as it may run when a game is loaded over it. `world`: held till the next one by design
 * and sent again by the app after a clear (`HudSync.reset`); `figure`: plays on the character's rig, gone with it.
 */
const EFFECTS: { readonly [K in EffectDescriptor["kind"]]: Extract<EffectDescriptor, { kind: K }> | "world" | "figure" } = {
  "muzzle-flash": { kind: "muzzle-flash", shooterId: SEKI, from: chest, to: { x: 0, y: 1, z: 9 } },
  "hit-spark": { kind: "hit-spark", at: chest, critical: true },
  "memory-glitch": { kind: "memory-glitch" },
  overdrive: { kind: "overdrive", active: true },
  heal: { kind: "heal" },
  heat: { kind: "heat", level: 3, searching: false },
  laser: { kind: "laser", shooterId: GANGER, targetId: SEKI, duration: 5 },
  block: { kind: "block", entityId: SEKI, parried: true, at: chest },
  explosion: { kind: "explosion", at: chest, radius: 5 },
  flinch: "figure",
  weapon: "figure",
  talk: "figure",
  reload: "figure",
  melee: "figure",
  stagger: "figure",
  "time-of-day": "world",
  "alarm-light": "world",
  "line-screens": "world",
  "line-wrecks": "world",
  "fara-holo": "world",
};

/** Every gameplay moment over the frame (ADR-0030); none lasts, or a load would lose it (G-1520, the test at the end). */
const MOMENTS: { readonly [K in GameplayFxEvent["kind"]]: Extract<GameplayFxEvent, { kind: K }> } = {
  "player-hurt": { kind: "player-hurt", amount: 40 },
  quickhack: { kind: "quickhack", phase: "applied" },
  dash: { kind: "dash", entityId: SEKI, at: chest, air: true },
  reflect: { kind: "reflect", defenderId: SEKI, at: chest, to: { x: 0, y: 1, z: 9 } },
};

/** What the screen's effects make of the next picture: the passes and the meshes drawn, the grade, the particles' pace, the flash light. */
const picture = (r: BabylonRenderer) => {
  const { scene } = (r as unknown as { stage: Stage }).stage;
  const { imageProcessing, chromaticAberration, grain } = r.grading.pipeline;
  const c = imageProcessing.colorCurves!;
  return {
    passes: r.rig.camera._postProcesses.flatMap((p) => (p ? [p.name] : [])),
    meshes: scene.meshes.flatMap((m) => (m.isEnabled() ? [m.name] : [])).sort(),
    grade: [imageProcessing.exposure, c.globalSaturation, c.globalDensity, chromaticAberration.aberrationAmount, grain.intensity],
    lines: r.speedLines.intensity,
    particles: scene.particleSystems.map((p) => [p.name, p.updateSpeed, (p as ParticleSystem).emitRate]),
    flash: (r.materials as unknown as { look: { flash: { w: number } } }).look.flash.w,
  };
};

/** A game with Seki followed by the camera and a ganger, a few frames on. */
const play = (r: BabylonRenderer): void => {
  r.spawn(SEKI, { kind: "heroine" }, at(0));
  r.spawn(GANGER, { kind: "enemy", preset: "ganger" }, at(5));
  r.attachCamera(SEKI);
  for (let i = 0; i < 3; i++) r.frame(1 / 60);
};

describe("the screen's effects after a clear of the renderer (G-1898)", () => {
  const starts: [string, (r: BabylonRenderer) => void][] = [
    ...Object.values(EFFECTS).flatMap((e): [string, (r: BabylonRenderer) => void][] => (typeof e === "string" ? [] : [[e.kind, (r) => r.playEffect(e)]])),
    ...Object.values(MOMENTS).map((e): [string, (r: BabylonRenderer) => void] => [e.kind, (r) => r.effects.gameplayFx(e)]),
    ["scanner", (r) => r.effects.setScanning(true)],
  ];

  it.each(starts)("leaves nothing of %s in the first frame on, without a fade, and plays it again in the next game", (_, start) => {
    const r = nullRenderer();
    r.frame(1 / 60);
    const rest = picture(r);
    play(r);
    const calm = picture(r);
    start(r);
    for (let i = 0; i < 2; i++) r.frame(1 / 60);
    // It shows: the picture sees this effect, so its end counts below.
    expect(picture(r)).not.toEqual(calm);
    r.clear();
    r.frame(1 / 60);
    expect(picture(r)).toEqual(rest);
    // In the next game it plays as in the first one: no part of it believes it is still on.
    play(r);
    start(r);
    for (let i = 0; i < 2; i++) r.frame(1 / 60);
    expect(picture(r)).not.toEqual(calm);
  });

  /**
   * The app hands the port's effects back after a load (`HudSync.reset`), not the moments, which go to the renderer past
   * the port: one that held till told otherwise would be lost with every load, as the heat's glow was (G-1520).
   */
  it.each(Object.values(MOMENTS))("lets $kind fade on its own within three seconds, with no clear", (moment) => {
    const r = nullRenderer();
    play(r);
    const calm = picture(r);
    r.effects.gameplayFx(moment);
    r.frame(1 / 60);
    expect(picture(r)).not.toEqual(calm);
    for (let i = 0; i < 3 * 60; i++) r.frame(1 / 60);
    expect(picture(r)).toEqual(calm);
  });
});
