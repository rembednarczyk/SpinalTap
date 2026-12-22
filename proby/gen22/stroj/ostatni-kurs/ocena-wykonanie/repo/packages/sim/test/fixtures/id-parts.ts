import type { EntityId } from "@seki/core";
import { type ChunkDef, WORLD_CHUNKS, WORLD_DEVICES, WORLD_METRO } from "../../src";
import { IdAllocator } from "../../src/world/factory";
import { StreamCatalog } from "../../src/world/stream-catalog";

/** The ids of the street's solids (ADR-0050) and of the rooms' (ADR-0063) of a table of chunks. */
export interface IdParts {
  readonly street: ReadonlySet<EntityId>;
  readonly rooms: ReadonlySet<EntityId>;
}

const memo = new WeakMap<readonly ChunkDef[], IdParts>();

/**
 * Which ids of a table's chunks are their street's and which their rooms', as the stream catalog reserves
 * them. Since ADR-0115 commit 7 a map tile's chunk numbers its solids, characters, street and rooms one
 * after another from its tile's range, so the parts are no longer ranges of their own (`STREET_ID_BASE`,
 * `ROOM_ID_BASE`, which the chunks off the tiles keep). A tile's ids do not hang on the allocator, so a
 * catalog of its own gives the game's.
 */
export const idParts = (chunks: readonly ChunkDef[] = WORLD_CHUNKS): IdParts => {
  const known = memo.get(chunks);
  if (known) return known;
  const cat = new StreamCatalog(new IdAllocator(), chunks, WORLD_DEVICES, WORLD_METRO);
  const street = new Set<EntityId>();
  const rooms = new Set<EntityId>();
  for (const c of chunks) {
    // A chunk's keyless templates: its own solids, its street's, its rooms', then its metro's pieces.
    const ids = cat.propsOf(c.id).map((t) => t.id);
    const from = c.props.length;
    const to = from + (c.street ?? []).length;
    for (const id of ids.slice(from, to)) street.add(id);
    for (const id of ids.slice(to, to + (c.rooms ?? []).length)) rooms.add(id);
  }
  const parts = { street, rooms };
  memo.set(chunks, parts);
  return parts;
};
