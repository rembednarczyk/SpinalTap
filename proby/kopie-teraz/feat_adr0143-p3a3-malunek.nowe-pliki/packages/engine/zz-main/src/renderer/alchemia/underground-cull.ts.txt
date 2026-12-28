import type { EntityId } from "@seki/core";
import { INTERIORS, lazy } from "@seki/sim";
import type { TransformNode, Vector3 } from "../../babylon";

/**
 * Alchemia's buried levels from afar (ADR-0074 stage 5e), as W-3's hall (`W3InteriorCull`): the
 * props in P-2's and the shelter's rooms that are meshes of their own (P-2's robots, the car lift's
 * platform and car, the shelter's devices) are drawn only while the eye is within `RANGE` of those
 * rooms. From Zielona they were drawn under the ground some 170 m off, in the building site's
 * scene's frame.
 */

const RANGE = 30;
/** Past a room's walls a prop still counts as in it; this far under its floor too (the lift's platform). */
const MARGIN = 0.25;
const BELOW = 0.5;

type Room = (typeof INTERIORS)[number]["rooms"][number];

/** Read off the interiors on first use (ADR-0115 B3c5c3b, W6): making them reads the terrain under the platforms. */
const rooms = lazy((): readonly Room[] => INTERIORS.filter((i) => i.id === "alchemia-p2" || i.id === "alchemia-p2-tunnel" || i.id === "alchemia-shelter").flatMap((i) => i.rooms));
const bounds = lazy(() => {
  const all = rooms();
  return {
    minX: Math.min(...all.map((r) => r.minX)),
    maxX: Math.max(...all.map((r) => r.maxX)),
    minY: Math.min(...all.map((r) => r.bottom)),
    maxY: Math.max(...all.map((r) => r.top)),
    minZ: Math.min(...all.map((r) => r.minZ)),
    maxZ: Math.max(...all.map((r) => r.maxZ)),
  };
});

/** Is a prop centred at `p` in a room of P-2 or the shelter? */
export const inAlchemiaUnderground = (p: { readonly x: number; readonly y: number; readonly z: number }): boolean =>
  rooms().some((r) => p.x > r.minX - MARGIN && p.x < r.maxX + MARGIN && p.z > r.minZ - MARGIN && p.z < r.maxZ + MARGIN && p.y > r.bottom - BELOW && p.y < r.top);

/** How far the eye is from the box round those rooms (0 inside it). */
export const alchemiaUndergroundDistance = (eye: { readonly x: number; readonly y: number; readonly z: number }): number => {
  const b = bounds();
  return Math.hypot(Math.max(b.minX - eye.x, 0, eye.x - b.maxX), Math.max(b.minY - eye.y, 0, eye.y - b.maxY), Math.max(b.minZ - eye.z, 0, eye.z - b.maxZ));
};

/** Shows and hides the buried levels' own meshes with the eye's distance. */
export class AlchemiaUndergroundCull {
  private readonly nodes = new Map<EntityId, TransformNode>();
  shown = false;

  /** A prop's root, kept if it stands down there; hidden at once when the eye is away. */
  track(id: EntityId, root: TransformNode, at: Vector3): void {
    if (!inAlchemiaUnderground(at)) return;
    this.nodes.set(id, root);
    root.setEnabled(this.shown);
  }

  untrack(id: EntityId): void {
    this.nodes.delete(id);
  }

  get size(): number {
    return this.nodes.size;
  }

  /** Judges the eye's distance again. */
  update(eye: Vector3): void {
    const near = alchemiaUndergroundDistance(eye) <= RANGE;
    if (near === this.shown) return;
    this.shown = near;
    for (const n of this.nodes.values()) n.setEnabled(near);
  }
}
