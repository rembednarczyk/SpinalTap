import type { BarrierKind } from "./barriers";
import type { StreetPropKind } from "./city-geo";

/**
 * A street lamp on a low wall's crown (G-1122, the user's decision of 5.12): where a lamp of the
 * map falls on the line of a low wall (a flight's balustrade, a retaining wall, a garden wall), the
 * wall runs on unbroken and the lamp stands on its crown, on a plinth, its post shorter by the
 * wall's height, so its light hangs as high over the pavement as a lamp's on the ground. As by
 * the castle's steps in Lublin, where the lanterns stand on the balustrade's piers.
 *
 * Pattern: "attach to host" of the level editors' placement (a prop snapped onto the surface or the
 * socket of the object under it, as Unreal's surface snapping or a prefab's socket): the lamp is
 * moved onto the wall's axis and takes the wall's crown for its foot. Where we differ: the host is
 * found by the rule that used to cut the wall at the lamp (the lamp's foot within the furniture's
 * room of the wall's face), and the lamp keeps its own model, cut down by the wall's height, as the
 * street lighting's standards keep the light point's height (PN-EN 13201: the lighting class fixes
 * the mounting height over the lit surface, not over the pole's foot).
 */

/** The masonry a lamp stands on: walls, retaining walls and the city walls up to `LOW_WALL` high. */
export const LAMP_HOSTS: ReadonlySet<BarrierKind> = new Set(["wall", "retaining-wall", "city-wall"]);

/**
 * The highest wall a lamp stands on (m): a balustrade's or a parapet's height (1.1 m by the
 * building code, WT 2002 §298) with a margin. The map's masonry of 5.12 is either at most 1.0 m
 * (the default murek and retaining wall, 1.9 km; the ruins' foundations of 0.5 m) or 1.4 m and
 * more (a terrace's wall, a yard's, the city walls; 0.7 km), which a lamp stands beside, not on.
 */
export const LOW_WALL = 1.2;

/** The lamps standing on their own post; a wall lantern hangs on a facade. */
export const STANDING_LAMPS: ReadonlySet<StreetPropKind> = new Set(["lamp-pastoral", "lamp-candelabra", "lamp-modern-pole", "lamp-road", "lamp-park"]);

/**
 * The plinth a lamp stands on on a crown: its height over the crown (m), as a balustrade's pier
 * stands over its rail, and the half side of its cap per kind (m), its lamp's foot and a margin
 * round it, at least a retaining wall's cap. The drawing (`prop-lamp-mount.ts`) and the solid
 * (`lublin/furniture.ts`) take the same plinth.
 */
export const LAMP_PLINTH = 0.3;
export const LAMP_PLINTH_HALF: Readonly<Record<string, number>> = {
  "lamp-pastoral": 0.32,
  "lamp-candelabra": 0.39,
  "lamp-modern-pole": 0.28,
  "lamp-road": 0.28,
  "lamp-park": 0.28,
};

/** A lamp's variant is its 16-bit seed; bits 16-19 hold the crown it stands on, in decimetres over the ground at its foot (0 on the ground). */
const MOUNT_BIT = 65536;
const MOUNT_STEPS = 15;

/** How high over the ground at its point a lamp's foot stands on a wall's crown (m), 0 on the ground. */
export const lampMount = (variant: number): number => (Math.floor(variant / MOUNT_BIT) % (MOUNT_STEPS + 1)) / 10;

/** A lamp's variant on a crown `height` metres over the ground at its point, rounded to the decimetre. */
export const withLampMount = (variant: number, height: number): number =>
  (variant % MOUNT_BIT) + MOUNT_BIT * Math.max(0, Math.min(MOUNT_STEPS, Math.round(height * 10)));
