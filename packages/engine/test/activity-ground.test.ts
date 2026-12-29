import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ActivityId } from "@seki/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterActivities } from "../src/renderer/character-activities";
import { type CharacterRig, animateRig, buildCivilian } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import * as ground from "../src/renderer/clips/ground";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";

/* When an activity puts the boots on the ground, and how far of the way (ADR-0132 E7); what it does then: `seat-feet`, `activity-feet`. */

vi.mock("../src/renderer/clips/ground", async (own) => {
  const real = await own<typeof ground>();
  return { ...real, standOn: vi.fn(real.standOn), seatFeet: vi.fn(real.seatFeet) };
});
const [stood, sat] = [vi.mocked(ground.standOn), vi.mocked(ground.seatFeet)];

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;
let count = 0;
const figure = () => {
  const acts = new CharacterActivities(scene, materials, () => ({ x: 0, y: 1.6, z: -3 }));
  const rig = buildCivilian(scene, materials, `ground-${count++}`);
  let z = 0;
  /** The last frame's share of the way of each kind, null when it was not asked. */
  const frames = (n: number, speed = 0): { stand: number | null; seat: number | null } => {
    for (let i = 0; i < n; i++) {
      z += speed * DT;
      animateRig(rig, speed, DT);
      poseLegsFromClips(rig, { x: 0, z }, speed, DT, 0);
      poseBodyFromClips(rig, speed, DT, 0);
      stood.mockClear();
      sat.mockClear();
      acts.apply(1, rig, speed, DT, null);
    }
    const last = (f: typeof stood): number | null => f.mock.calls.find(([r]: [CharacterRig, ...unknown[]]) => r === rig)?.[2] ?? null;
    return { stand: last(stood), seat: last(sat) };
  };
  return { rig, frames, does: (a: ActivityId | null) => acts.set(1, a) };
};
beforeEach(() => void vi.clearAllMocks());

describe("an activity puts the boots on the ground (ADR-0132 E7)", () => {
  it("as far as it is there: not before it, part of the way as it comes in, all of it then, not once it is over", () => {
    const f = figure();
    expect(f.frames(5)).toEqual({ stand: null, seat: null });
    f.does("talk");
    const { stand, seat } = f.frames(3);
    expect(seat).toBeNull();
    expect(stand).toBeGreaterThan(0.01);
    expect(stand).toBeLessThan(0.99);
    expect(f.frames(40)).toEqual({ stand: 1, seat: null });
    f.does(null);
    expect(f.frames(40)).toEqual({ stand: null, seat: null });
  });

  it("the seated by their shins, from the first frame down to the last up", () => {
    const f = figure();
    f.does("sit");
    expect(f.frames(2).stand).toBeNull();
    expect(f.frames(40)).toEqual({ stand: null, seat: 1 });
    f.does(null);
    const up = f.frames(3);
    expect(up.stand).toBeNull();
    expect(up.seat).toBeLessThan(1);
  });

  it("a load standing still; on the move the legs are the walk's", () => {
    const f = figure();
    f.does("carry_bag");
    expect(f.frames(40).stand).toBe(1);
    expect(f.frames(60, 1.2).stand).toBeNull();
  });

  it("nobody dying", () => {
    const f = figure();
    f.does("talk");
    expect(f.frames(40).stand).toBe(1);
    f.rig.dying = 0.1;
    expect(f.frames(1)).toEqual({ stand: null, seat: null });
  });

  it("the clips under it lay the feet as on an idle one, but not under one waking on the chair", () => {
    const height = (a: ActivityId | null): number => {
      count = 100;
      const f = figure();
      f.does(a);
      f.frames(40);
      animateRig(f.rig, 0, DT);
      poseLegsFromClips(f.rig, { x: 0, z: 0 }, 0, DT, 0);
      poseBodyFromClips(f.rig, 0, DT, 0);
      return f.rig.body.position.y;
    };
    const idle = height(null);
    for (const a of ["talk", "terminal", "sit"] as const) expect(height(a)).toBeCloseTo(idle, 6);
    expect(Math.abs(height("wake") - idle)).toBeGreaterThan(0.002);
  });
});
