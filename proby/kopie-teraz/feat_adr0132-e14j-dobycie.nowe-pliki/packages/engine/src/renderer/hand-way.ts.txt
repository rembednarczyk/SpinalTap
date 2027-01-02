import type { CharacterRig } from "./character-rig";

/** What a hand on its way to a weapon tells the rest of the figure (ADR-0132 E14j). */
export interface HandWay {
  /** The weapon in hand goes back to its place for another to come out (`draw-reach.ts`). */
  putsAway?: boolean;
  /** The hand is on its way to a weapon or back (`draw-reach.ts`): "back" from one a ladder cut short, the weapon in it until it hangs again. */
  reaching?: "way" | "back" | undefined;
}
const ways = new WeakMap<CharacterRig, HandWay>();

/** Of this figure; of one whose hand has gone for nothing yet, an empty one. */
export const handWay = (rig: CharacterRig): HandWay => {
  const way = ways.get(rig) ?? {};
  ways.set(rig, way);
  return way;
};
