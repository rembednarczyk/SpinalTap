import { ON_THE_MOVE } from "../kucanie.ts";

/** The shots of the film of the trial (G-2252): a movement of `takes.ts`, from when and how long, and the camera, from the figure's place and going with it. */
export type Place = readonly [number, number, number];
export interface Shot {
  readonly take: string;
  /** Whose: a name of the cast, `ganger`, `corpo` or a passer-by's look (`look5`); the heroine's when not told. */
  readonly who?: string;
  readonly name: string;
  /** Seconds of the take. */
  readonly from: number;
  readonly seconds: number;
  /** Times slower than it goes. */
  readonly slow: number;
  readonly camera: { readonly from: Place; readonly to: Place; readonly fov: number };
  /** The camera as it is told, on a hand: not back till the whole figure is in it (`framed`). */
  readonly close?: true;
}
export const SIZE = { width: 424, height: 720 } as const;
/** Two columns fill the picture (`--obsada`). */
export const CAST_SIZE = { width: 640, height: 720 } as const;

const whole = (from: Place, to: Place = [0, 0.85, 0], fov = 0.62): Shot["camera"] => ({ from, to, fov });
const [SIDE, BACK] = [whole([3.6, 1.1, 0]), whole([0, 1.2, -3.6])];
export const SHOTS: readonly Shot[] = [
  { take: "chod", name: "chód, z boku", from: 0, seconds: 1.9, slow: 1, camera: SIDE },
  { take: "chod", name: "chód, z tyłu", from: 0, seconds: 1.9, slow: 1, camera: BACK },
  { take: "bieg", name: "bieg, z boku", from: 0, seconds: 1.4, slow: 1, camera: SIDE },
  { take: "bieg", name: "bieg, z tyłu", from: 0, seconds: 1.4, slow: 1, camera: BACK },
  { take: "cios", name: "cios, 3 razy wolniej", from: 0, seconds: 0.46, slow: 3, camera: whole([2.3, 1.4, 2.6], [0, 0.95, 0.1]) },
  { take: "cios-mocny", name: "mocny cios, 3 razy wolniej", from: 0, seconds: 0.74, slow: 3, camera: whole([2.3, 1.4, 2.6], [0, 0.95, 0.1]) },
  { take: "przewrot", name: "przewrót, 2 razy wolniej", from: 0, seconds: 0.9, slow: 2, camera: whole([3.6, 1.1, 0], [0, 0.6, 0]) },
  { take: "wstawanie-ogluszony", name: "wstawanie po ogłuszeniu", from: 0, seconds: 3, slow: 1, camera: whole([3.2, 1.2, 1.4], [0, 0.6, 0]) },
  { take: "wstawanie-ogluszony", name: "dłonie, z bliska, 2 razy wolniej", from: 0, seconds: 1.5, slow: 2, camera: whole([1.0, 0.5, 1.45], [0, 0.18, 0.2], 0.72) },
  { take: "wstawanie-powalony", name: "wstawanie po powaleniu", from: 1.4, seconds: 3.1, slow: 1, camera: whole([3.2, 1.2, -1.4], [0, 0.55, -0.4]) },
  { take: "wstawanie-powalony", name: "dłoń, z bliska, 2 razy wolniej", from: 1.8, seconds: 1.6, slow: 2, camera: whole([1.9, 0.6, -1.3], [0.5, 0.2, -0.3], 0.72) },
  { take: "bieg-przewrot-bieg", name: "bieg, przewrót, bieg", from: -0.3, seconds: 1.8, slow: 2, camera: SIDE },
  { take: "powalenie-wstanie-chod", name: "powalenie, wstanie, chód", from: -0.2, seconds: 5.8, slow: 1, camera: whole([3.4, 1.3, -1.4]) },
  { take: "cios-bieg", name: "cios w biegu", from: -0.2, seconds: 1, slow: 2, camera: SIDE },
  { take: "bieg-postoj-bieg", name: "bieg, postój, bieg", from: -0.3, seconds: 2.4, slow: 1, camera: SIDE },
];
/** The film of the grown cast (`--obsada`, two columns): a few of each kind, what each does in the game. */
const FROM: Readonly<Record<string, number>> = { "wstawanie-powalony": 1.6, "bieg-stop": -0.3 };
const of = (who: string, name: string, takes: readonly (readonly [string, string, number, number, Shot["camera"], true?])[]): Shot[] => takes.map(([take, what, seconds, slow, camera, close]) => ({ take, who, name: `${name}, ${what}`, from: FROM[take] ?? 0, seconds, slow, camera, ...(close ? { close } : {}) }));
const WALK = ["chod", "chód z boku", 1.1, 1, SIDE] as const;
const WALK_BACK = ["chod", "chód z tyłu", 1.1, 1, BACK] as const;
const RUN = ["bieg", "bieg z boku", 0.75, 1, SIDE] as const;
const RUN_BACK = ["bieg", "bieg z tyłu", 0.75, 1, BACK] as const;
const ROLL = ["przewrot", "przewrót", 0.9, 1.5, whole([3.6, 1.1, 0], [0, 0.6, 0])] as const;
const GETS_UP = ["wstawanie-powalony", "wstawanie", 2.6, 1, whole([3.2, 1.2, -1.4], [0, 0.55, -0.4])] as const;
const GETS_UP_BEHIND = ["wstawanie-powalony", "wstawanie od tyłu", 2.6, 1, whole([2.5, 1.2, -3.1], [0, 0.55, -0.4])] as const;
const RUN_AHEAD = ["bieg", "bieg z przodu", 0.75, 1, whole([2.5, 1.1, 2.7])] as const;
const WAKES = ["wstawanie-ogluszony", "wstawanie po ogłuszeniu", 2.6, 1, whole([3.2, 1.2, 1.4], [0, 0.6, 0])] as const;
const WAKING_HAND = ["wstawanie-ogluszony", "wstawanie po ogłuszeniu, dłoń, 2 razy wolniej", 1.6, 2, whole([-1.95, 0.55, 1.45], [-0.25, 0.2, 0.5], 0.75), true] as const;
const STOPS = ["bieg-stop", "bieg i nagłe zatrzymanie, 2 razy wolniej", 1.2, 2, SIDE] as const;
export const CAST_SHOTS: readonly Shot[] = [
  ...of("kaito", "Kaito", [WALK, WALK_BACK, RUN, GETS_UP]),
  ...of("mori", "Mori", [WALK, WALK_BACK, RUN]),
  ...of("ume", "Ume", [WALK, WALK_BACK, RUN]),
  ...of("mei", "Mei", [WALK, RUN_BACK]),
  ...of("look1", "przechodzień", [WALK, RUN]),
  ...of("look2", "przechodząca", [WALK, RUN_BACK]),
  ...of("ganger", "ganger", [WALK, RUN, ROLL, GETS_UP]),
  ...of("corpo", "policjant", [WALK, RUN_BACK, GETS_UP]),
  ...of("goro", "Goro", [WAKING_HAND]),
  ...of("mori", "Mori", [WAKES]),
  ...of("ganger", "ganger", [STOPS]),
  ...of("ume", "Ume", [GETS_UP, GETS_UP_BEHIND, RUN_AHEAD]),
  ...of("sachiko", "Sachiko", [GETS_UP, WALK]),
  // Every long skirt, side on in each of its movements.
  ...of("sachiko", "Sachiko", [RUN]),
  ...of("kiku", "Kiku", [WALK, RUN, GETS_UP]),
  ...of("setsuko", "Setsuko", [WALK, RUN, GETS_UP]),
];

