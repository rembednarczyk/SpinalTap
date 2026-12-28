import { type TransformNode, Vector3 } from "../src/babylon";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import { ROLES, type armScene, worldOf } from "./arm-scene";
import { GAME } from "./finger-measure";

type ArmScene = ReturnType<typeof armScene>;
type Dressed = Awaited<ReturnType<ArmScene["dressed"]>>;

/** Who the `arm-clip*` tests look at: the passers-by come from the same files as the cast. */
export const WHO = ["seki", ...Object.keys(GAME.cast!), ...ROLES];
export const [WALK, RUN, SPRINT] = [1.4, 3.5, 5.5];
/** Each gait and its stride in frames of 1/30 s. */
export const STRIDES = [[WALK, 34], [RUN, 22], [SPRINT, 20]] as const;
export const FRAME = 1 / 60;

export const unarmed = async (scene: ArmScene, who: string): Promise<Dressed> => {
  const d = await scene.dressed(who);
  setWeaponDrawn(d.rig, false, true);
  return d;
};

/** Where a bone is in its figure's own axes. */
export const inRig = (d: Dressed, n: TransformNode): Vector3 => Vector3.TransformCoordinates(worldOf(n), d.rig.root.getWorldMatrix().clone().invert());
