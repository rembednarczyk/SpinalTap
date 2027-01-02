import type { MeleeMove, Transform } from "@seki/core";
import { DODGE_TIME as SIM_DODGE_TIME } from "@seki/sim";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine, startDeath, startStagger, startSwing } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { DODGE_TIME, MOVE_IMPACT, type MoveClipId, dodgeWeight, hopAt, hopOf, moveClipOf, moveEase, moveInto, moveTime, takeMoves } from "../src/renderer/clips/move-clips";
import { swingEnd } from "../src/renderer/melee-timing";

/*
 * The heavy blow, the kicks and the sidestep dodge from their own clips (ADR-0125 4b2a): each lands
 * when the simulation's blow does, on the figure itself; the feet stay on the ground; the dodge is
 * over with the simulation's; and what ends a blow in the simulation ends its clip.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 60;
/** One frame of the game: how near the blow has to land. */
const FRAME = 1 / 60;

interface Motion {
  readonly speed?: number;
  readonly air?: number;
  readonly guard?: number;
}
const frame = (r: CharacterRig, { speed = 0, air, guard = 0 }: Motion = {}): void => {
  animateRig(r, speed, DT, 0, { guard }, air === undefined ? {} : { air });
  poseLegsFromClips(r, { x: 0, z: 0 }, speed, DT, 0);
  poseBodyFromClips(r, speed, DT, 0);
};
const fighter = (name: string, motion?: Motion): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.melee = true;
  r.fists = true;
  for (let i = 0; i < 60; i++) frame(r, motion);
  return r;
};
const at = (r: CharacterRig, n: CharacterRig["wristR"], along = 0): Vector3 => {
  r.root.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(new Vector3(0, -along, 0), n.computeWorldMatrix(true));
};
/** The shin's length (m): a foot is this far down the knee. */
const SHIN = 0.42;
const STANDING: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

/** The blows with a clip, whose they are, the simulation's times for them and how she moves. */
const BLOWS: readonly { readonly id: MoveClipId; readonly on: string; readonly move: MeleeMove; readonly own: boolean; readonly windup: number; readonly recovery: number; readonly motion: Motion; readonly limb: (r: CharacterRig) => Vector3 }[] = [
  { id: "uppercut", on: "standing", move: "heavy", own: true, windup: 0.45, recovery: 0.7, motion: {}, limb: (r) => at(r, r.wristR) },
  { id: "kickFlying", on: "off the ground", move: "kick", own: true, windup: 0.3, recovery: 0.65, motion: { air: 1 }, limb: (r) => at(r, r.kneeL, SHIN) },
  { id: "kickFlying", on: "at a sprint", move: "kick", own: true, windup: 0.3, recovery: 0.65, motion: { speed: 6 }, limb: (r) => at(r, r.kneeL, SHIN) },
  { id: "kickRound", on: "standing", move: "kick", own: false, windup: 0.45, recovery: 0.65, motion: {}, limb: (r) => at(r, r.kneeL, SHIN) },
];

