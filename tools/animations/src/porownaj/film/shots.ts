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
}
export const SIZE = { width: 424, height: 720 } as const;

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
const of = (who: string, name: string, takes: readonly (readonly [string, string, number, number, Shot["camera"]])[]): Shot[] => takes.map(([take, what, seconds, slow, camera]) => ({ take, who, name: `${name}, ${what}`, from: take === "wstawanie-powalony" ? 1.6 : 0, seconds, slow, camera }));
const WALK = ["chod", "chód z boku", 1.1, 1, SIDE] as const;
const WALK_BACK = ["chod", "chód z tyłu", 1.1, 1, BACK] as const;
const RUN = ["bieg", "bieg z boku", 0.75, 1, SIDE] as const;
const RUN_BACK = ["bieg", "bieg z tyłu", 0.75, 1, BACK] as const;
const ROLL = ["przewrot", "przewrót", 0.9, 1.5, whole([3.6, 1.1, 0], [0, 0.6, 0])] as const;
const GETS_UP = ["wstawanie-powalony", "wstawanie", 2.6, 1, whole([3.2, 1.2, -1.4], [0, 0.55, -0.4])] as const;
export const CAST_SHOTS: readonly Shot[] = [
  ...of("kaito", "Kaito", [WALK, WALK_BACK, RUN, GETS_UP]),
  ...of("mori", "Mori", [WALK, WALK_BACK, RUN]),
  ...of("ume", "Ume", [WALK, WALK_BACK, RUN]),
  ...of("mei", "Mei", [WALK, RUN_BACK]),
  ...of("look1", "przechodzień", [WALK, RUN]),
  ...of("look2", "przechodząca", [WALK, RUN_BACK]),
  ...of("ganger", "ganger", [WALK, RUN, ROLL, GETS_UP]),
  ...of("corpo", "policjant", [WALK, RUN_BACK, GETS_UP]),
];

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
