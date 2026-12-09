import type { EntityId } from "@seki/core";
import type { Entity } from "./components";
import type { SimContext } from "./context";

/**
 * The interim cap on corpses (ADR-0119 §3, stage E1): every death leaves a body (`death-system`),
 * and until stage E2 removes them by distance, chunk and fight, no more than this many lie at once,
 * in the world and asleep with their chunks together. The same number as the bags' cap
 * (`MAX_LOOT_CONTAINERS`) and ADR-0075 §5's bodies: no new number comes in.
 */
export const CORPSE_CAP_INTERIM = 12;

/**
 * A corpse in the queue: when it died (`death.tick`, 0 for one of an older save, ADR-0119 §4),
 * its id for a tie (the older first) and how it leaves: from the world, or forgotten asleep.
 */
interface Queued {
  readonly tick: number;
  readonly id: EntityId;
  readonly key: string;
  readonly world: Entity | null;
}

/**
 * The corpses the cap counts: dead (`downed.dead`), not on her shoulder and not in a hiding place
 * (the exceptions of stage E5 come in there too), in the world and asleep.
 */
const queue = (ctx: SimContext): Queued[] => {
  const out: Queued[] = [];
  for (const e of ctx.world.with("downed")) {
    const d = e.downed;
    if (!d.dead || d.carried || d.hidden) continue;
    out.push({ tick: d.death?.tick ?? 0, id: e.id, key: e.key ?? "", world: e });
  }
  const flags = ctx.state.domain.flags;
  for (const s of ctx.streamer.dormantSnapshots()) {
    const d = s.downed;
    if (!d?.dead || d.carried || d.hidden) continue;
    out.push({ tick: d.death?.tick ?? 0, id: ctx.streamer.entityIds.idOf(s.key, flags) ?? Number.MAX_SAFE_INTEGER, key: s.key, world: null });
  }
  return out;
};

/**
 * Keeps at most `CORPSE_CAP_INTERIM` corpses (ADR-0119 §3, E1), called by the death system once
 * its new corpses lie: past the cap the oldest go first by `death.tick`, the older id on a tie,
 * at once and in sight or not (E2 waits for them to be out of sight). One in the world leaves it;
 * one asleep is forgotten (`sleepers.forget`). Its `dead:<key>` stays, so it does not come back.
 *
 * The pattern is an Object Pool that, full, evicts the oldest (Nystrom, "Game Programming
 * Patterns", "Object Pool"), FIFO by the tick of death, as `addContainer` does with bags. Unlike
 * that pool it reclaims no memory: it is a budget of entities, the ECS makes and drops them.
 */
export const capCorpses = (ctx: SimContext): void => {
  const all = queue(ctx);
  if (all.length <= CORPSE_CAP_INTERIM) return;
  all.sort((a, b) => a.tick - b.tick || a.id - b.id || a.key.localeCompare(b.key));
  for (const c of all.slice(0, all.length - CORPSE_CAP_INTERIM)) {
    if (c.world) ctx.world.remove(c.world);
    else ctx.streamer.sleepers.forget(c.key);
  }
};
