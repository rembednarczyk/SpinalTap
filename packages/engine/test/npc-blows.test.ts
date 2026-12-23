import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine, startReload, startSwing } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { npcImpactOf, npcBlowClip, strikeClipOf, strikeTime } from "../src/renderer/clips/fist-clips";
import { npcBlowEase } from "../src/renderer/clips/move-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";

/*
 * The blows of NPCs (ADR-0125 4b2b1): two jabs of “Boxing” and the hook of “Fist Fight A” in turn,
 * each landing with the simulation's blow after the NPC's telegraphed windup, on a brawler with bare
 * fists and on a gunner whose magazine ran dry, who keeps the gun in the right hand.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 60;
/** The simulation's times for an NPC's blow of the fists: `npcWindup` and the jab's recovery. */
const WINDUP = 0.45;
const RECOVERY = 0.22;

const frame = (r: CharacterRig, speed = 0): void => {
  animateRig(r, speed, DT, 0, {});
  poseLegsFromClips(r, { x: 0, z: 0 }, speed, DT, 0);
  poseBodyFromClips(r, speed, DT, 0);
};
const figure = (name: string, fists: boolean): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.melee = r.fists = fists;
  for (let i = 0; i < 60; i++) frame(r);
  return r;
};
/** The NPC's next blow, its strike as the simulation has it: the first two of the combo in turn. */
const blow = (r: CharacterRig, n: number): void => startSwing(r, n % 2, WINDUP, RECOVERY, { own: false });
const at = (r: CharacterRig, n: CharacterRig["wristR"], along = 0): Vector3 => {
  r.root.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(new Vector3(0, -along, 0), n.computeWorldMatrix(true));
};
const SHIN = 0.42;

/** The clip of the blow under way. */
const clipOf = (r: CharacterRig) => (r.swing!.nth === undefined ? strikeClipOf(r.swing!.strike) : npcBlowClip(r.swing!.nth));

/** The figure threw `n` blows before this one, which is played to its end: the left fist's way ahead frame by frame. */
const thrown = (r: CharacterRig, n: number): number[] => {
  for (let i = 0; i < n; i++) blow(r, i);
  for (let i = 0; i < 60; i++) frame(r);
  blow(r, n);
  const out: number[] = [];
  while (r.swing) {
    frame(r);
    out.push(at(r, r.wristL).z);
  }
  return out;
};

