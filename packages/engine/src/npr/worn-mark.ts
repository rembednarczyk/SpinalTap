import { TOWN_WALL } from "./town-mark";

/** The wear's noises, cracks and net (`wall-wear-pattern.ts`). */
export const WEAR_SAMPLER = "wearSampler";

/**
 * Over the style in uv2.y, above the monuments' 32: a worn wall. More of it tells on a wall how many bays long it is and where
 * its drainpipe runs down: 1 + 3 for a bay (none past `WORN_BAYS`), + 1 for a pipe at the wall's start, + 2 at its end; on a
 * trim 2 is a stucco darker than its plaster (`FacadeDesign.overlit`), 3 the plinth band, 4 the metal under the shop windows,
 * 5 to 8 the electronics let into the wall and the belt of the net (`INSERT_MARK`).
 */
export const WORN_MARK = 64;
/** The longest wall whose length the mark tells. */
export const WORN_BAYS = 20;
/** What is over the marks is a pane of the superstructures (`toon-panes.ts`). */
export const WORN_TOP = 4096;
/** The row of little teeth painted under a cornice (m): from one to the next, how much of that a tooth is, how high the row. */
export const TEETH = { step: 0.2, share: 0.58, high: 0.13 } as const;

/** The marks of the electronics (`facade2077/inserts.ts`): a service panel, a conduit's channel, a sensor's face; and the belt of the net over the shop fronts, whose storey is how many motifs long it is, in tenths; the teeth under a cornice, gilding, a stucco kept clean of the rain's streaks, and the lattice of light over the clinic. Their uv are metres from their own middle (`INSERT_UV`). */
export const INSERT_MARK = { panel: 5, channel: 6, sensor: 7, belt: 8, teeth: 10, gilt: 11, clean: 12, lattice: 13 } as const;
/** The corner of an insert's own metres in its uv: whole steps of it along the wall, and high enough up for no damp of the street; a panel laid across is `wide` higher yet. */
export const INSERT_UV = { step: 16, high: 40, wide: 20 } as const;

/**
 * The state of a worn wall and where its ornament is, in the colour's alpha: uv2.y is full (the longest wall with a pipe at its end
 * is 63 of its 64 marks, and past 4096 are the panes). A plain wall's alpha is 1; nothing reads one between the superstructures'
 * 0.83 and the characters' 0.97 (`PERSON_FLAG`), so a worn wall has `from` less a step for each of its code, 0.945 down to 0.8825.
 */
export const WALL_CODE = { from: 0.945, steps: 65536, states: 32, state: 8, rows: 8 } as const;

export interface WallCode {
  /** How worn: 0 kept, 1 as the vision has it, 2 neglected; in eighths, up to 2. */
  readonly state: number;
  /** Which storeys over the ground floor have fields of the net, a bit each (1, 2, 4). */
  readonly rows: number;
  /** Where in a storey: between the windows, or under their sills. */
  readonly under: boolean;
  /** A stretch with metal tracks from a field to a panel; with `under`, for none under a sill has them, out of a field that keeps all its motifs. */
  readonly tracks?: boolean;
  /** How many storeys there are over the ground floor, up to 3: where the cornice is. */
  readonly floors: number;
}

export const wallAlpha = (c: WallCode): number => {
  const state = Math.max(0, Math.min(2 * WALL_CODE.state, Math.round(c.state * WALL_CODE.state)));
  return WALL_CODE.from - (state + WALL_CODE.states * (c.rows + WALL_CODE.rows * ((c.under ? 1 : 0) + (c.tracks ? 2 : 0) + 4 * Math.max(0, Math.min(3, c.floors))))) / WALL_CODE.steps;
};

/** The fields of the net (m): how high at least a motif is, how far a field keeps off the middle between two windows' edges, its frame and the gap inside it; under a sill how wide of its bay, from and to by the storey's floor. The shader and the plan both read it. */
export const NET_FIELD = { least: 0.58, off: 0.75, frame: 0.05, gap: 0.016, share: 0.36, sill: 0.17, head: 0.27 } as const;

/** The belt of the net over the shop fronts (m): how high a motif is, where its middle is under the ground floor's top, and the shortest one. */
export const NET_BELT = { motif: 0.26, under: 0.3, least: 3 } as const;

/** The cornice's foot over the last storey's top (m), about. */
export const EAVES = 0.1;

