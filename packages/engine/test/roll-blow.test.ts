import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CharacterRig } from "../src/renderer/character-rig";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import { startStagger, startSwing } from "../src/renderer/characters";
import { rotationOf } from "../src/renderer/clips/pose-lay";
import { calmLeft } from "../src/renderer/clips/cut-blow";
import { Quaternion } from "../src/babylon";
import { type Actor, type Told, bodyJumps } from "./body-jumps";

/*
 * A blow begun as a roll is cut short, or while she still comes out of it (G-2301): the simulation lets her strike in any
 * step of it. To be all in the blow's pose as it landed, her head went half a metre in a frame; now the rest of her comes
 * up as it does without a blow, and the arms alone strike in their time.
 */

const jumps = bodyJumps();
beforeAll(jumps.open, 20_000);
afterAll(jumps.close);

const GRAVITY = 20;
/** The player's own (`items/catalog.ts`): the strike, its windup and recovery (s), and the weapon. */
const BLOWS = {
  jab: { strike: 0, windup: 0.12, recovery: 0.22, held: "fists" },
  hook: { strike: 2, windup: 0.3, recovery: 0.45, held: "fists" },
  kick: { strike: 0, windup: 0.3, recovery: 0.65, held: "fists", move: "kick" },
  "baton's second": { strike: 1, windup: 0.14, recovery: 0.3, held: "baton" },
  "blade's first": { strike: 0, windup: 0.15, recovery: 0.32, held: "blade" },
} as const;
type Blow = (typeof BLOWS)[keyof typeof BLOWS];

const ready = async (full: boolean, fps: number, { held }: Blow): Promise<Actor> => {
  const a = await jumps.actor(full, "seki", fps);
  Object.assign(a.rig, { melee: true, aiming: true, fists: held === "fists", blade: held === "blade" });
  setWeaponDrawn(a.rig, true, true);
  a.go(0.8, () => ({ speed: 3.5 }));
  return a;
};
const strike = (rig: CharacterRig, b: Blow): void => startSwing(rig, b.strike, b.windup, b.recovery, { own: true, ...("move" in b ? { move: b.move } : {}) });
/** Off an edge, as the kick is thrown in the air, or to a walk. */
const after = (b: Blow, t: number): Told => ("move" in b ? { speed: 3.5, air: -GRAVITY * t, moves: { blow: true } } : { speed: 1.75, crouch: 1, moves: { blow: true } });

describe.each([true, false])("every bone shown %s", (full) => {
  it.each(Object.entries(BLOWS))("her %s out of a roll cut short: neither the head nor the hips jump", async (_, blow) => {
    // As far as a blow thrown standing may go (`blow-changes.test.ts`): a hook's own way takes the head 13 cm.
    for (const [fps, limit] of [[60, 0.15], [30, 0.25]] as const)
      for (const end of [0.3, 0.45, 0.6])
        for (const later of [0, 1, 4]) {
          const a = await ready(full, fps, blow);
          a.go(end, (t) => ({ speed: 3.3, crouch: Math.min(1, t / 0.12), moves: { roll: t } }));
          const far = a.go(blow.windup + 0.25, (t) => {
            if (Math.round(t * fps) === later + 1) strike(a.rig, blow);
            return after(blow, t);
          });
          expect(far, `${end} s in, ${later} frames after, ${fps} frames a second`).toBeLessThan(limit);
          a.leave();
        }
  }, 30_000);

  it("hit in the middle of that blow she comes up no faster either", async () => {
    for (const [fps, limit] of [[60, 0.11], [30, 0.2]] as const)
      for (const end of [0.3, 0.45])
        for (const hit of [0.04, 0.1, 0.2]) {
          const a = await ready(full, fps, BLOWS.jab);
          a.go(end, (t) => ({ speed: 3.3, crouch: Math.min(1, t / 0.12), moves: { roll: t } }));
          strike(a.rig, BLOWS.jab);
          a.go(hit, (t) => after(BLOWS.jab, t));
          startStagger(a.rig, 0.45);
          expect(a.go(0.5, () => ({ crouch: 1 })), `${end} s in, hit ${hit} s after, ${fps} frames a second`).toBeLessThan(limit);
          a.leave();
        }
  });
});

describe("a blow out of a roll", () => {
  it("strikes in its time: as it lands the arms are where they are with no roll before it, the body still on its way", async () => {
    for (const blow of [BLOWS.jab, BLOWS["blade's first"]]) {
      const arms: Quaternion[][] = [];
      const left: number[] = [];
      for (const roll of [true, false]) {
        const a = await ready(true, 60, blow);
        a.go(0.45, (t) => (roll ? { speed: 3.3, crouch: Math.min(1, t / 0.12), moves: { roll: t } } : after(blow, t)));
        strike(a.rig, blow);
        a.go(blow.windup, (t) => after(blow, t));
        arms.push([a.rig.armL, a.rig.armR, a.rig.elbowL, a.rig.elbowR].map((n) => rotationOf(n).clone()));
        left.push(calmLeft(a.rig));
        a.leave();
      }
      const off = arms[0]!.map((q, i) => (2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(q, arms[1]![i]!)))) * 180) / Math.PI);
      expect(Math.max(...off), blow.held).toBeLessThan(5);
      expect(left[0], blow.held).toBeGreaterThan(0.1);
    }
  });
});
