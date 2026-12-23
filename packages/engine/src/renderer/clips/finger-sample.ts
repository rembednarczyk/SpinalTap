import { BODY_CLIPS } from "./body-clips.generated";
import { FINGER_CLIPS } from "./finger-clips.generated";
import { fingersAt } from "./finger-table";
import { LEG_CLIPS } from "./leg-clips.generated";

/**
 * The fingers of the clips (G-2017), found by a clip's own rows (a body clip's arms, a leg clip's
 * legs), so a clip made from another in the code (`{ ...clip, hips }`) keeps its hands.
 */
const ROWS = new Map<readonly number[], readonly number[]>();
for (const [name, row] of Object.entries(FINGER_CLIPS.body)) ROWS.set(BODY_CLIPS[name as keyof typeof BODY_CLIPS].arms, row);
for (const [name, row] of Object.entries(FINGER_CLIPS.legs)) ROWS.set(LEG_CLIPS[name as keyof typeof LEG_CLIPS].legs, row);

/** Both hands' fingers at `x` frames of the clip whose arms (or, a leg clip's, legs) are `of`; undefined for one without. */
export const sampleFingers = (of: readonly number[], frames: number, x: number): readonly number[] | undefined => {
  const row = ROWS.get(of);
  return row && fingersAt(row, frames, x);
};