describe("the clip of each move (ADR-0125 4b2a)", () => {
  it("her kick at a sprint is the one off the ground (G-2368); a heavy blow and an NPC's kick have their own", () => {
    expect(moveClipOf("heavy", true, false)).toBe("uppercut");
    expect(moveClipOf("heavy", true, true)).toBe("uppercut");
    expect(moveClipOf("kick", true, false)).toBe("kickFlying");
    expect(moveClipOf("kick", false, false)).toBe("kickRound");
    expect(moveClipOf("kick", false, true)).toBe("kickFlying");
    expect(moveClipOf("kick", true, true)).toBe("kickFlying");
    expect(new Set(BLOWS.map((b) => b.id)).size).toBe(3);
  });

  it.each(BLOWS)("$id $on: the limb is furthest out within a frame of the simulation's blow", ({ id, on, move, own, windup, recovery, motion, limb }) => {
    expect(moveTime(id, windup, windup, recovery)).toBeCloseTo(MOVE_IMPACT[id], 6);
    // Evenly up to it: no jump at the blow.
    expect(moveTime(id, windup / 2, windup, recovery)).toBeCloseTo(MOVE_IMPACT[id] / 2, 6);
    expect(moveTime(id, 0, windup, recovery)).toBe(0);
    expect(moveTime(id, swingEnd(windup, recovery), windup, recovery)).toBeCloseTo(BODY_CLIPS[id].cycle, 6);
    // On the figure: the limb's way out, frame by frame, against its stance's.
    const r = fighter(`${id} ${on}`, motion);
    const rest = limb(r).z;
    startSwing(r, 2, windup, recovery, { move, own });
    const way: { readonly t: number; readonly z: number; readonly y: number }[] = [];
    for (let t = DT; t < windup + 0.2; t += DT) {
      frame(r, motion);
      const p = limb(r);
      way.push({ t, z: p.z, y: p.y });
    }
    // The uppercut is thrown from its lowest point up to the top.
    const low = way.reduce((a, b) => (b.y < a.y ? b : a));
    const reach = id === "uppercut" ? way.filter((p) => p.t > low.t) : way;
    const most = Math.max(...reach.map((p) => p.z));
    // Far past the stance; the uppercut's fist goes up more than out, from the hip to over her head.
    if (id === "uppercut") expect(Math.max(...reach.map((p) => p.y))).toBeGreaterThan(low.y + 0.9);
    else expect(most).toBeGreaterThan(rest + 0.15);
    // Out to the millimetre-flat top of its way within a frame of the windup's end.
    const out = reach.filter((p) => p.z > most - 0.02).map((p) => Math.abs(p.t - windup));
    expect(Math.min(...out)).toBeLessThanOrEqual(FRAME + 1e-6);
  });

  it.each([["off the ground", { air: 1 }], ["at a sprint", { speed: 6 }]] as const)("the flying kick %s lands with the leg straight, not folding again", (on, motion) => {
    const r = fighter(`straight ${on}`, motion);
    startSwing(r, 2, 0.3, 0.65, { move: "kick", own: true });
    for (let t = 0; t < 0.3 - DT / 2; t += DT) frame(r, motion);
    const [hip, knee, foot] = [at(r, r.legL), at(r, r.kneeL), at(r, r.kneeL, SHIN)];
    expect(Vector3.Dot(knee.subtract(hip).normalize(), foot.subtract(knee).normalize())).toBeGreaterThan(0.93);
  });

  it("standing, no foot goes under the ground in the heavy blow, the roundhouse and the dodge", () => {
    const lowest = (r: CharacterRig): number => Math.min(at(r, r.kneeL, SHIN).y, at(r, r.kneeR, SHIN).y);
    for (const { id, move, own, windup, recovery } of BLOWS.filter((b) => b.id === "uppercut" || b.id === "kickRound")) {
      const r = fighter(`ground-${id}`);
      const ground = lowest(buildHeroine(scene, materials, `plain-${id}`));
      startSwing(r, 2, windup, recovery, { move, own });
      for (let t = 0; t < windup + recovery; t += DT) {
        frame(r);
        expect(lowest(r), `${id} at ${t.toFixed(2)} s`).toBeGreaterThan(ground - 0.015);
      }
    }
    const r = fighter("ground-dodge");
    const ground = lowest(buildHeroine(scene, materials, "plain-dodge"));
    for (let t = 0; t < DODGE_TIME; t += DT) {
      takeMoves(r, { ...STANDING, moves: { dodge: { t, side: 1 } } });
      frame(r, { guard: 1 });
      expect(lowest(r), `dodge at ${t.toFixed(2)} s`).toBeGreaterThan(ground - 0.015);
      // Nor over it, the hips down for the wide step.
      if (dodgeWeight(t) > 0.99) expect(lowest(r), `dodge at ${t.toFixed(2)} s`).toBeLessThan(ground + 0.015);
    }
  });

  it("both hands are fists in a fist fight, a baton leaves the left one open", () => {
    const r = fighter("closed");
    expect([...r.hands.fist]).toEqual([1, 1]);
    r.fists = false;
    frame(r);
    expect(r.hands.fist[0]).toBe(0);
  });

  it("an NPC's kick on the run hardly leans him back: he runs on under it", () => {
    const back = (motion: Motion): number => {
      const r = fighter("lean", motion);
      let most = 0;
      startSwing(r, 2, 0.45, 0.65, { move: "kick", own: false });
      for (let t = 0; t < 0.7; t += DT) {
        frame(r, motion);
        r.root.computeWorldMatrix(true);
        most = Math.max(most, -Vector3.TransformNormal(Vector3.Up(), r.body.computeWorldMatrix(true)).z);
      }
      return Math.asin(most);
    };
    expect(back({ speed: 6 })).toBeLessThan(0.6 * back({}));
  });

  it("at a sprint she pushes off the ground into it, for the eye alone: up as the blow lands, down 0.24 s after; not off the ground already, nor an NPC", () => {
    expect(hopAt(0.06, 0.3)).toBe(0);
    expect(hopAt(0.3, 0.3)).toBeCloseTo(1, 6);
    expect(hopAt(0.18, 0.3)).toBeCloseTo(0.75, 6);
    expect(hopAt(0.54, 0.3)).toBe(0);
    // Nor under the ground before and after it.
    for (const t of [0, 0.6, 0.9]) expect(hopAt(t, 0.3)).toBe(0);
    const kick = { move: "kick", own: true, elapsed: 0.3, windup: 0.3 } as const;
    expect(hopOf(kick)).toBeCloseTo(0.16, 6);
    for (const none of [{ ...kick, air: true }, { ...kick, own: false }, { ...kick, move: "heavy" } as const, null]) expect(hopOf(none)).toBe(0);
    // On the figure: as much higher as the blow lands than the same kick off the ground, whose height is the simulation's.
    const body = (motion: Motion, after = motion): number => {
      const r = fighter("hop", motion);
      startSwing(r, 2, 0.3, 0.65, { move: "kick", own: true });
      for (let t = 0; t < 0.3 - DT / 2; t += DT) frame(r, t < 0.05 ? motion : after);
      return r.body.position.y;
    };
    expect(body({ speed: 6 }) - body({ air: 1 })).toBeCloseTo(0.16, 1);
    // Jumping in it, she has the jump's height alone.
    expect(body({ speed: 6 }, { speed: 6, air: 1 }) - body({ air: 1 })).toBeLessThan(0.06);
  });

  it("the uppercut leaves the fist up over the blow and goes back to the stance over the last half second", () => {
    const [r, twin] = [fighter("up"), fighter("up")];
    startSwing(r, 2, 0.45, 0.7, { move: "heavy", own: true });
    const off: number[] = [];
    for (let i = 0; i < Math.round(1.15 / DT); i++) {
      for (const g of [r, twin]) frame(g);
      off.push(Vector3.Distance(at(r, r.wristR), at(twin, twin.wristR)));
      // Never round behind the head, as the end of the file has it.
      if (i * DT > 0.45) expect(at(r, r.wristR).z, `${(i * DT).toFixed(2)} s`).toBeGreaterThan(at(r, r.head).z - 0.1);
    }
    const t = (s: number) => off[Math.round(s / DT) - 1]!;
    // Still up a quarter of a second after the blow, most of the way back 0.15 s before the end.
    expect(t(0.7)).toBeGreaterThan(0.5);
    expect(t(1)).toBeLessThan(0.35);
    expect(t(1.12)).toBeLessThan(0.03);
  });

  it("a gunner whose magazine ran dry kicks with the gun kept in its hands, and its blow ends", () => {
    const gunner = (name: string): CharacterRig => {
      const g = buildHeroine(scene, materials, name);
      for (let i = 0; i < 60; i++) frame(g);
      return g;
    };
    const [r, twin] = [gunner("dry"), gunner("dry")];
    startSwing(r, 2, 0.45, 0.65, { move: "kick", own: false });
    for (let t = 0; t < 0.45; t += DT) for (const g of [r, twin]) frame(g);
    expect(at(r, r.kneeL, SHIN).z).toBeGreaterThan(at(twin, twin.kneeL, SHIN).z + 0.5);
    expect(r.elbowR.rotation.x).toBeCloseTo(twin.elbowR.rotation.x, 3);
    for (let t = 0; t < 0.75; t += DT) frame(r);
    expect(r.swing).toBeNull();
  });
});

