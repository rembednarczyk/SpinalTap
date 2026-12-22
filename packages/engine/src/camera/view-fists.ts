import { Vector3 } from "../babylon";
import type { MeleeMove } from "@seki/core";
import { moveOf, swingPhase } from "../renderer/melee-timing";

/**
 * Bare fists in first person (ADR-0125 etap 3, the user's decision of 17.12): both fists up in the
 * fight stance, a jab with the left, a cross with the right and the right hook to finish the combo,
 * on the swing's timing (`swingPhase`: the fist reaches out when the simulation lands the blow).
 * The viewmodel stands between the fists and does not swing; each fist moves on its own.
 */

/** One fist in the viewmodel's space: the middle of the fist, the way the forearm runs into it, the way the palm faces. */
export interface FistInView {
  readonly at: Vector3;
  readonly fore: Vector3;
  readonly palm: Vector3;
}

export interface FistsInView {
  readonly right: FistInView;
  readonly left: FistInView;
}

type Xyz = readonly [number, number, number];

interface FistKey {
  /** From the viewmodel's origin (camera frame, metres: +X right, +Y up, +Z ahead). */
  readonly at: Xyz;
  readonly fore: Xyz;
  readonly palm: Xyz;
}

interface Punch {
  readonly side: "right" | "left";
  readonly cocked: FistKey;
  readonly through: FistKey;
}

/**
 * The stance: the fists apart either side of the view's middle, upright (thumbs up, palms in), the
 * forearms rising steeply from under the frame; the left, the lead, a little higher and ahead.
 */
const REST: Readonly<Record<"right" | "left", FistKey>> = {
  right: { at: [0.13, 0, 0], fore: [-0.2, 0.75, 0.65], palm: [-1, 0, -0.2] },
  left: { at: [-0.13, 0.025, 0.04], fore: [0.2, 0.75, 0.65], palm: [1, 0, -0.2] },
};

/** The guard draws the fists this much closer together (a share of their distance apart). */
const GUARD_CLOSE = 0.35;

/**
 * The combo (ADR-0125 p. 2): a jab with the lead left and a cross with the right, straight out
 * with the fist turned palm down, then the right hook, swung wide from the right across the middle.
 */
const PUNCHES: readonly Punch[] = [
  {
    side: "left",
    cocked: { at: [-0.12, 0.015, 0.01], fore: [0.2, 0.7, 0.7], palm: [1, 0, -0.2] },
    through: { at: [-0.05, 0.06, 0.32], fore: [0.15, 0.08, 1], palm: [0.3, -1, 0] },
  },
  {
    side: "right",
    cocked: { at: [0.14, -0.01, -0.04], fore: [-0.2, 0.7, 0.7], palm: [-1, 0, -0.2] },
    through: { at: [0.03, 0.05, 0.3], fore: [-0.2, 0.08, 1], palm: [-0.3, -1, 0] },
  },
  {
    side: "right",
    cocked: { at: [0.24, 0.01, -0.02], fore: [-0.4, 0.4, 1], palm: [-1, -0.2, 0] },
    through: { at: [-0.07, 0.05, 0.16], fore: [-1, 0.1, 0.35], palm: [0, -1, 0] },
  },
];

/** The heavy blow (ADR-0125 4b2a, “Knee Jabs To Uppercut”): the right fist dropped low, then up through the middle, the palm to her. */
const UPPERCUT: Punch = {
  side: "right",
  cocked: { at: [0.17, -0.2, 0], fore: [-0.25, 0.35, 0.9], palm: [-0.3, 1, -0.2] },
  through: { at: [0.02, 0.17, 0.2], fore: [-0.12, 1, 0.3], palm: [-0.1, 0.2, -1] },
};
/** Both fists come in before the chest and this much down (m) as the leg goes out in a kick. */
const KICK_TUCK = 0.05;
/** The knee driven in on her left takes the left arm down out of its way, this much further (m). */
const KNEE_CLEARS = 0.17;

