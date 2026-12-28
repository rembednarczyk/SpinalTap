import type { Place, Stance } from "./sheets.ts";

/** The shots of a film of clothes in movement (ADR-0132 E3f): each movement from the front and from the side, one figure at a time. */

export interface FilmShot {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly camera: { readonly from: Place; readonly to: Place; readonly fov: number };
  /** Seconds before the first picture, and of the shot. */
  readonly before: number;
  readonly seconds: number;
  /** What he does, each from its second on; before the first he stands. */
  readonly doing: readonly { readonly from: number; readonly stance: Stance; readonly turn?: { readonly by: number; readonly in: number } }[];
  /** The way he faces (radians): 0 to the camera. */
  readonly yaw: number;
  /** A box under him where he sits. */
  readonly seat: boolean;
  /** How high the box is for one who sits lower or higher than the clip's own figure (m). */
  readonly seatHeight?: number;
}

/** The figure's number in the film: the engine takes the idle from it (`figureSeed`), and by this one he stands upright with his feet together, clear of the box. */
export const CALM = 7247;

/** The box: its size, and how far behind the place of the figure its middle stands (m). The clip lets his hips down to 0.53 m, 0.30 m behind where he stood. */
export const SEAT = { size: { x: 0.42, y: 0.53, z: 0.4 }, back: 0.3 } as const;

/** Where the box of a shot stands: behind the figure's back, whichever way he faces. */
export const seatAt = (yaw: number, height: number = SEAT.size.y): Place => [-Math.sin(yaw) * SEAT.back, height / 2, -Math.cos(yaw) * SEAT.back];

/** What the figure of a shot does at a moment of it. */
export const doingAt = (shot: Pick<FilmShot, "doing" | "yaw">, t: number): Stance => {
  let [now, yaw]: [Stance, number] = [{}, shot.yaw];
  for (const d of shot.doing) {
    if (t < d.from) break;
    now = d.stance;
    if (d.turn) yaw += d.turn.by * Math.min(1, (t - d.from) / d.turn.in);
  }
  return { ...now, yaw };
};

const MOVES: readonly (Pick<FilmShot, "name" | "seconds" | "doing"> & { readonly low?: boolean; readonly ahead?: number; readonly gait?: boolean })[] = [
  { name: "stanie", seconds: 2.5, doing: [] },
  { name: "chód", seconds: 4, doing: [{ from: -9, stance: { speed: 1.4 } }], gait: true },
  { name: "bieg", seconds: 4, doing: [{ from: -9, stance: { speed: 5 } }], gait: true },
  {
    name: "zwrot",
    seconds: 4,
    doing: [
      { from: 0.5, stance: {}, turn: { by: Math.PI, in: 0.5 } },
      { from: 2.2, stance: {}, turn: { by: -Math.PI, in: 0.5 } },
    ],
  },
  { name: "siad", seconds: 4.5, doing: [{ from: 0.5, stance: { activity: "sit" } }, { from: 3.2, stance: {} }], low: true },
  { name: "kucanie", seconds: 4.5, doing: [{ from: 0.5, stance: { crouch: 1 } }, { from: 3.2, stance: {} }], low: true, ahead: 0.15 },
];

const SIDES = [["z przodu", 0], ["z boku", Math.PI / 2]] as const;
/** A walk and a run once more, for a coat's flaps and its vent, and three seconds of each: the film stays under a minute. */
const BEHIND = [["od tyłu", Math.PI], ["ze skosa", Math.PI * 0.75]] as const;

const taken = (moves: typeof MOVES, sides: readonly (readonly [string, number])[]): FilmShot[] =>
  moves.flatMap(({ name, seconds, doing, low, ahead = 0 }) =>
    sides.map(([side, yaw]): FilmShot => ({
      name: `${name}, ${side}`,
      width: 424,
      height: 640,
      camera: { from: [Math.sin(yaw) * ahead, low ? 1.15 : 1.0, 3.4], to: [Math.sin(yaw) * ahead, low ? 0.68 : 0.72, 0], fov: 0.46 },
      before: 2,
      seconds,
      doing,
      yaw,
      seat: name === "siad",
    })),
  );

/** Every movement from the front, then from the side, and last the gaits from behind; the camera frames the clothes, from the chest down, and looks at each figure straight on. `ahead`: metres it
 * stands before him at his side, where a movement reaches forward. */
export const clothShots = (): FilmShot[] => [...taken(MOVES, SIDES), ...taken(MOVES.filter((m) => m.gait).map((m) => ({ ...m, seconds: 3 })), BEHIND)];
