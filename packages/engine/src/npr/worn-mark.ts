/**
 * Over the style in uv2.y, above the monuments' 32: a worn wall. More of it tells on a wall how many bays long it is and where
 * its drainpipe runs down: 1 + 3 for a bay (none past `WORN_BAYS`), + 1 for a pipe at the wall's start, + 2 at its end; on a
 * trim 2 is a stucco darker than its plaster (`FacadeDesign.overlit`), 3 the plinth band, 4 the metal under the shop windows,
 * 5 to 7 the electronics let into the wall (`INSERT_MARK`).
 */
export const WORN_MARK = 64;
/** The longest wall whose length the mark tells. */
export const WORN_BAYS = 20;
/** What is over the marks is a pane of the superstructures (`toon-panes.ts`). */
export const WORN_TOP = 4096;
/** The marks of the electronics (`facade2077/inserts.ts`): a service panel, a conduit's channel, a sensor's face; their uv are metres from their own middle (`INSERT_UV`). */
export const INSERT_MARK = { panel: 5, channel: 6, sensor: 7 } as const;
/** The corner of an insert's own metres in its uv: whole steps of it along the wall, and high enough up for no damp of the street. */
export const INSERT_UV = { step: 10, high: 40 } as const;

/**
 * The state of a worn wall and where its ornament is, in the colour's alpha: uv2.y is full (the longest wall with a pipe at its end
 * is 63 of its 64 marks, and past 4096 are the panes). A plain wall's alpha is 1; nothing reads one between the superstructures'
 * 0.83 and the characters' 0.97 (`PERSON_FLAG`), so a worn wall has `from` less a step for each of its code, 0.945 down to 0.882.
 */
export const WALL_CODE = { from: 0.945, steps: 16384, states: 32, state: 8, rows: 8, most: 1023 } as const;

export interface WallCode {
  /** How worn: 0 kept, 1 as the vision has it, 2 neglected; in eighths, up to 2. */
  readonly state: number;
  /** Which storeys over the ground floor have fields of the net, a bit each (1, 2, 4). */
  readonly rows: number;
  /** Where in a storey: between the windows, or under their sills. */
  readonly under: boolean;
  /** A stretch with metal tracks from a field to a panel. */
  readonly tracks?: boolean;
}

export const wallAlpha = (c: WallCode): number => {
  const state = Math.max(0, Math.min(2 * WALL_CODE.state, Math.round(c.state * WALL_CODE.state)));
  return WALL_CODE.from - (state + WALL_CODE.states * (c.rows + WALL_CODE.rows * ((c.under ? 1 : 0) + (c.tracks ? 2 : 0)))) / WALL_CODE.steps;
};

/** The fields of the net (m): how high at least a motif is, how far a field keeps off the middle between two windows' edges, its frame and the gap inside it; under a sill how wide of its bay, from and to by the storey's floor. The shader and the plan both read it. */
export const NET_FIELD = { least: 0.58, off: 0.75, frame: 0.05, gap: 0.016, share: 0.36, sill: 0.17, head: 0.27 } as const;

/** Sizes of the electronics (m), one source for the plan and the shader: a panel's halves and how far it stands out; a channel's half; a sensor's halves, how far it stands out and its lead's half; how far before the wall the tracks lie, the room they need, a line's half, how far they step aside and where. */
export const INSERT = {
  panel: { half: 0.2, high: 0.3, out: 0.035 },
  channel: { half: 0.075, out: 0.045 },
  sensor: { half: 0.09, high: 0.065, out: 0.11, lead: 0.012 },
  tracks: { out: 0.014, half: 0.17, least: 0.3, most: 0.46, line: 0.0125, bend: 0.1, at: 0.16, apart: 0.06 },
} as const;