/** About crouched in every direction and round on the spot (`--kucanie`, ADR-0145 stage 5a), two columns: as the game plays it, the hard places four times slower. */
const QUARTER = whole([2.05, 1.5, 2.2], [0, 0.6, 0]);
const BESIDE = whole([3.05, 1.3, 0], [0, 0.6, 0]);
const UPRIGHT = whole([2.75, 1.4, 2.95], [0, 0.82, 0]);
export const CROUCH_SHOTS: readonly Shot[] = [
  { take: "kucki-osiem", name: "osiem kierunków po kolei, tempo gry", from: 0, seconds: 12, slow: 1, camera: QUARTER },
  { take: "kucki-osiem", name: "osiem kierunków po kolei, z boku", from: 0, seconds: 12, slow: 1, camera: BESIDE },
  { take: "kucki-zmiana-boki", name: "prawo, lewo, prawo w pół kroku, 4 razy wolniej", from: 0.6, seconds: 1.4, slow: 4, camera: QUARTER },
  { take: "kucki-zmiana-przod-tyl", name: "przód, tył, przód w pół kroku, 4 razy wolniej", from: 0.6, seconds: 1.4, slow: 4, camera: BESIDE },
  { take: "kucki-obrot", name: "obrót: 20 i z powrotem, 90 w prawo i w lewo, 180", from: 0, seconds: 8, slow: 1, camera: QUARTER },
  { take: "kucki-obrot-90", name: "obrót o 90 stopni, 4 razy wolniej", from: 0.1, seconds: 1.3, slow: 4, camera: BESIDE },
  { take: "kucki-w-dol-i-w-gore", name: "kucnięcie, krok w bok, wstanie", from: -0.2, seconds: 6, slow: 1, camera: whole([4.1, 1.4, 0], [0, 0.82, 0]) },
  { take: "stoj-90-0.4-0.15", name: "zatrzymanie po kroku w bok, 4 razy wolniej", from: 1.45, seconds: 0.75, slow: 4, camera: BESIDE },
  { take: "kucki-obrot-180", name: "obrót o 180 stopni, 4 razy wolniej", from: 0.25, seconds: 1.15, slow: 4, camera: QUARTER },
  { take: "kucki-celowanie", name: "celowanie w kucki: boki, skos, obrót", from: 0, seconds: 6.4, slow: 1, camera: QUARTER },
  { take: "kucki-straznik", who: "guard", name: "strażnik: cztery kierunki i obrót", from: 0, seconds: 7, slow: 1, camera: whole([2.35, 1.6, 2.55], [0, 0.68, 0]) },
  { take: "kucki-w-chodzie", name: "kucnięcie i wstanie w kroku: w lewo, w prawo, w przód, w tył", from: 0, seconds: 4 * ON_THE_MOVE, slow: 1, camera: UPRIGHT },
  ...["w lewo", "w prawo", "w przód", "w tył"].map((way, i): Shot => ({ take: "kucki-w-chodzie", name: `kucnięcie i wstanie ${way}, 4 razy wolniej`, from: i * ON_THE_MOVE + 0.72, seconds: 1.2, slow: 4, camera: UPRIGHT })),
];

