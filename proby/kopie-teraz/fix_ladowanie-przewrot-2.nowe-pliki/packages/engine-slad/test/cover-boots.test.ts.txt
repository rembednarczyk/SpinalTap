import { describe, expect, it } from "vitest";
import { Quaternion, Vector3, VertexBuffer } from "../src/babylon";
import { animateRig } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { stepCover } from "../src/renderer/clips/cover-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { worldOf } from "./t-pose";
import { type Cast, cast } from "./two-hand-cast";

/*
 * The dressed models' boots behind a low cover (G-2035): their feet were stiff on shins leant 32-42°
 * ahead, so the ankles stood on the ground and the boots' fronts 10 cm under it. Measured on the
 * skinned mesh, against the boots of the figure standing.
 */

const DT = 1 / 60;
const [EXIT, CROUCH] = [0.4, 0.3];

/** Every third vertex under the shins' lower half, by mesh: the boots. */
const bootsOf = (c: Cast): (() => number) => {
  const parts = c.meshes!.flatMap((m) => {
    if (!m.isEnabled() || !m.getTotalVertices()) return [];
    m.computeWorldMatrix(true);
    const p = m.getVerticesData(VertexBuffer.PositionKind)!;
    const ids: number[] = [];
    for (let i = 0; i < p.length; i += 9) if (Vector3.TransformCoordinates(new Vector3(p[i]!, p[i + 1]!, p[i + 2]!), m.getWorldMatrix()).y < 0.2) ids.push(i);
    return ids.length ? [{ m, ids }] : [];
  });
  expect(parts.length).toBeGreaterThan(0);
  return () =>
    Math.min(
      ...parts.flatMap(({ m, ids }) => {
        m.computeWorldMatrix(true);
        m.skeleton?.prepare(true);
        const p = m.getPositionData(true, true)!;
        return ids.map((i) => Vector3.TransformCoordinates(new Vector3(p[i]!, p[i + 1]!, p[i + 2]!), m.getWorldMatrix()).y);
      }),
    );
};

describe("the boots behind a low cover (G-2035)", () => {
  it.each(["ganger", "heroine"] as const)("the %s's stand on the floor as they do standing, in it and on the way in and out", async (who) => {
    const c = await cast(who);
    const r = c.rig;
    const lowest = bootsOf(c);
    /** One frame, `amount` of the way in (null out of it; `down`: knocked out or grabbed, the way out stops at once). */
    const frame = (amount: number | null, crouch: number, down = false): void => {
      r.cover = amount === null ? null : { amount, lateral: 0, low: true };
      const k = stepCover(r, crouch, DT, down);
      animateRig(r, 0, DT, k, { aim: 0 }, {});
      poseLegsFromClips(r, { x: 0, z: 0 }, 0, DT, k);
      poseBodyFromClips(r, 0, DT, k);
      c.models.update(DT, DT);
    };
    const feet = ["L_Foot", "R_Foot"].map((n) => c.bone(n));
    /** How much higher each ankle is than the foot's ball: 7 cm with the boot flat. */
    const arch = (): number[] => ["L", "R"].map((s) => worldOf(c.bone(`${s}_Foot`)).y - worldOf(c.bone(`${s}_ToeBase`)).y);
    for (let i = 0; i < 60; i++) frame(null, 0);
    const own = feet.map((n) => n.rotationQuaternion!.clone());
    const standing = lowest();
    let n = 0;
    const look = (): void => {
      if (n++ % 6) return;
      r.root.computeWorldMatrix(true);
      expect(lowest()).toBeGreaterThan(standing - 0.015);
      expect(lowest()).toBeLessThan(0.015);
    };
    for (let t = DT; t < 1.5; t += DT) {
      frame(Math.min(1, t / 0.5), Math.min(1, t / CROUCH));
      look();
    }
    // The lower boot lies flat; the other, its ankle 2-3 cm higher, has its heel up with the toes on the ground (G-2061).
    const ankles = feet.map((f) => worldOf(f).y);
    const [flat, up] = ankles[0]! < ankles[1]! ? arch() : arch().reverse();
    expect(Math.abs(flat! - 0.071)).toBeLessThan(0.012);
    expect(up! - flat!).toBeGreaterThan(0);
    expect(up! - flat! - Math.abs(ankles[0]! - ankles[1]!)).toBeLessThan(0.005);
    for (let t = DT; t < 1.5; t += DT) {
      frame(t < EXIT ? 1 - t / EXIT : null, Math.max(0, 1 - t / CROUCH));
      look();
    }
    // Out of it the feet lie as they did standing (within 7°: they follow the idle's sway), and within 0.4 s when it is taken down behind it (G-1388).
    const theirs = (): number => Math.min(...feet.map((f, i) => Math.abs(Quaternion.Dot(f.rotationQuaternion!, own[i]!))));
    expect(theirs()).toBeGreaterThan(0.998);
    for (let t = DT; t < 1; t += DT) frame(Math.min(1, t / 0.5), 1);
    expect(theirs()).toBeLessThan(0.98);
    for (let t = 0; t < 0.4; t += DT) frame(null, 0, true);
    expect(theirs()).toBeGreaterThan(0.998);
  });
});
