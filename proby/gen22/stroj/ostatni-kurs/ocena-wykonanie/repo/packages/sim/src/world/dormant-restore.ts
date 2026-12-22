import { type EntitySnapshot, type Vec3, takenFlag } from "@seki/core";
import type { World } from "miniplex";
import { isPresent } from "../content/builders";
import type { DeviceDef } from "../content/devices";
import { type ChunkDef, WORLD_CHUNKS, WORLD_DEVICES } from "../content/world-map";
import type { Entity } from "./components";
import { applyEntitySnapshot, isDead } from "./factory";
import { restoreDowned } from "./bodies";
import { type ActorSpawner, type StreamState, revived } from "./actor-spawner";
import type { StreamCatalog, Template } from "./stream-catalog";

export interface RestoreParts {
  readonly state: StreamState;
  readonly catalog: StreamCatalog;
  readonly spawner: ActorSpawner;
  readonly chunkIdAt: (p: Vec3) => string;
  /** Keys of the people of a cleared site (G-195). */
  readonly cleared: ReadonlySet<string>;
}

/** A replaced job's person (G-178): saved only while in the world, so back in it. */
const restoreFormer = (world: World<Entity>, flags: readonly string[], s: EntitySnapshot, t: Template, spawner: ActorSpawner): void => {
  if (isDead(flags, s.key) && !s.downed?.dead) return;
  const e = world.add(revived(spawner.build(t), s));
  if (s.downed) restoreDowned(world, e, s.downed);
};

/** A saved body that is in the world at once (ADR-0065): carried, or lying in a resident chunk. */
const bodyHere = (s: EntitySnapshot, parts: RestoreParts): boolean =>
  !!s.downed && (s.downed.carried || parts.state.resident.has(parts.chunkIdAt(s.position)));

/**
 * An AI saved in the world while its chunk slept: marked so (G-188), or, in a save from before
 * the mark, after the player.
 */
const pinnedIn = (s: EntitySnapshot): boolean => s.away !== undefined || s.alerted || !!s.lastKnown;

/** Re-applies saved entity state: live entities directly, the rest as pinned or dormant. */
export const restoreEntities = (world: World<Entity>, flags: readonly string[], saved: readonly EntitySnapshot[], parts: RestoreParts): void => {
  const { state, catalog, spawner } = parts;
  const live = new Map<string, Entity>();
  for (const e of world) if (e.key) live.set(e.key, e);
  for (const s of saved) {
    const e = live.get(s.key);
    if (e) {
      applyEntitySnapshot(e, s);
      if (s.downed) restoreDowned(world, e, s.downed);
      if (s.rising !== undefined) {
        if (e.rising !== undefined) e.rising = s.rising;
        else world.addComponent(e, "rising", s.rising);
      }
      // In the world already: as a component, so the effects' query sees it (G-882).
      if (s.hackFx) {
        if (e.hackFx) Object.assign(e.hackFx, s.hackFx);
        else world.addComponent(e, "hackFx", { ...s.hackFx });
      }
      continue;
    }
    const former = catalog.formerOf(s.key);
    // A cleared site's sleeper (G-195) in a save from before sites were cleared: gone with his chunk.
    // One marked pinned (G-188) was in the world, wherever he stands: he comes back to it.
    if (former && parts.cleared.has(s.key) && !pinnedIn(s) && !bodyHere(s, parts) && !state.resident.has(former.chunk)) continue;
    if (former) {
      restoreFormer(world, flags, s, former, spawner);
      continue;
    }
    const t = catalog.placeOf(s.key, flags);
    // The dead do not come back, but for a body left lying (ADR-0065).
    if (!t || (isDead(flags, s.key) && !s.downed?.dead) || flags.includes(takenFlag(s.key)) || !isPresent(t.when, flags)) continue;
    if (pinnedIn(s) || bodyHere(s, parts)) {
      // It was chasing (or looking for) the player when the save was made, or was in the world
      // still while its chunk slept: pinned, alive outside its chunk. A body on her shoulder, or
      // lying in a resident chunk, is there too.
      const pinned = world.add(revived(spawner.build(t), s));
      if (s.downed) restoreDowned(world, pinned, s.downed);
    } else {
      state.dormant.set(s.key, s);
      state.streamedOut.add(t.id);
    }
  }
};

/**
 * The chunks restoring these saved entities may count (ADR-0115 B3c6d3): every chunk with a place of one of their keys,
 * a character's in each of its conditions and a device's, in the table's order. A sleeper comes back by its key's
 * template (`placeOf`), which counts its chunk; with only the map's tiles round the player in, a load brings their
 * tiles in first. Read from the chunks' characters, which the index holds for a chunk whose tile is not in.
 */
export const savedChunks = (saved: readonly EntitySnapshot[], chunks: readonly ChunkDef[] = WORLD_CHUNKS, devices: readonly DeviceDef[] = WORLD_DEVICES): string[] => {
  const keys = new Set(saved.map((s) => s.key));
  const out = new Set(devices.filter((d) => keys.has(d.key)).map((d) => d.chunk));
  return chunks.filter((c) => out.has(c.id) || c.actors.some((a) => keys.has(a.spawn.key))).map((c) => c.id);
};