/**
 * Where the plaster is off (`facade2077/spots.ts`, `npr/wall-spots.ts`): at most three places on a wall, as ellipses with a ragged
 * edge (halves in m). The first is by the drainpipe or a corner over the ledge, the second at the same end under the cornice, the third
 * under one end of a sill. A kept wall (state under `aged`) has at most the first, and only by a pipe, so big; a wall shorter
 * than `short` none, for round a corner it met the next wall's. The electronics keep `clear` off them.
 * A house of the table's `bare` ones (state from `open` on) has three broad ones instead: `side` along its pipe or its corner, `high` on
 * its first pier between the two upper storeys, `low` on the second one a storey lower. On a house of one storey they are under the
 * cornice and over the ledge, and the one by the pipe goes on along the ledge (`run`). Each leans (`lean`, metres along to a metre up) and has flakes off within 16 cm of it, for which the electronics' `clear` is enough. A band is what the sills, the frames, the ledge
 * and the cornice leave (`off`, m); one lower than `least` stays whole. `pipe` = how far in from a drainpipe's end of the wall they begin.
 */
export const WORN_SPOTS = { kept: 0.06, aged: 0.4, open: 0.7, whole: 0.99, short: 4, pipe: 0.2, side: { u: 0.26, y: 1.45, half: [0.31, 0.75], lean: 0.12 }, run: { u: 0.8, half: 0.8, lean: 0.5 }, high: { u: 0.1, half: 0.78, lean: 0.55 }, low: { u: -0.25, half: 0.42, lean: -0.8 }, off: { sill: 0.19, head: 0.2, ledge: 0.31, cornice: 0.07 }, least: 0.25, foot: { u: 0.4, y: 0.92, half: [0.3, 0.42] }, small: [0.2, 0.27], top: { u: 0.42, y: 0.5, half: [0.36, 0.3] }, sill: { u: 0.02, y: 0.33, half: [0.4, 0.2] }, rag: 0.42, clear: 0.4 } as const;

/** Sizes of the electronics (m), one source for the plan and the shader: a panel's halves and how far it stands out; a channel's half and where its window is over its start; a sensor's halves, how far it stands out and its lead's half; and the tracks: how far before the wall, a line's half, how far apart, how long at least and at the most, where they begin and end beside the pier's middle and at which distance from the field's edge they step over. */
export const INSERT = {
  panel: { half: 0.2, high: 0.3, out: 0.035 },
  channel: { half: 0.075, out: 0.045, window: 2.4 },
  sensor: { half: 0.09, high: 0.065, out: 0.11, lead: 0.012 },
  tracks: { out: 0.014, line: 0.0125, apart: 0.075, least: 0.62, most: 1.3, from: 0.2, to: -0.1, at: 0.24 },
} as const;

/** The mark of the patron saint's picture on the clinic (`wall-mural.ts`), past the electronics'. */
export const MURAL_MARK = 9;
/** In GLSL: whether this uv2 is the picture's. A wall of the city two bays long with its pipe at the end has the same mark, and its attic has no storeys either: only its alpha tells it from the picture. */
export const muralMark = (meta: string): string => `(!${TOWN_WALL} && ${meta}.x < 0.5 && abs(${meta}.y - ${(WORN_MARK * MURAL_MARK + 0.5).toFixed(1)}) < 0.5)`;
/** Under her apron, where a field of the net stood between the windows: plain plaster (world m: the middle, the halves). */
export const MURAL_PLAIN = { at: [323.885, 7, -72.6], half: [0.715, 1.5, 0.6] } as const;
/** In GLSL: whether this place of the wall is there. */
export const muralPlain = (pos: string): string =>
  `(${(["x", "y", "z"] as const).map((k, i) => `abs(${pos}.${k} - ${MURAL_PLAIN.at[i]!.toFixed(3)}`.replace("- -", "+ ") + `) < ${MURAL_PLAIN.half[i]!.toFixed(3)}`).join(" && ")})`;
/** The clinic's front (world m: its middle along the street, half its length, its face): its net is paler than its neighbours'. */
export const CLINIC_WALL = { x: 322.35, half: 4.66, z: -72.5, off: 0.45 } as const;
/** Whether this place (world m) is on it: here, and in GLSL. */
export const onClinicWall = (x: number, z: number): boolean => Math.abs(x - CLINIC_WALL.x) < CLINIC_WALL.half && Math.abs(z - CLINIC_WALL.z) < CLINIC_WALL.off;
export const clinicWall = (pos: string): string => `(abs(${pos}.x - ${CLINIC_WALL.x.toFixed(2)}) < ${CLINIC_WALL.half.toFixed(2)} && abs(${pos}.z + ${(-CLINIC_WALL.z).toFixed(2)}) < ${CLINIC_WALL.off.toFixed(2)})`;
