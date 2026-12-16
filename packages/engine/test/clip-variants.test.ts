import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine } from "../src/renderer/characters";
import { activityFrame } from "../src/renderer/clips/activity-clips";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { hurtIdleOf, idleClipOf, poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { turnClipFor } from "../src/renderer/clips/turn-clips";

/*
 * ADR-0090 point 15: the hurt turn on the spot, stumble about and spring as the Male Injured pack's
 * clips do; a man stands in one of the Action Adventure pack's idles (a woman never, G-870); someone
 * on the phone may pace to and fro as in “Talking Phone Pacing”.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;
/** Figures as the clips' choice sees them: a name (its seed) and a build. */
const figures = (prefix: string, masculine = false): CharacterRig[] =>
  Array.from({ length: 60 }, (_, i) => ({ root: { name: `${prefix}-${i}` }, masculine }) as unknown as CharacterRig);

describe("the variants from the Mixamo packs (ADR-0090 point 15)", () => {
  it("hurt, it turns on the spot with the injured clips, each way its own; unhurt with the plain ones", () => {
    for (const dyaw of [0.1, -0.1]) {
      const [plain, hurt] = [turnClipFor(dyaw, 0), turnClipFor(dyaw, 1)];
      expect([BODY_CLIPS.turnLeft, BODY_CLIPS.turnRight]).toContain(plain);
      expect([BODY_CLIPS.turnLeftHurt, BODY_CLIPS.turnRightHurt]).toContain(hurt);
      // The same way round: the clips' turn has the same sign.
      expect(Math.sign(hurt.turn ?? 0)).toBe(Math.sign(plain.turn ?? 0));
    }
  });

  it("a man stands in the Adventure idles as well, a woman never; the hurt may stumble about", () => {
    const men = new Set(figures("man", true).map(idleClipOf));
    for (const c of [BODY_CLIPS.idleM3, BODY_CLIPS.idleM4, BODY_CLIPS.idleM5]) expect(men).toContain(c);
    const women = new Set(figures("woman").map(idleClipOf));
    expect([...women].every((c) => c === BODY_CLIPS.idle || c === BODY_CLIPS.idleShift)).toBe(true);
    expect(new Set(figures("hurt").map(hurtIdleOf))).toContain(BODY_CLIPS.idleHurt3);
  });

  it("on the phone a third pace a metre and more to and fro; the rest stand", () => {
    const span = (r: CharacterRig): number => {
      const zs = Array.from({ length: 40 }, (_, i) => activityFrame(r, "phone", (i * BODY_CLIPS.phonePace.cycle) / 40)!.hips.z);
      return Math.max(...zs) - Math.min(...zs);
    };
    const spans = figures("caller").map(span);
    const pacing = spans.filter((s) => s > 1).length;
    expect(pacing).toBeGreaterThan(12);
    expect(spans.filter((s) => s < 0.3).length).toBeGreaterThan(24);
  });

  it("a hurt figure springs off the ground otherwise than an unhurt twin", () => {
    const [hurt, fine] = [buildHeroine(scene, materials, "hop"), buildHeroine(scene, materials, "hop")];
    hurt.hurt = 1;
    const frame = (r: CharacterRig, air?: number) => {
      animateRig(r, 0, DT, 0, {}, air === undefined ? {} : { air });
      poseLegsFromClips(r, { x: 0, z: 0 }, 0, DT, 0);
      poseBodyFromClips(r, 0, DT, 0);
    };
    for (let i = 0; i < 10; i++) [hurt, fine].forEach((r) => frame(r));
    const thighs = (r: CharacterRig) => [r.legL, r.legR, r.kneeL, r.kneeR].flatMap((n) => (n.rotationQuaternion ?? n.rotation.toQuaternion()).asArray());
    let most = 0;
    for (let i = 0; i < 10; i++) {
      [hurt, fine].forEach((r) => frame(r, 3));
      const [a, b] = [thighs(hurt), thighs(fine)];
      most = Math.max(most, ...a.map((v, k) => Math.abs(v - b[k]!)));
    }
    expect(most).toBeGreaterThan(0.05);
  });
});
