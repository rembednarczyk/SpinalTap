import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type TransformNode, Vector3 } from "../src/babylon";
import { clearArms } from "../src/renderer/arm-clear";
import type { CharacterRig } from "../src/renderer/character-rig";
import { BodyColumns, BodyRoom } from "../src/renderer/body-room";
import { armScene, worldOf } from "./arm-scene";

/* What the free arms go by (G-2104, G-2097): the table of distances round a body, and where an arm hangs between a stand and a walk. */

/** Half the width of the box's body and half its depth (m). */
const [HALF, DEEP] = [0.15, 0.1];
const ARM = { shoulder: 0.15, upper: 0.25, fore: { out: 0, down: 0.22, ahead: 0 }, hand: 0.16, cuff: 0, loose: 0 } as const;

describe("the distances round a body", () => {
  /** A box from the shoulders down to 75 cm under them, without a side between `from` and `to`. */
  const box = (from = 0, to = 0): BodyRoom => {
    const columns = new BodyColumns();
    const side = (top: number, end: number): void => {
      columns.triangle(HALF, top, -DEEP, 0, end - top, 0, 0, 0, 2 * DEEP);
      columns.triangle(HALF, end, DEEP, 0, top - end, 0, 0, 0, -2 * DEEP);
    };
    if (to > from) side(0, from);
    side(to, 0.75);
    return BodyRoom.of(columns, ARM);
  };
  const way = new Float64Array(3);
  const at = (room: BodyRoom, x: number, y: number, z = 0): number => room.distance(x, y, z, way);

  it("are true to a centimetre beside it, from the elbows to the fingertips", () => {
    const room = box();
    for (const y of [0.2, 0.31, 0.45, 0.62, 0.7])
      for (const off of [0.02, 0.05, 0.08]) {
        expect(Math.abs(at(room, HALF + off, y) - off), `${off} off, ${y} down`).toBeLessThan(0.01);
        expect(way[0]).toBeGreaterThan(0.02);
        // The other side is its mirror.
        expect(Math.abs(at(room, -HALF - off, y) - off)).toBeLessThan(0.01);
        expect(way[0]).toBeLessThan(-0.02);
      }
    expect(at(room, HALF - 0.05, 0.45)).toBeLessThan(-0.035);
    // Nothing is further than 12 cm: a hand there is let go of.
    expect(at(room, HALF + 1, 0.45)).toBe(0.12);
    expect(at(room, HALF + 0.19, 0.45)).toBeCloseTo(0.12, 6);
    // Before it, over the edge of its depth.
    expect(Math.abs(at(room, 0.05, 0.45, DEEP + 0.06) - 0.06)).toBeLessThan(0.015);
    // Off its edge, whichever knots it falls between.
    for (const off of [0.02, 0.035, 0.05]) expect(Math.abs(at(room, HALF + off, 0.45, DEEP + off) - off * Math.SQRT2), `${off} off the edge`).toBeLessThan(0.012);
  });

  it("are told up to 12 cm, and no further", () => {
    const room = box();
    expect(at(room, HALF + 0.105, 0.45)).toBeGreaterThan(0.095);
    expect(at(room, HALF + 0.2, 0.45)).toBeCloseTo(0.12, 6);
    expect(at(room, 2, 0.45)).toBeCloseTo(0.12, 6);
  });

  // A short skirt's hem is at the hands, a long one's goes on out past them.
  it.each([[-0.04, 0], [0, 0], [0.02, 0.67], [0.04, 1]])("a skirt %d m a side wider at the fingertips than at the wrists is %d of a long one", (wider, long) => {
    const columns = new BodyColumns();
    const [wrist, tips] = [0.48, 0.64];
    columns.triangle(HALF, 0, -DEEP, 0, wrist, 0, 0, 0, 2 * DEEP);
    columns.triangle(HALF, wrist, 0, 0, -wrist, 0, 0, 0, DEEP);
    columns.triangle(HALF, wrist, 0, wider, tips - wrist, 0, 0, 0, DEEP);
    columns.triangle(HALF + wider, tips, 0, 0, 0.1, 0, 0, 0, DEEP);
    expect(BodyRoom.of(columns, { ...ARM, fore: { out: 0, down: wrist - ARM.upper, ahead: 0 } }).long).toBeCloseTo(long, 1);
  });

  it("go over an arm-hole of 12 cm, not over a gap of 20", () => {
    expect(at(box(0.34, 0.46), HALF, 0.4)).toBeLessThan(0.01);
    expect(at(box(0.3, 0.5), HALF, 0.4)).toBeGreaterThan(0.05);
  });
});

