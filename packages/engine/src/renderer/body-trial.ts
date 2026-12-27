import { letClothGive } from "../npr/cloth-dent";

/**
 * The trial of the torso and the free arms from the gait's own clips (G-2110), set by the address (`?tulow=klip`, or
 * `?tulow=ugin` where the clothes give way under the arm too) before anything is drawn; nothing in the game sets it.
 */
export type BodyTrial = "klip" | "ugin";

/** The figures of the trial: Seki, Hana and Kurosawa. */
const FILES = /(^|\/)(seki|mori|kurosawa)\.vrm(\?|$)/;

let trial: BodyTrial | null = null;
/** Before the renderer is made: the clothes give way in the shaders as they are compiled. */
export const setBodyTrial = (to: BodyTrial | null): void => {
  trial = to;
  if (to === "ugin") letClothGive();
};
/** The trial a figure of the file takes part in. */
export const bodyTrialOf = (url: string): BodyTrial | null => (FILES.test(url) ? trial : null);
