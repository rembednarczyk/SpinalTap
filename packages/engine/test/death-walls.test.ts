import { MELEE_KNOCKDOWN, type Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type TransformNode, Vector3 } from "../src/babylon";
import { type Reach, layOffset } from "../src/renderer/body-lay";
import { CharacterDeaths } from "../src/renderer/character-deaths";
import { startStagger } from "../src/renderer/characters";
import { deathClipEnd, noteHit } from "../src/renderer/clips/death-clips";
import { poseKnockdown } from "../src/renderer/clips/knockdown-clips";
import { type Box, GROUND, box, boxProbe, pastWall } from "./box-world";
import { DT, figure } from "./stance-rig";

/*
 * G-1152: a fall of the death clips took no notice of walls, and the corpse kept in its last frame (ADR-0119 E0) lay with
 * the head and the hands up to 1.3 m past one. `layBody` turns it on the way down by the room the whole fall takes. The
 * walls stand 0.35 m and more off, as near as the simulation lets a body come; told by the joints, not by that room.
 */

const HITS = { front: [new Vector3(0, 1.2, 0.3), false], back: [new Vector3(0, 1.2, -0.3), false], head: [new Vector3(0, 1.6, 0.2), true] } as const;
type Hit = keyof typeof HITS;

/** Falls dead of `hit` facing `yaw` among `walls`: how far past one any part of it comes at the most, after half a second and at the end, how far it goes in a frame, and where it lies. `down`: seconds into a knockdown he is killed (null: on his feet). */
const fall = (walls: readonly Box[], hit: Hit, yaw: number, ground: readonly Box[] = [GROUND], down: number | null = null) => {
  const { rig, frame } = figure("man", 0, down === null ? "pistol" : "fists", 0.5);
  if (down !== null) startStagger(rig, MELEE_KNOCKDOWN);
  for (let t = 0; t < (down ?? 0); t += DT) {
    frame();
    poseKnockdown(rig);
  }
  rig.root.rotation.y = yaw;
  rig.root.computeWorldMatrix(true);
  noteHit(rig, Vector3.TransformCoordinates(HITS[hit][0], rig.root.getWorldMatrix()), HITS[hit][1]);
  const deaths = new CharacterDeaths(() => undefined, undefined, undefined, boxProbe([...ground, ...walls]));
  const at = (n: TransformNode, y = 0): Vector3 => {
    const chain: TransformNode[] = [];
    for (let p: TransformNode | null = n; p; p = p.parent as TransformNode | null) chain.unshift(p);
    for (const p of chain) p.computeWorldMatrix(true);
    return Vector3.TransformCoordinates(new Vector3(0, y, 0), n.getWorldMatrix());
  };
  /** The crown, the hands, the elbows, the knees and the ankles. */
  const parts = (): Vector3[] => [at(rig.head, 0.2), at(rig.wristL, -0.12), at(rig.wristR, -0.12), at(rig.elbowL), at(rig.elbowR), at(rig.kneeL), at(rig.kneeR), at(rig.kneeL, -0.42), at(rig.kneeR, -0.42)];
  const deep = (): number =>
    Math.max(...parts().map((p) => {
      const y = Math.max(0.05, p.y);
      return pastWall(walls, { x: 0, y, z: 0 }, { x: p.x, y, z: p.z });
    }));
  deaths.keep(rig, false);
  deaths.update(1e-6);
  // What of it was past the wall alive already is not the fall's.
  const alive = deep();
  let [most, late, step, was] = [0, 0, 0, parts()];
  for (let k = 0; k < deathClipEnd(rig) / DT + 1; k++) {
    deaths.update(DT);
    const past = deep() - alive;
    most = Math.max(most, past);
    if (k * DT > 0.5) late = Math.max(late, past);
    const now = parts();
    step = Math.max(step, ...now.map((p, i) => Vector3.Distance(p, was[i]!)));
    was = now;
  }
  const hips = Vector3.Center(at(rig.legL), at(rig.legR));
  return { most, late, end: deep(), step, parts: was, hips: Math.hypot(hips.x, hips.z), turn: rig.root.rotation.y - yaw, off: Math.hypot(rig.root.position.x, rig.root.position.z) };
};

const wall = (d: number): Box => box(-9, 9, 0, 4, d, d + 1);
const SCENES: Readonly<Record<string, readonly Box[]>> = {
  "a wall at its back or its face": [wall(0.35)],
  "a wall a step off": [wall(0.8)],
  "a corner": [wall(0.6), box(0.6, 1.6, 0, 4, -9, 9)],
  "a doorway's recess": [wall(0.5), box(0.8, 1.8, 0, 4, -0.8, 1), box(-1.8, -0.8, 0, 4, -0.8, 1)],
  "a wall 4 cm thick": [box(-9, 9, 0, 4, 0.5, 0.54)],
  "a car": [box(-2.2, 2.2, 0.15, 1.4, 0.6, 2.4)],
  "a post": [box(-0.1, 0.1, 0, 4, 0.7, 0.9)],
  "a shelf at the hips, open under it": [box(-9, 9, 0.7, 1.1, 0.45, 1.5)],
};
const YAWS = [0.1, 1.67, 3.24, 4.81];

