import type { EntityId, FactionId } from "@seki/core";
import { keyHash } from "./key-hash";

/* Enforcers (ADR-0033): who sees through disguises. Kept free of world imports, so the factory can use it. */

/**
 * Does this enemy see through disguises? In a contract crew (keys `<contract>-g<n>`) the
 * Tessen shift boss is the first post (the office guard over the room) and every third Hebi
 * from the first is an enforcer. Anyone else: every third Hebi by its key (its id when it has
 * none), never a Tessen guard. Fixed by the key, so a loaded game marks the same people.
 */
export const isEnforcer = (key: string, id: EntityId, faction: FactionId): boolean => {
  if (faction !== "hebi" && faction !== "tessen") return false;
  const post = /-g(\d+)$/.exec(key);
  if (post) {
    const n = Number(post[1]);
    return faction === "tessen" ? n === 0 : n % 3 === 0;
  }
  return faction === "hebi" && keyHash(key || `#${id}`) % 3 === 0;
};
