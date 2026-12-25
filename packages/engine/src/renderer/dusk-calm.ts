import { MEMORIAL_CLEAR, type RemembrancePlace, remembranceOff, remembrancePlacesNear } from "@seki/sim";
import { DUSK_LOOK } from "../npr/dusk-look";

/** The eye moves this far before the places round it are looked up again (m). */
const STRIDE = 2;
/** The lamps by a place of remembrance come to rest over this many metres of the eye's way (m). */
const EASE = 20;

/** Every failing lamp the eye can see burn unevenly stands off a place of remembrance's zone from this distance on (m). */
export const CALM_FROM = DUSK_LOOK.flicker.gone[1] + MEMORIAL_CLEAR + STRIDE;

/** How still the failing lamps of the dusk look burn for an eye at (x, z): 1 while one by a place of remembrance could be seen to flicker, 0 well off. */
export const calmAt = (x: number, z: number, places: readonly RemembrancePlace[]): number => {
  const off = Math.min(Infinity, ...places.map((p) => remembranceOff({ x, z }, p)));
  return Math.max(0, Math.min(1, (CALM_FROM + EASE - off) / EASE));
};

/** `calmAt` for the camera, worked out anew every couple of metres. */
export class DuskCalm {
  private x = Infinity;
  private z = Infinity;
  private calm = 1;

  at(x: number, z: number): number {
    if (Math.hypot(x - this.x, z - this.z) < STRIDE) return this.calm;
    this.x = x;
    this.z = z;
    this.calm = calmAt(x, z, remembrancePlacesNear({ minX: x, maxX: x, minZ: z, maxZ: z }, CALM_FROM + EASE));
    return this.calm;
  }
}
