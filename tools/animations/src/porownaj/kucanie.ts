import type { Transform } from "../../../../packages/core/src/index.ts";
import type { Go } from "./przejscia.ts";

/* About crouched in every direction and round on the spot (ADR-0145 stage 5a), for the film (`film.ts --kucanie`) and the numbers (`kucanie.run.ts`). */

/** As the game's Seki walks crouched, m/s. */
export const CROUCHED = 1.75;
const D = Math.PI / 180;
const clamp = (x: number): number => Math.min(1, Math.max(0, x));
/** From 0 to 1 in `over` seconds from `at` on, slow at both ends, as a hand moves the mouse. */
const swept = (t: number, at: number, over: number): number => {
  const k = clamp((t - at) / over);
  return k * k * (3 - 2 * k);
};
/** The simulation's crouch eases in so long (s). */
const DOWN = 0.22;

/** One after another, `each` seconds of every heading (degrees from ahead, to her right positive). */
const ways = (each: number, headings: readonly number[]) => (t: number): number => headings[Math.min(headings.length - 1, Math.max(0, Math.floor(t / each + 1e-6)))]! * D;
const go = (name: string, seconds: number, doing: (t: number) => Partial<Transform>, way?: (t: number) => number, more: Partial<Go> = {}): Go => ({ name, before: 2, seconds, doing, source: () => null, ...(way ? { way } : {}), ...more });
const walk = (speed: number) => (): Partial<Transform> => ({ speed, crouch: 1 });

export const ROUND = [0, 45, 90, 135, 180, 225, 270, 315] as const;
/** Each way for itself, so its steps are steady. */
export const STEADY: readonly Go[] = [1.1, CROUCHED].flatMap((speed) => ROUND.map((h) => go(`kucki-${h}-${speed}`, 3, walk(speed), () => h * D)));

/** Small moves of the mouse there and back, then a quarter right, a quarter left and half round. */
const turned = (t: number): number => (20 * (swept(t, 0.3, 0.3) - swept(t, 1, 0.3)) + 90 * (swept(t, 1.8, 0.6) - swept(t, 3.8, 0.6)) + 180 * swept(t, 5.8, 1)) * D;
/** To the left, the right, ahead and back: down into the crouch on the move and up out of it again, so many seconds each way (s). */
export const ON_THE_MOVE = 2.4;
const down = (t: number): number => {
  const at = ((t % ON_THE_MOVE) + ON_THE_MOVE) % ON_THE_MOVE;
  return clamp((at - 0.8) / DOWN) * (1 - clamp((at - 1.6) / DOWN));
};
const MOVES: readonly Go[] = [
  go("kucki-w-chodzie", 4 * ON_THE_MOVE, (t) => ({ speed: CROUCHED * (2 - down(t)), crouch: down(t) }), ways(ON_THE_MOVE, [270, 90, 0, 180])),
  go("kucki-osiem", 12, walk(CROUCHED), ways(1.5, ROUND)),
  go("kucki-zmiana-boki", 2.4, walk(CROUCHED), ways(0.8, [90, 270, 90])),
  go("kucki-zmiana-przod-tyl", 2.4, walk(CROUCHED), ways(0.8, [0, 180, 0])),
  go("kucki-zmiana-skos", 2.4, walk(CROUCHED), ways(0.8, [0, 90, 225])),
  go("kucki-obrot", 8, (t) => ({ speed: 0, crouch: 1, yaw: turned(t) })),
  go("kucki-obrot-90", 2.2, (t) => ({ speed: 0, crouch: 1, yaw: 90 * D * (swept(t, 0.2, 0.6)) })),
  go("kucki-obrot-180", 2.2, (t) => ({ speed: 0, crouch: 1, yaw: 180 * D * swept(t, 0.2, 1) })),
  go("kucki-obrot-wolny", 5, (t) => ({ speed: 0, crouch: 1, yaw: -120 * D * clamp((t - 0.2) / 3) })),
  go("kucki-w-dol-i-w-gore", 6, (t) => ({ speed: CROUCHED * (swept(t, 2, 0.15) - swept(t, 3.2, 0.15)), crouch: clamp(t / DOWN) * (1 - clamp((t - 4.4) / DOWN)) }), () => 90 * D),
  go("kucki-obrot-i-krok", 2.6, (t) => ({ speed: CROUCHED * swept(t, 0.6, 0.15), crouch: 1, yaw: 90 * D * swept(t, 0.2, 0.6) })),
  go("kucki-celowanie", 6.4, (t) => ({ speed: CROUCHED * (1 - swept(t, 3, 0.15)), crouch: 1, aim: 1, yaw: 90 * D * swept(t, 4, 0.7) }), ways(1, [90, 270, 225]), { armed: true }),
  go("kucki-straznik", 7, (t) => ({ speed: CROUCHED * (1 - swept(t, 4, 0.15)), crouch: 1, aim: 1, yaw: -90 * D * swept(t, 5, 0.8) }), ways(1, [0, 90, 180, 270]), { armed: true }),
];
/** To a stand out of every way, at six moments of the step: let go in 0.15 s (a stick) or at once (a key, `-0` at the end). */
const STOPS: readonly Go[] = [0.15, 0].flatMap((over) => [0, 90, 180, 270].flatMap((h) => [0, 0.1, 0.2, 0.3, 0.4, 0.5].map((d) =>
  go(`stoj-${h}-${d}-${over}`, 2.2, (t) => ({ speed: CROUCHED * (over ? 1 - swept(t, 1.2 + d, over) : t < 1.2 + d ? 1 : 0), crouch: 1 }), () => h * D))));
/** The stop cut short 0.15 s on: off again another way, up from the crouch, or round. */
const CUT: readonly Go[] = [
  go("przerwane-krok", 2, (t) => ({ speed: t < 1.2 || t >= 1.35 ? CROUCHED : 0, crouch: 1 }), (t) => (t < 1.3 ? 90 : 0) * D),
  go("przerwane-wstanie", 3, (t) => ({ speed: t < 1.2 ? CROUCHED : 0, crouch: 1 - clamp((t - 1.35) / DOWN) }), () => 90 * D),
  go("przerwane-obrot", 2.4, (t) => ({ speed: t < 1.2 ? CROUCHED : 0, crouch: 1, yaw: 90 * D * swept(t, 1.25, 0.5) }), () => 90 * D),
];
export const CROUCHING: readonly Go[] = [...STEADY, ...MOVES, ...STOPS, ...CUT];
