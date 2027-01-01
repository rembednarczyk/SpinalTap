import { SCENERY_NEAR_RADIUS, SCENERY_NEAR_UNLOAD_RADIUS, type Vec3 } from "@seki/core";
import { worldChunkHeld } from "@seki/sim/lublin";

/** A chunk as the ring sees it: its id and its bounds. */
interface Bounded {
  readonly id: string;
  readonly bounds: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
}

/**
 * The chunks in the scenery's near ring round a place (the listener's), with the ring's hysteresis (ADR-0115 point 1):
 * a chunk comes in within `SCENERY_NEAR_RADIUS` of its bounds and goes past `SCENERY_NEAR_UNLOAD_RADIUS`. Gives the
 * chunks in, or null while they are the ones it gave last, so the caller puts its list together only when they change.
 * A chunk whose map tile is not in stays out till it comes (G-2166): behind the title the listener may stand by one, and
 * reading it there stopped every frame after.
 * Pattern: Spatial Partition (Nystrom, "Game Programming Patterns") over the chunks, the listener as the streaming source
 * (World Partition, Unreal).
 */
export const nearRing = (): ((at: Vec3, chunks: readonly Bounded[]) => ReadonlySet<string> | null) => {
  let inRing: ReadonlySet<string> | null = null;
  return (at, chunks) => {
    const want = new Set<string>();
    for (const c of chunks) {
      const b = c.bounds;
      const d = Math.hypot(Math.max(b.minX - at.x, 0, at.x - b.maxX), Math.max(b.minZ - at.z, 0, at.z - b.maxZ));
      if (d <= (inRing?.has(c.id) ? SCENERY_NEAR_UNLOAD_RADIUS : SCENERY_NEAR_RADIUS) && worldChunkHeld(c.id)) want.add(c.id);
    }
    if (inRing && want.size === inRing.size && [...want].every((c) => inRing?.has(c))) return null;
    return (inRing = want);
  };
};
