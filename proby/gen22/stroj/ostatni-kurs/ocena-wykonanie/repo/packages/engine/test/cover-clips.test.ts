import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { CarPose, StruckPose, Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { coverFrames } from "../src/renderer/clips/cover-clips";

/*
 * ADR-0129 stage 1: cover from the Action Adventure pack's clips, posed as the game poses a figure
 * (`CharacterViews`). The way in behind a low cover ends with the hips as low as the crouch's, the
 * way out stands her up, and neither the hips nor the head jump between frames; behind a high cover
 * she stands and steps along it either way.
 */

const DT = 1 / 30;
const STAND: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
/** The simulation's ways in and out (ADR-0129 point 2) and its crouch's (ADR-0016), linear. */
const ENTER = 0.5;
const EXIT = 0.4;
const CROUCH = 0.22;

interface Sample {
  readonly hips: number;
  readonly head: number;
  /** The left knee across (x): the legs stepping along the wall. */
  readonly knee: number;
}

const viewsOf = (coverPreview?: "low" | "high"): CharacterViews => {
  const scene = new Scene(new NullEngine());
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
    ...(coverPreview ? { coverPreview } : {}),
  });
  views.spawn(1, { kind: "heroine" }, STAND);
  return views;
};

/** One frame of `t`, as the renderer draws it: the hips' and the head's heights. */
const frame = (views: CharacterViews, t: Transform): Sample => {
  views.move(1, t);
  views.update(DT);
  const rig = views.rigOf(1)!;
  rig.root.computeWorldMatrix(true);
  const at = (n: typeof rig.head): Vector3 => n.computeWorldMatrix(true).getTranslation();
  return { hips: at(rig.legL).y, head: at(rig.head).y, knee: at(rig.kneeL).x };
};

const ramp = (seconds: number): number[] => Array.from({ length: Math.round(seconds / DT) }, (_, i) => Math.min(1, (i + 1) * (DT / seconds)));

/** A second standing, in behind a cover, a second in it (moving along it at `lateral`), out and a second standing. */
const play = (low: boolean, lateral = 0): { readonly s: Sample[]; readonly held: number } => {
  const views = viewsOf();
  const s: Sample[] = [];
  const at = (amount: number, along = 0): Transform => ({ ...STAND, cover: { amount, lateral: along, low } });
  for (let i = 0; i < 30; i++) s.push(frame(views, STAND));
  for (const a of ramp(ENTER)) s.push(frame(views, at(a)));
  for (let i = 0; i < 30; i++) s.push(frame(views, at(1, i < 20 ? lateral : 0)));
  const held = s.length - 1;
  for (const a of ramp(EXIT)) s.push(frame(views, at(1 - a)));
  for (let i = 0; i < 30; i++) s.push(frame(views, STAND));
  return { s, held };
};

/** The figure crouched still for a second and a half, as the simulation crouches it. */
const crouched = (): Sample => {
  const views = viewsOf();
  for (let i = 0; i < 30; i++) frame(views, STAND);
  let last = frame(views, STAND);
  for (const c of [...ramp(CROUCH), ...ramp(1).map(() => 1)]) last = frame(views, { ...STAND, crouch: c });
  return last;
};

const mostPerFrame = (s: readonly Sample[], k: keyof Sample): number => Math.max(...s.slice(1).map((x, i) => Math.abs(x[k] - s[i]![k])));