describe("a figure shot down by a wall (G-1152)", () => {
  it.each(Object.keys(SCENES))("%s: falls clear of it, and lies clear", (name) => {
    for (const hit of Object.keys(HITS) as Hit[])
      for (const yaw of YAWS) {
        const f = fall(SCENES[name]!, hit, yaw);
        const how = `hit ${hit}, facing ${yaw}`;
        expect(f.end, `${how}: lying`).toBeLessThan(0.005);
        expect(f.late, `${how}: falling`).toBeLessThan(0.05);
        // Shot in the head it throws a hand out in 0.05 s, sooner than it turns off the wall on that side.
        expect(f.most, `${how}: hit`).toBeLessThan(0.35);
        expect(f.hips, `${how}: hips`).toBeLessThan(0.605);
        expect(f.step, `${how}: in a frame`).toBeLessThan(0.22);
      }
  });

  it("in the open it falls as the clip has it", () => {
    for (const hit of Object.keys(HITS) as Hit[]) {
      const { turn, off } = fall([], hit, 0.7);
      expect(Math.abs(turn) + off, hit).toBe(0);
    }
  });

  it("at the edge of a roof it lies on the roof, whatever the way it was hit", () => {
    const roof = [box(-9, 9, -6, 0, -9, 0.45), box(-50, 50, -7, -6, -50, 50)];
    for (const hit of Object.keys(HITS) as Hit[])
      for (const yaw of YAWS) expect(Math.max(...fall([], hit, yaw, roof).parts.map((p) => p.z)), `hit ${hit}, facing ${yaw}`).toBeLessThan(0.46);
  });
});

/** Killed down on his back, sitting up and nearly on his feet again (s into the knockdown). */
const DOWN = [1.2, 2.4, 3.6];

describe("killed while knocked down by a wall (G-2194)", () => {
  it.each(Object.keys(SCENES).flatMap((name) => DOWN.map((down) => [name, down] as const)))("%s, %s s into it: he comes to lie clear of it", (name, down) => {
    for (const yaw of YAWS) {
      const f = fall(SCENES[name]!, "front", yaw, [GROUND], down);
      expect(f.end, `facing ${yaw}: lying`).toBeLessThan(0.005);
      expect(f.step, `facing ${yaw}: in a frame`).toBeLessThan(0.22);
    }
  });

  it.each(DOWN)("in the open, %s s into it, he settles where the knockdown had him", (down) => {
    const { turn, off } = fall([], "front", 0.7, [GROUND], down);
    expect(Math.abs(turn) + off).toBe(0);
  });
});

describe("where a body is laid", () => {
  const ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };
  /** A body that takes `need` metres ahead of it alone, and may be turned by nothing. */
  const ahead = (need: number, more: Partial<Reach> = {}): Reach => ({ sides: [{ way: 0, need, high: 0.3 }], turns: [0], ...more });
  const lay = (boxes: readonly Box[], reach: Reach) => layOffset(ORIGIN, 0, boxProbe(boxes), 1, reach);

  it("a step down of 0.4 m carries it, one of 0.6 m is an edge", () => {
    const step = (down: number): Box[] => [box(-9, 9, -3, 0, -9, 0.87), box(-9, 9, -4, -down, -9, 9)];
    expect(lay(step(0.4), ahead(1))).toEqual({ turn: 0, x: 0, z: 0 });
    // Told to a tenth of a metre: 0.87 m is 0.8.
    expect(lay(step(0.6), ahead(1)).z).toBeCloseTo(-0.2, 5);
  });

  it("a probe that knows no ground knows no edge", () => {
    expect(lay([], ahead(1))).toEqual({ turn: 0, x: 0, z: 0 });
  });

  it("goes off one wall and off the next, never through one behind it", () => {
    const both = (z: number, x: number): Reach => ({ sides: [{ way: 0, need: z, high: 0.3 }, { way: Math.PI / 2, need: x, high: 0.3 }], turns: [0] });
    const corner = lay([GROUND, wall(0.5), box(0.5, 1, 0, 4, -9, 9)], both(0.7, 0.8));
    expect(corner.z).toBeCloseTo(-0.2, 5);
    expect(corner.x).toBeCloseTo(-0.3, 5);
    expect(lay([GROUND, wall(0.5), box(-9, 9, 0, 4, -0.2, -0.18)], ahead(0.7))).toEqual({ turn: 0, x: 0, z: 0 });
  });

  it("is moved half a metre at the most, and four times", () => {
    expect(lay([GROUND, wall(0.5)], ahead(0.9)).z).toBeCloseTo(-0.4, 5);
    expect(lay([GROUND, wall(0.5)], ahead(1.2)).z).toBeCloseTo(-0.5, 5);
    // Two walls at 60 degrees, half a metre off: off one it comes a little nearer the other each time.
    const ways = [0, (2 * Math.PI) / 3];
    const far = (p: Vec3, way: number): number => 0.5 - p.x * Math.sin(way) - p.z * Math.cos(way);
    const wedge = layOffset(ORIGIN, 0, (o, d, max) => {
      const hits = ways.map((w) => far(o, w) / (d.x * Math.sin(w) + d.z * Math.cos(w))).filter((t) => t >= 0 && t <= max);
      return hits.length ? Math.min(...hits) : null;
    }, 1, { sides: ways.map((way) => ({ way, need: 0.7, high: 0.3 })), turns: [0] });
    const short = 0.7 - Math.min(...ways.map((w) => far({ ...wedge, y: 0 }, w)));
    expect(short).toBeLessThan(0.08);
    expect(short).toBeGreaterThan(0.01);
  });

  it("a knocked-out body takes notice of a wall half a metre high", () => {
    expect(layOffset(ORIGIN, 0, boxProbe([GROUND, box(-9, 9, 0, 0.5, 0.8, 1)])).turn).not.toBe(0);
  });

  it("keeps the hips within reach of its place", () => {
    const hips = { x: 0, z: -0.5, far: 0.6 };
    expect(lay([GROUND, wall(0.5)], ahead(0.55, { hips })).z).toBeCloseTo(-0.05, 5);
    const held = lay([GROUND, wall(0.5)], ahead(0.9, { hips })).z;
    expect(held).toBeLessThan(-0.05);
    expect(held).toBeGreaterThan(-0.101);
  });
});
