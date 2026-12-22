import { BARRIER_MATERIALS, BARRIER_THICKNESS, type BarrierKind, type BarrierMaterial } from "./barriers";
import type { StreetPropKind } from "./city-geo";

/**
 * A street lamp on a low wall's crown (G-1122, the user's decision of 5.12): where a lamp of the
 * map falls on the line of a low wall (a flight's balustrade, a retaining wall, a garden wall), the
 * wall runs on unbroken and the lamp stands on its crown, on the balustrade's pier, its post shorter
 * by the wall's height, so its light hangs as high over the pavement as a lamp's on the ground. As by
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

/**
 * The masonry a lamp stands on: walls and retaining walls up to `LOW_WALL` high. Not the city walls,
 * however low, nor a ruin's foundations (the sim's `lampHostWall`): in Lublin the lamps stand beside
 * the relics, never on them (the curator's review of #1408).
 */
export const LAMP_HOSTS: ReadonlySet<BarrierKind> = new Set(["wall", "retaining-wall"]);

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
 * The pier a lamp stands on on a crown, as a balustrade's pier under its lantern: the wall itself
 * widened from the ground up, `face` out of each of its faces, its cap `cap` thick and `capFace`
 * out of the faces (m), the lamp's post straight out of the cap, its own pedestal left off (one
 * base, not two). In the wall's material. Its top stands `top` over the crown at the lamp's foot,
 * higher where the wall's crown under it climbs (a slope, a step where two stretches meet): `clear`
 * over the highest crown under it, in `step`s, as a pier rises over the rails either side of it.
 * The drawing (`prop-lamp-mount.ts`) and the solid (`lublin/furniture.ts`) take the same pier.
 */
export const LAMP_PIER = { top: 0.2, clear: 0.1, step: 0.05, cap: 0.05, face: 0.04, capFace: 0.05 } as const;

/** The half side of a lamp's pier on a wall of `host` kind (m): its cap's, the widest of it. */
export const lampPierHalf = (host: BarrierKind): number => BARRIER_THICKNESS[host] / 2 + LAMP_PIER.capFace;

/**
 * A lamp's variant is its 16-bit seed; bits 16-19 hold the crown it stands on, in decimetres over
 * the ground at its foot (0 on the ground), bit 20 the wall's kind (`PIER_HOSTS`), bits 21-23 its
 * material (`BARRIER_MATERIALS`), which its pier is built of, bits 24-26 how many `LAMP_PIER.step`s
 * its pier's top stands over `LAMP_PIER.top`.
 */
export const LAMP_SEEDS = 65536;
const MOUNT_BIT = LAMP_SEEDS;
const MOUNT_STEPS = 15;
const PIER_HOSTS: readonly BarrierKind[] = ["wall", "retaining-wall"];
const HOST_BIT = 16 * MOUNT_BIT;
const MATERIAL_BIT = 2 * HOST_BIT;
const TOP_BIT = 8 * MATERIAL_BIT;
const TOP_STEPS = 7;

/** How high over the ground at its point a lamp's foot stands on a wall's crown (m), 0 on the ground. */
export const lampMount = (variant: number): number => (Math.floor(variant / MOUNT_BIT) % (MOUNT_STEPS + 1)) / 10;

/** The pier of a lamp on a crown: the wall it is part of (its kind and material) and its top over the lamp's foot (m). */
export interface LampPier {
  readonly host: BarrierKind;
  readonly material: BarrierMaterial;
  readonly top: number;
}

/** The pier a lamp on a crown stands on, as its variant holds it. */
export const lampPier = (variant: number): LampPier => ({
  host: PIER_HOSTS[Math.floor(variant / HOST_BIT) % 2]!,
  material: BARRIER_MATERIALS[Math.floor(variant / MATERIAL_BIT) % 8] ?? "plain",
  top: Math.round((LAMP_PIER.top + LAMP_PIER.step * (Math.floor(variant / TOP_BIT) % (TOP_STEPS + 1))) * 100) / 100,
});

/** A pier's top over the lamp's foot (m) clearing the highest crown under it, `highest` metres over the foot: in whole steps, at most 0.55 m. */
export const pierTop = (highest: number): number => {
  const steps = Math.ceil((highest + LAMP_PIER.clear - LAMP_PIER.top) / LAMP_PIER.step - 1e-6);
  return Math.round((LAMP_PIER.top + LAMP_PIER.step * Math.max(0, Math.min(TOP_STEPS, steps))) * 100) / 100;
};

/** A lamp's variant on a crown `height` metres over the ground at its point, rounded to the decimetre, on its `pier`. */
export const withLampMount = (variant: number, height: number, pier: LampPier = { host: "wall", material: "plain", top: LAMP_PIER.top }): number =>
  (variant % MOUNT_BIT) +
  MOUNT_BIT * Math.max(0, Math.min(MOUNT_STEPS, Math.round(height * 10))) +
  HOST_BIT * Math.max(0, PIER_HOSTS.indexOf(pier.host)) +
  MATERIAL_BIT * Math.max(0, BARRIER_MATERIALS.indexOf(pier.material)) +
  TOP_BIT * Math.max(0, Math.min(TOP_STEPS, Math.round((pier.top - LAMP_PIER.top) / LAMP_PIER.step)));