/** A joint of the figure at a picture, from the figure's place, and how far the body goes round it (m). */
export type Round = readonly [x: number, y: number, z: number, r: number];
/** How much of the picture's half the figure fills at most, across and up: the captions are over and under it. */
const FILLS = [0.94, 0.84] as const;
const dot = (a: Place, b: Place): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Place): Place => a.map((v) => v / Math.hypot(...a)) as unknown as Place;
const cross = (a: Place, b: Place): Place => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The shot's camera, looking the way it does, as near as has all of the joints in the picture: those of both columns, so the two are seen from one place. */
export const framed = (shot: Shot, joints: readonly Round[], size: { readonly width: number; readonly height: number }): Shot => {
  if (shot.close) return shot;
  const { from, to, fov } = shot.camera;
  const ahead = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
  const right = unit(cross([0, 1, 0], ahead));
  const up = cross(ahead, right);
  const half = Math.tan(fov / 2);
  // On each axis the eye is behind both of the lines that touch the joints at the picture's edges.
  const [across, over] = ([[right, half * (size.width / size.height) * FILLS[0]], [up, half * FILLS[1]]] as const).map(([axis, t]) => {
    const edge = (sign: 1 | -1): number => Math.max(...joints.map(([x, y, z, r]) => sign * dot([x, y, z], axis) - t * dot([x, y, z], ahead) + r * Math.hypot(1, t)));
    const [a, b] = [edge(1), edge(-1)];
    return { at: (a - b) / 2, back: -(a + b) / (2 * t) };
  }) as [{ at: number; back: number }, { at: number; back: number }];
  const back = Math.min(across.back, over.back);
  const eye = [0, 1, 2].map((i) => right[i]! * across.at + up[i]! * over.at + ahead[i]! * back) as unknown as Place;
  return { ...shot, camera: { from: eye, to: [eye[0] + ahead[0], eye[1] + ahead[1], eye[2] + ahead[2]], fov } };
};

/** The first of the shots with no clip to stand beside: from one movement into another. */
export const GOING = 11;
export const picturesOf = (s: Shot): number => Math.round(s.seconds * 30 * s.slow);

/** Where the original is at a picture: its clip and the second of it, how it is turned (radians about up) and where its hips are over the ground (m), from the game's figure. */
export interface Mark {
  readonly clip: string;
  readonly t: number;
  readonly yaw: number;
  readonly x: number;
  readonly z: number;
}
