import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type CarPose, ENEMY_TYPES, type StruckPose, type Transform, appearanceOfEnemy } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterViews } from "../src/renderer/character-views";
import { setWeaponDrawn } from "../src/renderer/characters";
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

  it.each(["hebi_ganger", "hebi_lookout", "hebi_enforcer", "tessen_guard"] as const)("a %s standing up goes as the crouch tells: low while it is down, his gun over a 1.2 m wall once it lets him fire (G-2120)", (who) => {
    const WALL = 1.2;
    /** Up to where the simulation fires (`STOOD`), at its pace (`COVER_CROUCH_TIME`), 60 steps a second; the gun comes up with him. */
    const risen = (to: number): { muzzle: number; head: number } => {
      const scene = new Scene(new NullEngine());
      const views = new CharacterViews({ scene, materials: new ToonMaterials(scene), shadow: { addCaster: () => undefined } as unknown as MoonShadow, camera: { camera: { position: new Vector3(2, 1.6, 2) } } as unknown as CameraRig, cameraTarget: () => null, lift: () => 0 });
      const hides: Transform = { ...STAND, crouch: 1, aim: 0, cover: { amount: 1, lateral: 0, low: true } };
      const type = ENEMY_TYPES[who];
      views.spawn(1, { kind: "enemy", preset: who === "tessen_guard" ? "corpo" : "ganger" }, STAND);
      views.setAppearance(1, appearanceOfEnemy(type));
      const rig = views.rigOf(1)!;
      setWeaponDrawn(rig, true, true);
      const draw = (t: Transform): void => {
        views.move(1, t);
        views.update(1 / 60);
      };
      for (let i = 0; i < 90; i++) draw(hides);
      for (let k = 1; 1 - k / 18 > to - 1e-6; k++) draw({ ...hides, crouch: 1 - k / 18, aim: Math.min(1, k / 18 / 0.7), cover: { amount: 1 - (k + 1) / 24, lateral: 0, low: true } });
      const at = new Vector3();
      expect(views.muzzleOf(1, at, new Vector3())).toMatchObject({ shown: true });
      rig.root.computeWorldMatrix(true);
      return { muzzle: at.y, head: rig.head.computeWorldMatrix(true).getTranslation().y };
    };
    const down = risen(1);
    expect(down.muzzle).toBeLessThan(WALL - 0.5);
    // Barely begun, he is still down behind it: not up before the simulation has him so.
    expect(risen(0.8).head - down.head).toBeLessThan(0.08);
    // The last step before he may fire, and the first he may.
    expect(risen(1 / 3).muzzle).toBeGreaterThan(WALL - 0.02);
    expect(risen(5 / 18).muzzle).toBeGreaterThan(WALL + 0.02);
  });

  it("the way in comes in over 0.12 s, and the way out no crouch leads eases off over its last 0.3 s", () => {
    const views = viewsOf();
    /** How much of the figure the clips have after `n` frames more of `at`. */
    const weight = (n: number, at: (i: number) => Transform): number => {
      for (let i = 1; i <= n; i++) frame(views, at(i));
      return coverFrames(views.rigOf(1)!).reduce((sum, f) => sum + f.w, 0);
    };
    const goesIn = (i: number): Transform => ({ ...STAND, cover: { amount: Math.min(1, (i * DT) / ENTER), lateral: 0, low: true } });
    // 0.067 s in, past half of the way; 0.133 s in, all of it.
    expect(weight(2, goesIn)).toBeCloseTo(0.583, 2);
    expect(weight(2, (i) => goesIn(i + 2))).toBeCloseTo(1, 3);
    weight(30, (i) => goesIn(i + 4));
    const goesOut = (i: number): Transform => (i * DT < EXIT ? { ...STAND, cover: { amount: 1 - (i * DT) / EXIT, lateral: 0, low: true } } : STAND);
    // The clip's 1.2 s: all of it to 0.9 s, past half still at 1.033 s.
    expect(weight(27, goesOut)).toBeCloseTo(1, 3);
    expect(weight(4, () => STAND)).toBeCloseTo(0.583, 2);
  });

  it("with no crouch told the way out plays at its clip's own pace, with one to where the crouch is (G-2120)", () => {
    const after = (crouch?: (t: number) => number): number => {
      const views = viewsOf();
      const told = (c: number | undefined): { crouch?: number } => (c === undefined ? {} : { crouch: c });
      for (const a of ramp(ENTER)) frame(views, { ...STAND, ...told(crouch && 1), cover: { amount: a, lateral: 0, low: true } });
      for (let i = 0; i < 20; i++) frame(views, { ...STAND, ...told(crouch && 1), cover: { amount: 1, lateral: 0, low: true } });
      let last = 0;
      for (const [i, a] of ramp(0.3).entries()) last = frame(views, { ...STAND, ...told(crouch?.((i + 1) * DT)), cover: { amount: 1 - a * 0.75, lateral: 0, low: true } }).hips;
      return last;
    };
    const [own, held, up] = [after(), after(() => 0.95), after((t) => Math.max(0, 1 - t / 0.3))];
    const down = after(() => 1);
    expect(own - down).toBeLessThan(0.1);
    // Off balance the crouch stands, and the figure with it.
    expect(held - down).toBeLessThan(0.03);
    expect(up - down).toBeGreaterThan(0.3);
  });

  it("back down before he is up, the clip of the way in takes him in 0.12 s, not his crouch's 0.3 (G-2120)", () => {
    const views = viewsOf();
    const hides = (amount: number, crouch: number): Transform => ({ ...STAND, crouch, cover: { amount, lateral: 0, low: true } });
    for (const a of ramp(ENTER)) frame(views, hides(a, 1));
    for (let i = 0; i < 20; i++) frame(views, hides(1, 1));
    // Half way up, then down again: 0.13 s on the crouch is not at three quarters yet.
    for (let i = 1; i <= 5; i++) frame(views, hides(1 - i / 12, 1 - i / 10));
    const weight = (): number => coverFrames(views.rigOf(1)!).reduce((sum, f) => sum + f.w, 0);
    expect(weight()).toBeCloseTo(0.5, 2);
    for (let i = 1; i <= 4; i++) frame(views, hides(7 / 12 + i / 12, 0.5 + i / 18));
    expect(weight()).toBeCloseTo(1, 3);
  });
});