describe("how a move comes in and gives way (ADR-0125 4b2a)", () => {
  const [windup, recovery] = [0.3, 0.65];
  const total = swingEnd(windup, recovery);
  it("a kick is in by 0.1 s, going from 0.22 s before its end", () => {
    const w = (t: number) => moveEase("kickRound", t, windup, recovery, 0);
    expect(w(0)).toBe(0);
    expect(w(0.05)).toBeCloseTo(0.5, 6);
    expect(w(0.1)).toBeCloseTo(1, 6);
    expect(w(total - 0.22)).toBeCloseTo(1, 6);
    expect(w(total - 0.11)).toBeCloseTo(0.5, 6);
    expect(w(total)).toBeCloseTo(0, 6);
  });

  it("the uppercut gives way from half a second before its end, and is not thrown in the air", () => {
    const w = (t: number, air = 0) => moveEase("uppercut", t, 0.45, 0.7, air);
    expect(w(1.15 - 0.5)).toBeCloseTo(1, 6);
    expect(w(1.15 - 0.25)).toBeCloseTo(0.5, 6);
    expect(w(0.45, 1)).toBe(0);
  });

  it("her kick from the ground takes a fifth of a second to come in, one begun in the air and every other move a tenth (G-2368)", () => {
    expect(moveInto("kickFlying", undefined)).toBe(0.2);
    expect(moveInto("kickFlying", false)).toBe(0.2);
    expect(moveInto("kickFlying", true)).toBe(0.1);
    expect(moveInto("kickRound", undefined)).toBe(0.1);
    expect(moveInto("uppercut", false)).toBe(0.1);
  });

  it("the flying kick lands in full, then stays as long as she is off the ground, 0.1 s on it", () => {
    const w = (t: number, air: number) => moveEase("kickFlying", t, windup, recovery, air);
    expect(w(windup, 0)).toBeCloseTo(1, 6);
    expect(w(windup + 0.05, 0)).toBeCloseTo(0.5, 6);
    expect(w(windup + 0.1, 0)).toBeCloseTo(0, 6);
    expect(w(windup + 0.1, 1)).toBeCloseTo(1, 6);
  });
});

