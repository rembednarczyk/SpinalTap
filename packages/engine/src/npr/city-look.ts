/**
 * The parts of the "full power" look of the city (ADR-0143) that are on: a trial behind `?look=`, off in the player's
 * game. Each part is compiled in by a define of its own, so with none the programs are today's.
 */
export interface CityLook {
  /** The ink's weight falls with distance and breathes slowly along the wall; far ink takes the haze's colour. */
  readonly ink: boolean;
  /** Rooms behind the facades' windows and shop fronts, set in the depth of the wall. */
  readonly rooms: boolean;
  /** The skyline's towers: a moonlit half and a dark one, windows in clusters and bands, their feet in the mist. */
  readonly towers: boolean;
  /** The tenements' fronts of 2077 built onto the walls (P3): geometry in the cells' near meshes, no define. */
  readonly facades: boolean;
  /** Islands of light in the dark: dim upper floors, roofs and sky, fewer lit homes, a rim on the characters (P1b). */
  readonly dusk: boolean;
  /** The brush over the scene under the ink, and the film's colour (P1d-1); on Low too, where it is the only pass of the look. */
  readonly paint: boolean;
  /** The light of the signs, the tubes, the lanterns, the shop fronts and the lamps on the walls round them (P1d-2). */
  readonly neons: boolean;
  /** The wet street mirrors what stands over it, and takes the light of the neons as the vision has it (P1c); only on top of `ink` (whose marks and depth its passes read), `dusk` and `neons`. */
  readonly wet: boolean;
  /** The light of the neons on the people (P1d-2, `figure-neon.ts`): a rim towards the sign; only on top of `neons`, and no part of the full look until the user has seen it. */
  readonly figures: boolean;
  /** TRIAL (P3a-3): how worn the fronts of 2077 are (`facade2077/state.ts`). */
  readonly walls?: number;
}

/** The player's game. */
export const TODAY_LOOK: CityLook = { ink: false, rooms: false, towers: false, facades: false, dusk: false, paint: false, neons: false, wet: false, figures: false };

/** Whether the materials mark what is a character and what a light in the scene's alpha (`INK_MARK`): the ink and the paint read it. */
export const marksScene = (look: CityLook): boolean => look.ink || look.paint;

/** The parts a renderer can show: the ink is the line-art pass's, so without the pass (Low) the materials must not mark their alpha for it. */
export const shownLook = (look: CityLook | undefined, lineArt: boolean): CityLook => (look ? { ...look, ink: look.ink && lineArt, wet: look.wet && look.ink && look.dusk && look.neons, figures: look.figures && look.neons } : TODAY_LOOK);
