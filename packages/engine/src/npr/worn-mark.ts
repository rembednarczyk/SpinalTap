/**
 * Over the style in uv2.y, above the monuments' 32: a worn wall. More of it tells on a wall how many bays long it is and where
 * its drainpipe runs down: 1 + 3 for a bay (none past `WORN_BAYS`), + 1 for a pipe at the wall's start, + 2 at its end; on a
 * trim 2 is a stucco darker than its plaster (`FacadeDesign.overlit`), 3 the plinth band, 4 the metal under the shop windows.
 */
export const WORN_MARK = 64;
/** The longest wall whose length the mark tells. */
export const WORN_BAYS = 20;
/** What is over the marks is a pane of the superstructures (`toon-panes.ts`). */
export const WORN_TOP = 4096;
