import { SCENERY_NEAR_RADIUS, SCENERY_NEAR_UNLOAD_RADIUS, type Vec3 } from "@seki/core";
import { type SceneryCatalog, WORLD_SCENERY_CATALOG } from "@seki/sim";
import { type RoomEmitter, roomEmittersOf } from "./room-sound-map";

/** The rooms' emitters round a place (the listener's): the same array while the chunks round it stay the same. */
export type EmittersAt = (at: Vec3) => readonly RoomEmitter[];

/**
 * The rooms' emitters per chunk (ADR-0115 C1): those of the chunks in the scenery's near ring round the listener,
 * with its hysteresis (ADR-0115 point 1), each chunk's found once from its views of the near ring (the furniture and
 * the rooms' detail come in it), and the rest of the city not read. A room's things are heard within 16 m at most
 * and the soundscape is built within 18 m of one, far inside the ring, so the mix is the one of the whole city.
 * Pattern: Spatial Partition (Nystrom, "Game Programming Patterns") over the scenery's chunks, with the listener as
 * the streaming source (World Partition, Unreal) instead of the player the renderer's rings follow.
 */
export const chunkEmitters = (catalog: SceneryCatalog = WORLD_SCENERY_CATALOG): EmittersAt => {
  const byChunk = new Map<string, readonly RoomEmitter[]>();
  let inRing: ReadonlySet<string> = new Set();
  let emitters: readonly RoomEmitter[] = [];
  return (at) => {
    const chunks = catalog.chunks();
    const want = new Set<string>();
    for (const c of chunks) {
      const b = c.bounds;
      const d = Math.hypot(Math.max(b.minX - at.x, 0, at.x - b.maxX), Math.max(b.minZ - at.z, 0, at.z - b.maxZ));
      if (d <= (inRing.has(c.id) ? SCENERY_NEAR_UNLOAD_RADIUS : SCENERY_NEAR_RADIUS)) want.add(c.id);
    }
    if (want.size === inRing.size && [...want].every((c) => inRing.has(c))) return emitters;
    inRing = want;
    // In the table's order, whatever order the chunks came in.
    emitters = chunks.flatMap((c) => {
      if (!want.has(c.id)) return [];
      let mine = byChunk.get(c.id);
      if (!mine) byChunk.set(c.id, (mine = roomEmittersOf(catalog.itemsOf(c.id, "near"))));
      return mine;
    });
    return emitters;
  };
};