describe("a hanging arm", () => {
  const scene = armScene();
  beforeAll(scene.warm, 20_000);
  afterAll(() => scene.stage.scene.getEngine().dispose());
  afterEach(() => vi.unstubAllGlobals());

  /** Puts the arms back as they are now. */
  const poseOf = ({ armL, elbowL, armR, elbowR }: CharacterRig): (() => void) => {
    const turns = ([armL, elbowL, armR, elbowR] as TransformNode[]).map((n) => [n, n.rotation.clone(), n.rotationQuaternion?.clone() ?? null] as const);
    return () => {
      for (const [n, euler, q] of turns) {
        n.rotation.copyFrom(euler);
        n.rotationQuaternion = q?.clone() ?? null;
      }
    };
  };

  it("hangs where it stays from the first frame", async () => {
    for (const cast of ["mei", "hana", "ume"]) {
      const d = await scene.dressed(cast);
      const first = scene.watch(d, {}, 1);
      scene.go(d, {}, 45);
      const later = scene.watch(d, {}, 1);
      for (const side of [0, 1] as const) expect(Math.abs(first.out[side] - later.out[side]), cast).toBeLessThan(1);
      scene.leave(d);
    }
  });

  it("goes back from before a wide skirt's hip as the walk begins, by the speed, both of them", async () => {
    const d = await scene.dressed("hana");
    scene.go(d, {}, 60);
    const again = poseOf(d.rig);
    /** How far ahead of the shoulder each wrist is, from the same pose, `seconds` of that speed on. */
    const ahead = (speed: number, seconds = 1): number[] => {
      for (let i = 0; i < 30 * seconds; i++) {
        again();
        clearArms(d.rig, speed, 1 / 30);
      }
      const into = d.rig.body.computeWorldMatrix(true).clone().invert();
      return [d.rig.wristL, d.rig.wristR].map((n) => Vector3.TransformCoordinates(worldOf(n), into).z);
    };
    const [stand, slow, walk] = [ahead(0), ahead(0.3), ahead(1.4)];
    ahead(0);
    // Not within a frame, as her speed does: some 60% of the way in a fifth of a second.
    const going = ahead(1.4, 0.2);
    for (const side of [0, 1]) {
      const all = stand[side]! - walk[side]!;
      expect(all).toBeGreaterThan(0.03);
      const share = (stand[side]! - slow[side]!) / all;
      expect(share).toBeGreaterThan(0.35);
      expect(share).toBeLessThan(0.65);
      const gone = (stand[side]! - going[side]!) / all;
      expect(gone).toBeGreaterThan(0.45);
      expect(gone).toBeLessThan(0.75);
    }
    scene.leave(d);
  });

  it("passes the trousers a few millimetres further off in a walk than it hangs by them in a stand, both of them", async () => {
    const d = await scene.dressed("kaito");
    scene.go(d, {}, 60);
    const again = poseOf(d.rig);
    /** How far aside each wrist is, once the arms are where they hang at that speed. */
    const aside = (speed: number): number[] => {
      for (let i = 0; i < 25; i++) {
        again();
        clearArms(d.rig, speed, 1);
      }
      const into = d.rig.body.computeWorldMatrix(true).clone().invert();
      return [d.rig.wristL, d.rig.wristR].map((n) => Math.abs(Vector3.TransformCoordinates(worldOf(n), into).x));
    };
    const [stand, walk] = [aside(0), aside(1.4)];
    for (const side of [0, 1]) {
      expect(walk[side]! - stand[side]!).toBeGreaterThan(0.002);
      expect(walk[side]! - stand[side]!).toBeLessThan(0.01);
    }
    scene.leave(d);
  });
});
