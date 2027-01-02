import type { CarAct, Transform } from "../../../../packages/core/src/index.ts";
import { MELEE_KNOCKDOWN } from "../../../../packages/core/src/index.ts";
import type { CharacterRig } from "../../../../packages/engine/src/renderer/character-rig.ts";
import { setWeaponDrawn } from "../../../../packages/engine/src/renderer/character-animation.ts";
import { startStagger, startSwing } from "../../../../packages/engine/src/renderer/characters.ts";
import { ROLL_TIME } from "../../../../packages/engine/src/renderer/clips/roll-clips.ts";
import type { Take } from "./takes.ts";

/* From one movement into another as the game plays them (G-2252), for `przejscia.run.ts` and the film: no clip stands beside them. */

export interface Go extends Take {
  readonly doing: (t: number, rig?: CharacterRig) => Partial<Transform>;
  /** Which way she goes against the way she faces (radians, to her right positive); ahead when not told. */
  readonly way?: (t: number) => number;
  /** With a gun in the hands. */
  readonly armed?: true;
}
const clamp = (x: number): number => Math.min(1, Math.max(0, x));
/** Goes from `a` to `b` in `over` seconds from `at` on. */
const from = (t: number, at: number, over: number, a: number, b: number): number => a + (b - a) * clamp((t - at) / over);
const go = (name: string, seconds: number, doing: Go["doing"], fists = false): Go => ({ name, ...(fists ? { fists } : {}), before: 2, seconds, doing, source: () => null });
/** She stops and goes on again. */
const halt = (speed: number) => (t: number): Partial<Transform> => ({ speed: t < 1.4 ? from(t, 0, 0.2, speed, 0) : from(t, 1.4, 0.2, 0, speed) });
/** `act` once, in the first picture of the take. */
const once = (t: number, rig: CharacterRig | undefined, act: (rig: CharacterRig) => void): void => {
  if (rig && t > -1e-6 && t < 1 / 61) act(rig);
};
const strike = (rig: CharacterRig): void => startSwing(rig, 0, 0.16, 0.3, { own: true });
const atCar = (act: CarAct, t: number): Partial<Transform> => ({ car: { act, t, yaw: 0, seat: { x: 0.6, y: 0.5, z: 0 }, floor: 0 } }) as Partial<Transform>;

export const GOES: readonly Go[] = [
  // Steady ones first: what a step itself has is no jump of the going over.
  go("chod", 3, () => ({ speed: 1.4 })),
  go("bieg", 3, () => ({ speed: 5 })),
  go("chod-postoj-chod", 2.6, halt(1.4)),
  go("bieg-postoj-bieg", 2.6, halt(5)),
  // A thug's speed is set in a frame.
  go("bieg-stop", 1.2, (t) => ({ speed: t < 0 ? 3.5 : 0 })),
  go("chod-bieg-chod", 2.6, (t) => ({ speed: t < 1.3 ? from(t, 0, 0.3, 1.4, 5) : from(t, 1.3, 0.3, 5, 1.4) })),
  go("bieg-przewrot-bieg", 2, (t) => (t < 0 || t >= ROLL_TIME ? { speed: 5, crouch: t < 0 ? 0 : from(t, ROLL_TIME, 0.22, 1, 0) } : { speed: 5, crouch: clamp(t / 0.12), moves: { roll: t } as NonNullable<Transform["moves"]> })),
  go("cios-postoj", 1.2, (t, rig) => (once(t, rig, strike), { speed: 0 }), true),
  go("cios-bieg", 1.2, (t, rig) => (once(t, rig, strike), { speed: 3.5 }), true),
  go("powalenie-wstanie-chod", MELEE_KNOCKDOWN + 1, (t, rig) => (once(t, rig, (r) => startStagger(r, MELEE_KNOCKDOWN)), { speed: from(t, MELEE_KNOCKDOWN, 0.25, 0, 1.4) })),
  go("ogluszenie-wstanie-chod", 4.6, (t) => (t < 0 ? { unconscious: true } : { speed: from(t, 3.2, 0.25, 0, 1.4) })),
  go("kucanie-w-chodzie", 2.4, (t) => ({ speed: 1.4, crouch: t < 1.2 ? from(t, 0, 0.22, 0, 1) : from(t, 1.2, 0.22, 1, 0) })),
  go("bron-w-chodzie", 2.4, (t, rig) => (rig && setWeaponDrawn(rig, t >= 0 && t < 1.2), { speed: 1.4 })),
  go("auto", 3, (t) => (t < 0 ? { speed: 1.4 } : t < 0.3 ? { speed: from(t, 0, 0.2, 1.4, 0) } : t < 1.8 ? atCar("enter", t - 0.3) : t < 2.3 ? atCar("exit", t) : { speed: from(t, 2.3, 0.2, 0, 1.4) })),
];