describe("a kick off the ground and on it is the same one, whatever she does in it (ADR-0125 4b2a, G-2368)", () => {
  it.each([["landing", { air: 1 }, {}], ["taking off", { speed: 6 }, { speed: 6, air: 1 }]] as const)("%s in it, the leg stays straight", (name, from, to) => {
    const r = fighter(name, from);
    startSwing(r, 2, 0.3, 0.65, { move: "kick", own: true });
    for (let t = 0; t < 0.28 - 1e-9; t += DT) frame(r, from);
    frame(r, to);
    expect(Math.abs(r.kneeL.rotation.x)).toBeLessThan(0.3);
  });
});

describe("the sidestep dodge's clip (ADR-0125 4b2a)", () => {
  it("lasts as long as the simulation's step and is gone at its end", () => {
    expect(DODGE_TIME).toBe(SIM_DODGE_TIME);
    expect(dodgeWeight(0)).toBe(0);
    expect(dodgeWeight(DODGE_TIME / 2)).toBe(1);
    expect(dodgeWeight(0.035)).toBeCloseTo(0.5, 6);
    expect(dodgeWeight(0.07)).toBeCloseTo(1, 6);
    expect(dodgeWeight(DODGE_TIME - 0.12)).toBeCloseTo(1, 6);
    expect(dodgeWeight(DODGE_TIME - 0.06)).toBeCloseTo(0.5, 6);
    expect(dodgeWeight(DODGE_TIME)).toBe(0);
  });

  it("ducks the head under a blow, towards the side she steps to, and she stands in the guard again after it", () => {
    for (const side of [1, -1] as const) {
      const [r, twin] = [fighter(`dodge${side}`), fighter(`dodge${side}`)];
      let low = Infinity;
      let lean = 0;
      for (let t = 0; t < DODGE_TIME; t += DT) {
        takeMoves(r, { ...STANDING, moves: { dodge: { t, side } } });
        for (const g of [r, twin]) frame(g, { guard: 1 });
        low = Math.min(low, at(r, r.head).y - at(twin, twin.head).y);
        if (t > DODGE_TIME * 0.6 && lean === 0) lean = at(r, r.head).x - at(r, r.legL).add(at(r, r.legR)).scale(0.5).x;
      }
      expect(low).toBeLessThan(-0.2);
      expect(Math.sign(lean)).toBe(side);
      takeMoves(r, STANDING);
      for (const g of [r, twin]) frame(g, { guard: 1 });
      expect(Vector3.Distance(at(r, r.head), at(twin, twin.head))).toBeLessThan(0.03);
    }
  });

  it("steps the feet apart under her and together again, both on the ground", () => {
    const r = fighter("step");
    const apart: number[] = [];
    for (let t = 0; t < DODGE_TIME; t += DT) {
      takeMoves(r, { ...STANDING, moves: { dodge: { t, side: 1 } } });
      frame(r, { guard: 1 });
      apart.push(at(r, r.kneeR, SHIN).x - at(r, r.kneeL, SHIN).x);
    }
    const mid = apart[Math.round(apart.length / 2)]!;
    expect(mid).toBeGreaterThan(0.85);
    expect(mid).toBeLessThan(1.05);
    expect(apart.at(-1)!).toBeLessThan(0.45);
  });

  it("keeps the side it began to, however she turns in it", () => {
    const [r, turned] = [fighter("side"), fighter("side")];
    for (const [t, side] of [[0.05, 1], [0.2, -1]] as const) {
      takeMoves(r, { ...STANDING, moves: { dodge: { t, side: 1 } } });
      takeMoves(turned, { ...STANDING, moves: { dodge: { t, side } } });
      for (const g of [r, turned]) frame(g, { guard: 1 });
    }
    expect(at(turned, turned.head).x).toBeCloseTo(at(r, r.head).x, 6);
  });
});

