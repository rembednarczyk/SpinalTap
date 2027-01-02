import type { Transform } from "../../../../packages/core/src/index.ts";
import type { CharacterRig } from "../../../../packages/engine/src/renderer/character-rig.ts";
import { noteHit } from "../../../../packages/engine/src/renderer/clips/death-clips.ts";
import type { Go } from "./przejscia.ts";

/* Shot dead (ADR-0145 stage 5b) as the game has it, for the film (`--upadki`): from each side, in the head or the trunk, standing, walking and crouched. */

/** Where a hit lands on the simulation's hit boxes (`world/hitboxes.ts`): to the figure's right and ahead (m). */
const SIDES = { przod: [0, 0.13], tyl: [0, -0.13], prawo: [0.32, 0], lewo: [-0.32, 0] } as const;
const DOING = { stoi: {}, chod: { speed: 1.4 }, kucki: { crouch: 1 } } as const satisfies Readonly<Record<string, Partial<Transform>>>;

/** The hit, in the take's first picture: the same one that kills. */
const hit = (rig: CharacterRig, side: keyof typeof SIDES, head: boolean, crouched: boolean): void => {
  const { x, z } = rig.root.position;
  const [right, ahead] = SIDES[side];
  noteHit(rig, { x: x + right, y: head ? 1.65 : 1.2, z: z + ahead + (crouched ? 0.06 : 0) }, head);
};
const DEAD = { speed: 0, unconscious: true, dead: true } as const;

export const FALLING: readonly Go[] = (Object.keys(DOING) as (keyof typeof DOING)[]).flatMap((state) =>
  (Object.keys(SIDES) as (keyof typeof SIDES)[]).flatMap((side) =>
    [false, true].map((head): Go => ({
      name: `upadek-${state}-${side}-${head ? "glowa" : "tulow"}`,
      before: 2,
      seconds: 4,
      doing: (t, rig) => {
        if (rig && t > -1e-6 && rig.dying === null) hit(rig, side, head, state === "kucki");
        return t > -1e-6 ? DEAD : DOING[state];
      },
      source: () => null,
    })),
  ),
);