describe("the clips of an NPC's blows (ADR-0125 4b2b1)", () => {
  it("two jabs, then the hook, whatever strikes of the combo the simulation throws; a kick between them counts for none", () => {
    const r = figure("turn", true);
    const clips = [];
    for (let n = 0; n < 6; n++) {
      blow(r, n);
      clips.push(clipOf(r));
      startSwing(r, 0, WINDUP, 0.65, { move: "kick", own: false });
      expect(r.swing!.nth).toBeUndefined();
    }
    const { npcJab, npcHook } = BODY_CLIPS;
    expect(clips).toEqual([npcJab, npcJab, npcHook, npcJab, npcJab, npcHook]);
  });

  it("hers stay the combo's own", () => {
    const r = figure("own", true);
    const clips = [0, 1, 2].map((strike) => {
      startSwing(r, strike, 0.12, 0.22, { own: true });
      return clipOf(r);
    });
    expect(clips).toEqual([BODY_CLIPS.punch, BODY_CLIPS.punch, BODY_CLIPS.punchCross]);
    // Nor do they count for an NPC's turn.
    blow(r, 0);
    expect(r.swing!.nth).toBe(0);
  });

  it.each([
    ["a brawler's jab", true, 0],
    ["a brawler's hook", true, 2],
    ["a dry gunner's jab", false, 0],
    ["a dry gunner's hook", false, 2],
  ] as const)("%s: the fist is furthest out within a frame of the simulation's blow", (name, fists, n) => {
    const out = thrown(figure(name, fists), n);
    // Drawn back first, so the blow can be read: the way out is from there.
    const start = out.indexOf(Math.min(...out.slice(0, Math.round(0.3 / DT))));
    // Till half way through the recovery: then the pose under it takes over.
    const way = out.slice(start, Math.round((WINDUP + RECOVERY / 2) / DT));
    const most = Math.max(...way);
    expect(most).toBeGreaterThan(way[0]! + 0.25);
    // Within a frame of the windup's end at the 2 cm flat top of its way.
    const near = way.map((z, i) => (z > most - 0.02 ? Math.abs((start + i + 1) * DT - WINDUP) : Infinity));
    expect(Math.min(...near)).toBeLessThanOrEqual(DT + 1e-6);
    expect(strikeTime(npcBlowClip(n), WINDUP, WINDUP, RECOVERY)).toBeCloseTo(npcImpactOf(npcBlowClip(n)), 6);
  });

  it.each([
    ["a brawler", true],
    ["a dry gunner", false],
  ] as const)("%s's feet stay on the ground in the blow", (name, fists) => {
    const lowest = (r: CharacterRig): number => Math.min(at(r, r.kneeL, SHIN).y, at(r, r.kneeR, SHIN).y);
    const ground = lowest(buildHeroine(scene, materials, "plain"));
    for (const n of [0, 2]) {
      const r = figure(`feet ${name} ${n}`, fists);
      for (let i = 0; i < n; i++) blow(r, i);
      blow(r, n);
      while (r.swing) {
        frame(r);
        expect(lowest(r)).toBeGreaterThan(ground - 0.015);
      }
    }
  });

  it("a blow is all in 0.1 s after its start and gives way from the moment it lands", () => {
    const ease = (t: number): number => npcBlowEase(t, WINDUP, RECOVERY);
    expect([ease(0), ease(0.11), ease(WINDUP - 0.01), ease(WINDUP + RECOVERY)]).toEqual([0, 1, 1, expect.closeTo(0, 9)]);
    expect(ease(0.09)).toBeLessThan(1);
    expect(ease(WINDUP + 0.03)).toBeLessThan(1);
    // Half way through the recovery he is half way up from the lunge.
    expect(ease(WINDUP + RECOVERY / 2)).toBeCloseTo(0.5, 6);
  });
});

describe("a gunner's punch with an empty gun (ADR-0125 4b2b1)", () => {
  it("the right hand keeps the gun as it was, the left one closes to a fist and lets go after", () => {
    const [r, twin] = [figure("dry", false), figure("dry", false)];
    const open = r.hands.fist[0] * r.hands.hold[0];
    blow(r, 0);
    while (r.swing!.elapsed < WINDUP) for (const g of [r, twin]) frame(g);
    expect(r.hands.fist[0]).toBeGreaterThan(0.95);
    expect(r.hands.hold[0]).toBeGreaterThan(0.95);
    expect(r.armR.rotation.x).toBeCloseTo(twin.armR.rotation.x, 3);
    expect(r.elbowR.rotation.x).toBeCloseTo(twin.elbowR.rotation.x, 3);
    while (r.swing) frame(r);
    frame(r);
    expect(r.hands.fist[0] * r.hands.hold[0]).toBeCloseTo(open, 6);
  });

  it("cuts the reload short: what is left of it runs out in a quarter of a second, without the blow it goes on", () => {
    const left = (seconds: number, swings: boolean): number => {
      const r = figure("reload", false);
      startReload(r, 2);
      if (swings) blow(r, 0);
      for (let i = 0; i < Math.round(seconds / DT); i++) frame(r);
      return r.reload;
    };
    expect(left(0.2, true)).toBeGreaterThan(0);
    expect(left(0.2, true)).toBeLessThan(0.6);
    expect(left(0.27, true)).toBe(0);
    expect(left(0.27, false)).toBeCloseTo(1.73, 2);
  });
});

describe("“Taunt” for the thug's challenge (ADR-0125 4b2b2)", () => {
  it("opens the arms from the guard and brings them back up", () => {
    const clip = BODY_CLIPS.taunt;
    expect(clip.cycle).toBeCloseTo(2.1, 2);
    // The upper arms' height (the chest's frame): up in the guard at both ends, down and open between.
    const high = (f: number): number => clip.arms[f * 18 + 4]! + clip.arms[f * 18 + 13]!;
    const middle = Math.round(clip.frames / 2);
    expect(high(0)).toBeGreaterThan(high(middle) + 0.5);
    expect(high(clip.frames - 1)).toBeGreaterThan(high(middle) + 0.5);
  });
});