describe("what cuts a move short (ADR-0125 4b2a)", () => {
  const cuts: readonly (readonly [string, (r: CharacterRig) => void])[] = [
    ["a blow taken", (r) => startStagger(r, 0.3)],
    ["her death", startDeath],
    ["her death in the transform", (r) => takeMoves(r, { ...STANDING, dead: true } as Transform)],
    ["a grab", (r) => takeMoves(r, { ...STANDING, grab: { phase: "hold" } as unknown as Transform["grab"] })],
    ["a car", (r) => takeMoves(r, { ...STANDING, car: {} as Transform["car"] })],
    ["the wheel", (r) => takeMoves(r, { ...STANDING, seat: "driver" })],
    ["a ladder", (r) => takeMoves(r, { ...STANDING, climb: 1 })],
    ["a knockout", (r) => takeMoves(r, { ...STANDING, unconscious: true })],
    ["a throw by a car", (r) => takeMoves(r, { ...STANDING, struck: {} as Transform["struck"] })],
  ];
  it.each(cuts)("%s", (name, cut) => {
    for (const { id, move, own, windup, recovery } of BLOWS) {
      const r = fighter(`cut-${name}-${id}`);
      startSwing(r, 2, windup, recovery, { move, own });
      for (let t = 0; t < windup * 0.8; t += DT) frame(r);
      expect(r.swing).not.toBeNull();
      cut(r);
      expect(r.swing, id).toBeNull();
    }
  });

  it("standing free, a move goes on", () => {
    const r = fighter("goes-on");
    startSwing(r, 2, 0.45, 0.7, { move: "heavy", own: true });
    takeMoves(r, STANDING);
    expect(r.swing).not.toBeNull();
  });
});
