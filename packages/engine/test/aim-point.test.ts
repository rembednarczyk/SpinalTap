import { beforeAll, describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { aimLook, aimShot, updateAimTurn } from "../src/renderer/aim-point";
import { animateRig } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { gunShape, onGun } from "./body-geometry";
import { type Cast, POINTS, arm, cast, heldGun, palmOf } from "./two-hand-cast";

/*
 * The gun points where the crosshair is (the user's ask of 17.11): aimed, the barrel lies on the
 * line from the muzzle to the aim point, so the tracer leaves along it. The point is off to the
 * right and above, and close by, where straight ahead was 30° and more out.
 */

type Kind = "pistol" | "rifle" | "shotgun" | "smg";
const DEG = 180 / Math.PI;

/** Plays a second aimed at `point` (world) as the views do: the turn, then the rig, then the model and the gun. */
const aimAt = (c: Cast, point: Vector3, frames = 30): void => {
  for (let i = 0; i < frames; i++) {
    aimShot(c.rig, { x: 0, y: 1.5, z: 0 }, point);
    updateAimTurn(c.rig);
    animateRig(c.rig, 0, 1 / 30, 0, { aim: 1 });
    c.models.update(1 / 30, i / 30);
    c.loadouts.update(c.rig);
  }
};

/** Degrees between the barrel and the line from the muzzle to `point`. */
const offTarget = (c: Cast, point: Vector3): number => {
  const at = new Vector3();
  const dir = new Vector3();
  const held = c.loadouts.muzzle(c.rig, at, dir);
  expect(held?.shown).toBe(true);
  const to = point.subtract(at).normalize();
  return (Math.acos(Math.min(1, Vector3.Dot(dir, to))) * 180) / Math.PI;
};

const SPOTS = [
  { name: "up and to the right, 8 m", point: new Vector3(3, 5.5, 7), slide: 0.12 },
  { name: "down a stair, 6 m", point: new Vector3(-1, -1.5, 6), slide: 0.05 },
  { name: "ahead, 15 m", point: new Vector3(0, 1.5, 15), slide: 0.05 },
] as const;

describe.each([["heroine"], [null]] as const)("the gun points at the aim point: %s", (who) => {
  let c: Cast;
  beforeAll(async () => {
    c = await cast(who);
  }, 60_000);

  it.each(["pistol", "rifle", "shotgun", "smg"] as const)("%s: aimed, the barrel lies on the line to the point", async (kind: Kind) => {
    await arm(c, kind);
    for (const s of SPOTS) {
      aimAt(c, s.point);
      // Before: 26-43° off the points out of line, 6° off the one ahead.
      expect(offTarget(c, s.point), s.name).toBeLessThan(2);
      if (kind === "pistol") continue;
      // Both hands stay on the turned gun; turned far up and aside, the left slides along the fore-end a little (its reach).
      const gun = gunShape(heldGun(c, kind)!);
      expect(Vector3.Distance(palmOf(c, "L"), onGun(gun, ...POINTS[kind].fore)), `${s.name}: left palm`).toBeLessThan(s.slide);
      expect(Vector3.Distance(palmOf(c, "R"), onGun(gun, ...POINTS[kind].grip)), `${s.name}: right palm`).toBeLessThan(0.05);
    }
  });

  it("the player's gun follows the look: pitched up, the barrel rises with it", async () => {
    await arm(c, "pistol");
    const dir = (pitch: number): number => {
      for (let i = 0; i < 30; i++) {
        aimLook(c.rig, { x: 0, y: 0, z: 0 }, 0, pitch, 0);
        updateAimTurn(c.rig);
        animateRig(c.rig, 0, 1 / 30, 0, { aim: 1 });
        c.models.update(1 / 30, i / 30);
        c.loadouts.update(c.rig);
      }
      const at = new Vector3();
      const d = new Vector3();
      c.loadouts.muzzle(c.rig, at, d);
      return d.y;
    };
    // The simulation's pitch is positive looking down.
    expect(dir(-0.5)).toBeGreaterThan(Math.sin(0.5) - 0.05);
    expect(dir(0.4)).toBeLessThan(-Math.sin(0.4) + 0.05);
  });
});

describe.each([["heroine"], [null]] as const)("standing aimed, the idle's sway leaves the gun on the point: %s (G-1610)", (who) => {
  let c: Cast;
  beforeAll(async () => {
    c = await cast(who);
  }, 60_000);

  /** Degrees off the point 10 m ahead over the second of 2 s standing aimed, the mean and the most; with the body clips as the views lay them, or the rig alone. */
  const offStanding = (hurt: number, clips: boolean): [number, number] => {
    c.rig.hurt = hurt;
    const point = new Vector3(0, 1.5, 10);
    let [sum, most, n] = [0, 0, 0];
    for (let i = 0; i < 60; i++) {
      aimShot(c.rig, { x: 0, y: 1.5, z: 0 }, point);
      updateAimTurn(c.rig);
      animateRig(c.rig, 0, 1 / 30, 0, { aim: 1 });
      if (clips) {
        poseLegsFromClips(c.rig, { x: 0, z: 0 }, 0, 1 / 30, 0);
        poseBodyFromClips(c.rig, 0, 1 / 30, 0);
      }
      c.models.update(1 / 30, i / 30);
      c.loadouts.update(c.rig);
      if (i < 30) continue;
      const off = offTarget(c, point);
      [sum, most, n] = [sum + off, Math.max(most, off), n + 1];
    }
    return [sum / n, most];
  };

  it.each(["pistol", "rifle"] as const)("%s: the idle and the hurt stance turn the gun no further off than the rig alone holds it", async (kind: Kind) => {
    await arm(c, kind);
    // The rig alone 0.3-1° off (the barrel beside the right shoulder the aim is reckoned from).
    const [bare] = offStanding(0, false);
    for (const hurt of [0, 1]) {
      // Before: 3.4-4.3° off unhurt, 3.6-4.8° hurt, nearly all of it the idle's torso held aside.
      const [mean, most] = offStanding(hurt, true);
      expect(mean - bare, `hurt ${hurt}`).toBeLessThan(0.3);
      expect(most - bare, `hurt ${hurt}, at most`).toBeLessThan(0.5);
    }
  }, 60_000);
});

describe("hurt, the gun still points at the aim point (G-1594, G-1608)", () => {
  let c: Cast;
  beforeAll(async () => {
    c = await cast("heroine");
  }, 60_000);

  /** A frame at `z` and `speed` (m/s), `aim` held up (0..1) at `point`, with the body clips as the views lay them. */
  const step = (i: number, z: number, speed: number, aim: number, point: Vector3 | null): void => {
    if (point) aimShot(c.rig, { x: 0, y: 1.5, z }, point);
    updateAimTurn(c.rig);
    animateRig(c.rig, speed, 1 / 30, 0, { aim });
    poseLegsFromClips(c.rig, { x: 0, z }, speed, 1 / 30, 0);
    poseBodyFromClips(c.rig, speed, 1 / 30, 0);
    c.rig.root.position.z = z;
    c.models.update(1 / 30, i / 30);
    c.loadouts.update(c.rig);
  };

  /** Degrees off the point 10 m ahead over the second of 4 s aimed at `speed` (m/s): the mean and the most, and the head's pitch (up +) on the mean. */
  const offMoving = (hurt: number, speed: number): [number, number, number] => {
    c.rig.hurt = hurt;
    let [z, sum, most, head, n] = [0, 0, 0, 0, 0];
    for (let i = 0; i < 120; i++) {
      z += speed / 30;
      const point = new Vector3(0, 1.5, z + 10);
      step(i, z, speed, 1, point);
      if (i < 60) continue;
      const off = offTarget(c, point);
      sum += off;
      most = Math.max(most, off);
      c.rig.head.computeWorldMatrix(true);
      head += Math.asin(Vector3.Forward().applyRotationQuaternion(c.rig.head.absoluteRotationQuaternion).y);
      n++;
    }
    return [sum / n, most, (head / n) * DEG];
  };

  it.each(["pistol", "rifle"] as const)("%s: aimed on the move and standing, the hurt torso does not lower the gun", async (kind: Kind) => {
    await arm(c, kind);
    // Standing, the unhurt idle holds it 0.5-0.8° off (3.6-4.1° before G-1610): hurt, no further off than that.
    const [still] = offMoving(0, 0);
    for (const hurt of [0.57, 1]) {
      // Before: 20-23° off on the move, 30° at most; standing 12-26°.
      const [mean, most] = offMoving(hurt, 2.9);
      expect(mean, `hurt ${hurt} moving`).toBeLessThan(2);
      expect(most, `hurt ${hurt} moving, at most`).toBeLessThan(3);
      expect(offMoving(hurt, 0)[0], `hurt ${hurt} standing`).toBeLessThan(still + 1);
    }
  }, 60_000);

  it.each(["pistol", "rifle"] as const)("%s: aimed on the move, the hurt head looks ahead as the unhurt one, not up over the straightened torso", async (kind: Kind) => {
    await arm(c, kind);
    for (const speed of [1.2, 4.5]) {
      const fine = offMoving(0, speed)[2];
      // Before: 5-12° above the unhurt head's.
      for (const hurt of [0.57, 1]) expect(Math.abs(offMoving(hurt, speed)[2] - fine), `hurt ${hurt} at ${speed} m/s`).toBeLessThan(2);
    }
  }, 60_000);

  /**
   * Two seconds lowered at `speed` (m/s), then the gun up at the point 10 m ahead: an NPC's in one
   * frame (`aim` 1), or a shot's (`aimHold`, it rises at `AIM_RISE`). The torso's most turn a frame
   * (degrees) over the last second lowered and over the half second raised, and the gun's degrees
   * off the point in the frames after the one it came up in.
   */
  const raise = (hurt: number, speed: number, shot: boolean): { steady: number; up: number; off: number[] } => {
    c.rig.hurt = hurt;
    let [z, steady, up] = [0, 0, 0];
    let was: Quaternion | null = null;
    const off: number[] = [];
    for (let i = 0; i < 75; i++) {
      z += speed / 30;
      const point = i < 60 ? null : new Vector3(0, 1.5, z + 10);
      if (shot && point) c.rig.aimHold = 0.5;
      step(i, z, speed, !shot && point ? 1 : 0, point);
      c.rig.body.computeWorldMatrix(true);
      const q = c.rig.body.absoluteRotationQuaternion.clone();
      const turn = was ? 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(was, q)))) * DEG : 0;
      was = q;
      if (i >= 30 && i < 60) steady = Math.max(steady, turn);
      if (i >= 60) up = Math.max(up, turn);
      if (point && i > 60 && i < 64) off.push(offTarget(c, point));
    }
    return { steady, up, off };
  };

  it("an NPC's aim up in one frame straightens the hurt torso over a few", async () => {
    await arm(c, "pistol");
    // Before: 21° in the frame it came up, the walk's own up to 5.5° a frame. At `AIM_RISE` it is
    // over three frames, about as a shot's (8° standing, 13° on the move).
    expect(raise(1, 0, false).up, "standing").toBeLessThan(11);
    const walking = raise(1, 2.9, false);
    expect(walking.up - walking.steady, "at 2.9 m/s, over the walk's own").toBeLessThan(9);
  }, 60_000);

  it.each(["pistol", "rifle"] as const)("%s: after a shot the hurt torso straightens with the gun, not after it", async (kind: Kind) => {
    await arm(c, kind);
    for (const speed of [0, 2.9]) {
      const fine = raise(0, speed, true).off;
      // Straightened over 0.15 s, the gun was 25° and 12° off two frames after the shot, 13° and 4.5° straightened with it.
      raise(1, speed, true).off.forEach((off, i) => expect(off, `${speed} m/s, frame ${i + 1}`).toBeLessThan(fine[i]! + 6));
    }
  }, 60_000);
});
