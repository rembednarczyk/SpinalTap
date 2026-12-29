import type { AppearanceDescriptor, Transform } from "../../../../packages/core/src/index.ts";
import { MELEE_KNOCKDOWN } from "../../../../packages/core/src/index.ts";
import type { CharacterRig } from "../../../../packages/engine/src/renderer/character-rig.ts";
import { startStagger, startSwing } from "../../../../packages/engine/src/renderer/characters.ts";
import type { BodyClip } from "../../../../packages/engine/src/renderer/clips/body-clip.ts";
import { BODY_CLIPS } from "../../../../packages/engine/src/renderer/clips/body-clips.generated.ts";
import { type BodyFrame, sampleBody } from "../../../../packages/engine/src/renderer/clips/body-sample.ts";
import { fightFrame, strikeTime } from "../../../../packages/engine/src/renderer/clips/fist-clips.ts";
import { knockdownFrame, upClipTime } from "../../../../packages/engine/src/renderer/clips/knockdown-clips.ts";
import { gaitOf } from "../../../../packages/engine/src/renderer/clips/leg-pose.ts";
import { ROLL_TIME } from "../../../../packages/engine/src/renderer/clips/roll-clips.ts";
import { riseClipTime, riseFrame } from "../../../../packages/engine/src/renderer/clips/takedown-clips.ts";

/*
 * The five movements of the trial (G-2252) as the game plays them on a figure, and the moment of the clip each picture shows:
 * the numbers (`porownaj.run.ts`) and the film are taken of the same.
 */

export const FISTS: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "melee" }, garments: {}, implants: [] };

/** Nothing in her hands: with a gun the arms and the back are the gun's. */
export const UNARMED: AppearanceDescriptor = { ...FISTS, weapons: { ...FISTS.weapons, active: "primary" } };

/** What the original does at a picture of the game: its clip, the second of it and which way the game turned it. */
export interface Source {
  readonly clip: string;
  readonly t: number;
  readonly frame: BodyFrame;
}
export interface Take {
  readonly name: string;
  readonly fists?: boolean;
  /** Seconds before the first picture (the eases done) and of the take. */
  readonly before: number;
  readonly seconds: number;
  /** What the simulation says of the figure `t` seconds in, negative before the take. */
  readonly doing: (t: number) => Partial<Transform>;
  /** What happens at the take's beginning. */
  readonly start?: (rig: CharacterRig) => void;
  /** The clip's moment `t` seconds in; null where the game shows more than that clip. */
  readonly source: (t: number, rig: CharacterRig) => Source | null;
}

const BODY = BODY_CLIPS as unknown as Readonly<Record<string, BodyClip>>;
const gait = (name: string, clip: string, man: string, speed: number): Take => ({
  name, before: 3, seconds: 2, doing: () => ({ speed }),
  source: (_, rig) => {
    const c = rig.masculine ? man : clip;
    const phase = (((gaitOf(rig)?.phase ?? 0) % 1) + 1) % 1;
    return { clip: c, t: phase * BODY[c]!.cycle, frame: sampleBody(BODY[c]!, phase * BODY[c]!.cycle, true) };
  },
});
/** The blows of bare fists (`FISTS_MELEE` of the catalogue): windup, recovery. */
const blow = (name: string, clip: "punch" | "punchCross", strike: number, windup: number, recovery: number): Take => ({
  name, fists: true, before: 3, seconds: windup + recovery, doing: () => ({ speed: 0 }), start: (rig) => startSwing(rig, strike, windup, recovery, { own: true }),
  source: (_, rig) => {
    if (!rig.swing) return null;
    const t = strikeTime(BODY[clip]!, rig.swing.elapsed, windup, recovery);
    return { clip, t, frame: fightFrame(BODY[clip]!, t, false) };
  },
});
export const TAKES: readonly Take[] = [
  gait("chod", "walkUpper", "walkMUpper", 1.4),
  gait("bieg", "runUpper", "runMUpper", 5),
  blow("cios", "punch", 0, 0.16, 0.3),
  blow("cios-mocny", "punchCross", 2, 0.24, 0.5),
  {
    name: "przewrot", before: 1.5, seconds: ROLL_TIME + 0.3, doing: (t) => (t < 0 || t >= ROLL_TIME ? { speed: 5 } : { speed: 5, crouch: 1, moves: { roll: Math.min(t, ROLL_TIME - 1e-3) } as NonNullable<Transform["moves"]> }),
    source: (t) => (t >= ROLL_TIME ? null : { clip: "dodgeRoll", t: (t / ROLL_TIME) * BODY.dodgeRoll!.cycle, frame: sampleBody(BODY.dodgeRoll!, (t / ROLL_TIME) * BODY.dodgeRoll!.cycle, false) }),
  },
  {
    name: "wstawanie-ogluszony", before: 4, seconds: 3, doing: (t) => (t < -3.5 ? {} : t < 0 ? { unconscious: true } : {}),
    source: (t) => ({ clip: "gettingUp", t: riseClipTime(t), frame: riseFrame(t) }),
  },
  {
    name: "wstawanie-powalony", before: 2, seconds: MELEE_KNOCKDOWN, doing: () => ({}), start: (rig) => startStagger(rig, MELEE_KNOCKDOWN),
    source: (t, rig) => {
      const at = upClipTime(t);
      const down = knockdownFrame(t, undefined, rig.full);
      return at === null || !down ? null : { clip: "standUp", t: at, frame: down.frame };
    },
  },
];