describe("cover from the clips (ADR-0129)", () => {
  it("the way in behind a low cover ends on the crouch's height, and out stands her up", () => {
    const { s, held } = play(true);
    const down = crouched();
    expect(Math.abs(s[held]!.hips - down.hips)).toBeLessThan(0.02);
    expect(Math.abs(s.at(-1)!.hips - s[29]!.hips)).toBeLessThan(0.02);
    expect(mostPerFrame(s, "hips")).toBeLessThan(0.1);
    expect(mostPerFrame(s, "head")).toBeLessThan(0.1);
  });

  it("behind a high cover she stands, still and stepping along it either way", () => {
    for (const lateral of [0, 1.2, -1.2]) {
      const { s, held } = play(false, lateral);
      const along = s.slice(held - 25, held - 10).map((x) => x.knee);
      expect(s[held]!.head).toBeGreaterThan(s[29]!.head - 0.15);
      // Moving along it the legs step; still, they stand.
      expect(Math.max(...along) - Math.min(...along) > 0.05).toBe(lateral !== 0);
      expect(mostPerFrame(s, "hips")).toBeLessThan(0.1);
      expect(mostPerFrame(s, "head")).toBeLessThan(0.1);
    }
  });

  it("knocked out or grabbed on its way out of a low cover, the way out stops at once (G-1480)", () => {
    for (const down of [{ unconscious: true }, { grab: "hold" as const }]) {
      const views = viewsOf();
      const at = (amount: number): Transform => ({ ...STAND, cover: { amount, lateral: 0, low: true } });
      for (const a of ramp(ENTER)) frame(views, at(a));
      for (let i = 0; i < 10; i++) frame(views, at(1));
      // Standing up to fire: the way out under way, then out of the fight (the simulation takes the cover at once).
      for (const a of ramp(EXIT).slice(0, 4)) frame(views, at(1 - a));
      frame(views, { ...STAND, ...down });
      expect(coverFrames(views.rigOf(1)!), JSON.stringify(down)).toEqual([]);
    }
    // Neither down: the way out plays on to its end after the cover is gone.
    const views = viewsOf();
    for (const a of ramp(ENTER)) frame(views, { ...STAND, cover: { amount: a, lateral: 0, low: true } });
    for (const a of ramp(EXIT).slice(0, 4)) frame(views, { ...STAND, cover: { amount: 1 - a, lateral: 0, low: true } });
    frame(views, STAND);
    expect(coverFrames(views.rigOf(1)!).length).toBeGreaterThan(0);
  });

  it("struck by a car on its way out of a low cover, the way out stops at once (G-1485)", () => {
    const views = viewsOf();
    const at = (amount: number): Transform => ({ ...STAND, cover: { amount, lateral: 0, low: true } });
    for (const a of ramp(ENTER)) frame(views, at(a));
    for (let i = 0; i < 10; i++) frame(views, at(1));
    for (const a of ramp(EXIT).slice(0, 4)) frame(views, at(1 - a));
    // The car's throw as the simulation sends it (`strike-run.ts`): carried on the bonnet, the old clip with it.
    const car: CarPose = { act: "thrown", t: 0.05, yaw: 0, seat: { x: 0, y: 0, z: 0 }, floor: 0 };
    const track = [{ t: 0, at: { x: 0, y: 0.97, z: 0 } }];
    const struck: StruckPose = { kind: "wrap", phase: "carried", t: 0.05, track, hits: [], rest: { at: { x: 0, y: 0.15, z: 4 }, yaw: 0, t: 2 }, up: 3, spin: 0, fatal: false };
    frame(views, { ...STAND, car, struck });
    expect(coverFrames(views.rigOf(1)!)).toEqual([]);
  });

  it("the preview takes the followed figure in behind the cover, turned with her back to it, and out", () => {
    const views = viewsOf("low");
    const rig = views.rigOf(1)!;
    const seen: { cover: number; yaw: number; hips: number }[] = [];
    for (let i = 0; i < 9 * 30; i++) {
      const s = frame(views, STAND);
      seen.push({ cover: rig.cover?.amount ?? 0, yaw: rig.root.rotation.y, hips: s.hips });
    }
    // Facing the cover before the way in, away from it in (the simulation's yaw), and down behind it.
    expect(seen[15]!.yaw).toBeCloseTo(BODY_CLIPS.coverEnter.turn!, 3);
    expect(seen[75]!).toMatchObject({ cover: 1, yaw: 0 });
    expect(seen[75]!.hips).toBeLessThan(seen[15]!.hips - 0.3);
    expect(seen.at(-1)!.cover).toBe(0);
  });
});
