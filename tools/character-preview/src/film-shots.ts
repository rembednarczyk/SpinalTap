import type { Actor, Place, Stance } from "./sheets.ts";

/** The shots of a film of clothes in movement (ADR-0132 E3f): each movement from the front and from the side, the same figures side by side. */

/**
 * The figures' numbers in the film: the engine takes a figure's idle and its phase from its number (`figureSeed`), and by these eight all
 * do the same within a millisecond, so only the clothes differ.
 */
export const ALIKE = [7247, 14637, 11227, 16411, 19803, 18084, 16000, 16262] as const;

export interface FilmShot {
  readonly name: string;
  readonly who: readonly Actor[];
  /** Metres between two figures. */
  readonly apart: number;
  readonly width: number;
  readonly height: number;
  readonly camera: { readonly from: Place; readonly to: Place; readonly fov: number };
  /** Seconds before the first picture, and of the shot. */
  readonly before: number;
  readonly seconds: number;
  /** What everyone does, each from its second on; before the first they stand. */
  readonly doing: readonly { readonly from: number; readonly stance: Stance; readonly turn?: { readonly by: number; readonly in: number } }[];
  /** The way they face (radians): 0 to the camera. */
  readonly yaw: number;
}

/** What the figures of a shot do at a moment of it. */
export const doingAt = (shot: Pick<FilmShot, "doing" | "yaw">, t: number): Stance => {
  let [now, yaw]: [Stance, number] = [{}, shot.yaw];
  for (const d of shot.doing) {
    if (t < d.from) break;
    now = d.stance;
    if (d.turn) yaw += d.turn.by * Math.min(1, (t - d.from) / d.turn.in);
  }
  return { ...now, yaw };
};

const MOVES: readonly (Pick<FilmShot, "name" | "seconds" | "doing"> & { readonly low?: boolean })[] = [
  { name: "stanie", seconds: 2.5, doing: [] },
  { name: "chód", seconds: 4, doing: [{ from: -9, stance: { speed: 1.4 } }] },
  { name: "bieg", seconds: 4, doing: [{ from: -9, stance: { speed: 5 } }] },
  {
    name: "zwrot",
    seconds: 4,
    doing: [
      { from: 0.5, stance: {}, turn: { by: Math.PI, in: 0.5 } },
      { from: 2.2, stance: {}, turn: { by: -Math.PI, in: 0.5 } },
    ],
  },
  { name: "siad", seconds: 4.5, doing: [{ from: 0.5, stance: { activity: "sit" } }, { from: 3.2, stance: {} }], low: true },
  { name: "kucanie", seconds: 4.5, doing: [{ from: 0.5, stance: { crouch: 1 } }, { from: 3.2, stance: {} }], low: true },
];

/** The shot that is taken once more with the places changed: the camera sees who stands at an end some 17 degrees from the side, always the same one. */
const AGAIN = "bieg, z przodu";

/** Every movement from the front, then from the side; the camera frames the clothes, from the chest down. The run once more, the other way round. */
export const clothShots = (who: readonly Actor[]): FilmShot[] => {
  const shots = MOVES.flatMap(({ name, seconds, doing, low }) =>
    ([["z przodu", 0], ["z boku", Math.PI / 2]] as const).map(([side, yaw]): FilmShot => ({
      name: `${name}, ${side}`,
      who,
      apart: 1.05,
      width: 1280,
      height: 640,
      camera: { from: [0, low ? 1.15 : 1.0, 3.4], to: [0, low ? 0.68 : 0.72, 0], fov: 0.46 },
      before: 2,
      seconds,
      doing,
      yaw,
    })),
  );
  return [...shots, ...shots.filter((s) => s.name === AGAIN && who.length > 1).map((s) => ({ ...s, name: `${s.name}, zamiana miejsc`, who: [...who].reverse() }))];
};
