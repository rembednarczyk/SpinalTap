import type { ActivityId, Vec3 } from "@seki/core";

/** A place where a resident stands and does something, facing `yaw`. */
export interface CrowdSpot {
  readonly chunk: string;
  readonly at: Vec3;
  readonly yaw: number;
  /** What it does there; it changes with the passers-by's routine slots. */
  readonly does: readonly [ActivityId, ...ActivityId[]];
  /** Under a roof: no umbrella. */
  readonly indoor?: true;
  /**
   * Spots of one group (a bench's seats, a kiosk's queue, ADR-0050): the standers of a chunk take
   * a group's spots one after another, so people sit and queue together.
   */
  readonly group?: string;
}

/**
 * Spots made on first use, by what is known of them before (ADR-0115 B3c6d1c): the chunk they are given to, or the point
 * a place by the walls, the furniture or the terrain was asked for (`anchor`), which reads nothing of the map. A spot
 * made by its anchor lies within the baked `RESIDENT_SPOT_SHIFT` of it along either axis, so a chunk takes the sources
 * whose anchor lies within that of its bounds and makes no other. Pattern: Virtual Proxy for Lazy Load (GoF; Fowler,
 * PoEAA), `make` kept only once it succeeds (`lazy`), over a broad phase by the anchors (Spatial Partition).
 */
export type SpotSource<T> = { readonly chunk: string; readonly make: () => readonly T[] } | { readonly anchor: { readonly x: number; readonly z: number }; readonly make: () => readonly T[] };

/** The spots of `sources` in `chunk` (of `bounds`), in the sources' order: a source given to another chunk or anchored past `shift` of the bounds is not made. */
export const spotsIn = <T extends { readonly chunk: string }>(
  sources: readonly SpotSource<T>[],
  chunk: string,
  bounds: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number } | undefined,
  shift: number,
): T[] =>
  sources
    .filter((s) =>
      "chunk" in s
        ? s.chunk === chunk
        : bounds !== undefined && s.anchor.x >= bounds.minX - shift && s.anchor.x <= bounds.maxX + shift && s.anchor.z >= bounds.minZ - shift && s.anchor.z <= bounds.maxZ + shift,
    )
    .flatMap((s) => s.make().filter((t) => t.chunk === chunk));
