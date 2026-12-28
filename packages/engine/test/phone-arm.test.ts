import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type TransformNode, Vector3 } from "../src/babylon";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { ACTIVITY_BLEND_SECONDS } from "../src/renderer/activity-poses";
import { activityFrame } from "../src/renderer/clips/activity-clips";
import { STAND, fingerStage } from "./finger-measure";

/*
 * Holding a phone moves the fingers alone (G-2032): the arm keeps its hand clear of the body by the fingers of the clip (`handSpots`), and
 * fingers bent round the phone turned it too, a hand by up to 3 cm. The same typists twice (the clip goes with the figure's number): as the game has them, and with the clip's fingers.
 */
const WHO = [[1, "tomo"], [5, "salaryman"], [6, "goro"], [8, "mei"], [9, "nao"], [12, "setsuko"], [14, "akane"], [22, "takumi"]] as const;
const SECONDS = 20;
type Stage = ReturnType<typeof fingerStage>;
let [game, clip]: Stage[] = [];

const start = async (): Promise<Stage> => {
  const stage = fingerStage(() => 999);
  stage.cam.set(0, 1.5, 2);
  WHO.forEach(([id, cast]) => {
    stage.views.spawn(id, { kind: "npc", preset: "civilian", cast } as CharacterDescriptor, STAND);
    stage.acts.set(id, "phone");
  });
  await stage.ready();
  return stage;
};
const bone = (stage: Stage, id: number, name: string): Vector3 => (stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_R_${name}`) as TransformNode).computeWorldMatrix(true).getTranslation();

beforeAll(async () => {
  game = await start();
  clip = await start();
  const apply = clip.acts.apply.bind(clip.acts);
  const at = new Map<number, number>();
  clip.acts.apply = (id, rig, speed, dt, retarget, clock = dt) => {
    apply(id, rig, speed, dt, retarget, clock);
    at.set(id, (at.get(id) ?? 0) + clock);
    (rig.hands as { flat?: unknown }).flat = null;
    // Once the clip is all there: before that the fingers are on their way to it from rest.
    if (at.get(id)! > 2 * ACTIVITY_BLEND_SECONDS) activityFrame(rig, "phone", at.get(id)!)!.fingers!.slice(6).forEach((bend, i) => (rig.hands.fingers[6 + i] = bend));
  };
}, 30_000);
afterAll(() => {
  game!.scene.dispose();
  clip!.scene.dispose();
  vi.unstubAllGlobals();
});

describe("a phone in the hand and the arm (G-2032)", () => {
  it("moves the fingers alone: the elbow and the wrist go as with the clip's fingers", () => {
    const most = WHO.map(() => 0);
    for (let k = 1; k <= SECONDS * 30; k++) {
      game!.views.update(1 / 30);
      clip!.views.update(1 / 30);
      if (k % 10 === 0) WHO.forEach(([id], i) => (most[i] = Math.max(most[i]!, ...["LowerArm", "Hand"].map((b) => Vector3.Distance(bone(game!, id, b), bone(clip!, id, b)) * 1000))));
    }
    WHO.forEach(([, cast], i) => expect(most[i], cast).toBeLessThan(0.1));
  });

  it("goes round the phone as the activity comes, gives way to another and ends, never at once", () => {
    const [stage, id] = [game!, 8];
    const steps = (seconds: number): number[] =>
      Array.from({ length: Math.round(seconds * 60) }, () => {
        stage.views.update(1 / 60);
        return stage.views.rigOf(id)!.hands.flat?.w ?? 0;
      });
    const goes = (from: number, to: number, w: readonly number[]) => {
      expect(w.at(-1)).toBeCloseTo(to, 6);
      w.forEach((v, i) => expect(Math.abs(v - (i ? w[i - 1]! : from)), `step ${i}`).toBeLessThan(0.15));
    };
    stage.acts.set(id, null);
    goes(1, 0, steps(1));
    stage.acts.set(id, "phone");
    goes(0, 1, steps(1));
    stage.acts.set(id, "smoke");
    goes(1, 0, steps(1));
    stage.acts.set(id, "phone");
    goes(0, 1, steps(1));
  });
});