/**
 * The parry (ADR-0125 etap 3b, as “Outward Block” in third person): the lead left forearm sweeps
 * out to the left, upright with the palm turned out, knocking the blow aside, then comes back.
 */
const PARRY_OUT: FistKey = { at: [-0.25, 0.08, 0.1], fore: [-0.3, 0.85, 0.45], palm: [-0.6, 0, 0.8] };
/** Seconds of the parry: out by the first, held to the second, back by the third. */
export const PARRY_VIEW = [0.1, 0.25, 0.55] as const;

/** How far out the parrying forearm is `t` seconds after the parry (0..1; 0 once it is back). */
export const parryShare = (t: number | null): number => {
  if (t === null || t < 0 || t >= PARRY_VIEW[2]) return 0;
  const s = (x: number): number => x * x * (3 - 2 * x);
  if (t < PARRY_VIEW[0]) return s(t / PARRY_VIEW[0]);
  return t < PARRY_VIEW[1] ? 1 : 1 - s((t - PARRY_VIEW[1]) / (PARRY_VIEW[2] - PARRY_VIEW[1]));
};

/** Rest, wound up by `cock`, on to the follow-through by `through` (as `viewSwingOffset`). */
const mix = (rest: Xyz, cocked: Xyz, through: Xyz, cock: number, thru: number): Vector3 =>
  new Vector3(...([0, 1, 2] as const).map((i) => rest[i] + (cocked[i] - rest[i]) * cock + (through[i] - cocked[i]) * thru) as [number, number, number]);

/** The punch for a strike of the combo: the light ones alternate jab and cross, the heavy one is the hook; a heavy move the uppercut, a kick throws no fist. */
const punchOf = ({ strike, move }: FistSwing): Punch | null => {
  if (move) return move === "heavy" ? UPPERCUT : null;
  return PUNCHES[moveOf(strike) === "heavy" ? 2 : ((strike % 2) + 2) % 2]!;
};

export interface FistSwing {
  readonly strike: number;
  readonly elapsed: number;
  readonly windup: number;
  readonly recovery: number;
  readonly move?: MeleeMove;
  /** Begun off the ground. */
  readonly air?: boolean;
}

/**
 * Both fists, the viewmodel at `origin` (its space): `guard` (0..1, eased) draws them together,
 * `swing` (null: none under way) throws one of them, `parried` (seconds since a parry, null: none)
 * sweeps the left one out.
 */
export const fistsInView = (origin: Vector3, guard: number, swing: FistSwing | null, parried: number | null = null): FistsInView => {
  const out = parryShare(parried);
  const punch = swing ? punchOf(swing) : null;
  const phase = swing ? swingPhase(swing.elapsed, swing.windup, swing.recovery) : { cock: 0, through: 0 };
  const fist = (side: "right" | "left"): FistInView => {
    const rest = REST[side];
    const parry = side === "left" && out > 0 && !punch;
    const key = punch?.side === side ? punch : parry ? { cocked: PARRY_OUT, through: PARRY_OUT } : { cocked: rest, through: rest };
    const [cock, thru] = parry ? [out, 0] : [phase.cock, phase.through];
    const at = mix(rest.at, key.cocked.at, key.through.at, cock, thru);
    const tuck = swing?.move === "kick" ? phase.cock : 0;
    at.x *= 1 - GUARD_CLOSE * Math.max(guard * (1 - (parry ? out : 0)), tuck);
    at.y -= (KICK_TUCK + (side === "left" && !swing?.air ? KNEE_CLEARS : 0)) * tuck;
    return {
      at: at.addInPlace(origin),
      fore: mix(rest.fore, key.cocked.fore, key.through.fore, cock, thru).normalize(),
      palm: mix(rest.palm, key.cocked.palm, key.through.palm, cock, thru).normalize(),
    };
  };
  return { right: fist("right"), left: fist("left") };
};
