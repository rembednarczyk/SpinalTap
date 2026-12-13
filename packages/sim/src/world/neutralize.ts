import { type Contract, M0_TARGET_TAG, contractKind, downFlag, hasFlag } from "@seki/core";
import type { Entity } from "./components";
import type { SimContext } from "./context";

/** The key of a contract's `i`-th target (`contractTemplates`). */
export const contractTargetKey = (contractId: string, i: number): string => `${contractId}-g${i}`;

/** Is `key` a mark of this elimination, one of the targets it is won by? */
const markOf = (c: Contract | null, key: string): boolean => {
  if (!c || contractKind(c) !== "eliminate") return false;
  for (let i = 0; i < c.targets; i++) if (contractTargetKey(c.id, i) === key) return true;
  return false;
};

/**
 * Knocked out, does this one count as neutralized (decision of 13.12): an elimination's mark or
 * M0's courier. Its `down:<key>` then wins the job as its death would, and nobody wakes it. The
 * other guards of a site, and everyone else, come round as before (ADR-0065).
 */
export const neutralizedByKnockout = (ctx: SimContext, e: Entity): e is Entity & { key: string } =>
  !!e.key && (e.tag === M0_TARGET_TAG || markOf(ctx.state.domain.contracts.active, e.key));

/** Held down as a neutralized target: knocked out for good, as if tied up; no finder wakes it. */
export const heldDown = (ctx: SimContext, e: Entity): boolean => !!e.key && hasFlag(ctx.state.domain.flags, downFlag(e.key));
