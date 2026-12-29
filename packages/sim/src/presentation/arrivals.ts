import type { EntityId, Vec3 } from "@seki/core";
import type { Entity } from "../world/components";

/** Characters built in one picture: each is a rig, a model and its clothes, some 10 to 40 ms on a slow processor (G-2249). */
export const ARRIVALS_A_PICTURE = 1;
/** Metres from the player within which a character is there at once: past it the streets' chunks bring theirs in, 50 m off and more. */
export const ARRIVALS_NEAR = 40;
/** Metres the player moves between two pictures only by a jump (a trip, a teleport), never at the wheel: then all are there at once. */
export const ARRIVALS_JUMP = 30;

const NOBODY: ReadonlySet<EntityId> = new Set();

/** A character costly to build: not one drawn as one of the crowd from afar (`StandIns`), nor the player. */
const costly = (e: Entity): boolean => (e.view?.kind === "npc" || e.view?.kind === "enemy") && !e.standIn && !e.player;

/**
 * Who of the characters that came into the streets waits for a later picture (G-2249): a chunk brought up to fifteen, all
 * built in one frame of 150 to 300 ms. The nearest comes first, one a picture; none waits near the player, in a fight, in
 * the first picture of a game or a load, or after a jump (the metro, a teleport). Pattern: time-sliced spawning of the
 * open-world games. Presentation only: the simulation has them all, and counts pictures, so it needs no clock.
 */
export class Arrivals {
  /** The player in the last picture; null before the first and while off the street on a ride. */
  private at: { readonly x: number; readonly z: number } | null = null;

  /** The ids of `entities` not `drawn` yet that this picture goes without, with the player at `at`. */
  waiting(entities: Iterable<Entity>, at: Vec3 | null, drawn: (id: EntityId) => boolean): ReadonlySet<EntityId> {
    const was = this.at;
    this.at = at && { x: at.x, z: at.z };
    if (!at || !was || Math.hypot(at.x - was.x, at.z - was.z) > ARRIVALS_JUMP) return NOBODY;
    let room = ARRIVALS_A_PICTURE;
    const far: { readonly id: EntityId; readonly d: number }[] = [];
    for (const e of entities) {
      if (!costly(e) || drawn(e.id)) continue;
      const d = Math.hypot(e.position.x - at.x, e.position.z - at.z);
      if (d <= ARRIVALS_NEAR || e.ai?.alerted || e.combatant?.engaged) room--;
      else far.push({ id: e.id, d });
    }
    if (far.length <= Math.max(0, room)) return NOBODY;
    far.sort((a, b) => a.d - b.d || a.id - b.id);
    return new Set(far.slice(Math.max(0, room)).map(({ id }) => id));
  }

  /** The next picture is the first of a game. */
  clear(): void {
    this.at = null;
  }
}
