import { CORPSE_FAR, CORPSE_IN_VIEW_SECONDS, CORPSE_LOCAL, CORPSE_LOCAL_RADIUS, CORPSE_SEEN_MAX, type EntityId, type Vec3 } from "@seki/core";
import type { Entity } from "./components";
import type { SimContext } from "./context";

/**
 * A corpse in the queue: when it died (`death.tick`, 0 for one of an older save, ADR-0119 §4),
 * its id for a tie (the older first) and how it leaves: from the world, or forgotten asleep
 * (one of a save from before stage E2, when corpses still slept with their chunks).
 */
interface Queued {
  readonly tick: number;
  readonly id: EntityId;
  readonly key: string;
  readonly world: Entity | null;
}

/**
 * The corpses the rules count: dead (`downed.dead`), not on her shoulder, not in a hiding place and
 * not of the story (ADR-0119 E5: `keepCorpse`, asleep known by its key), in the world and asleep,
 * the oldest first.
 */
const queue = (ctx: SimContext): Queued[] => {
  const out: Queued[] = [];
  for (const e of ctx.world.with("downed")) {
    const d = e.downed;
    if (!d.dead || d.carried || d.hidden || e.keepCorpse) continue;
    out.push({ tick: d.death?.tick ?? 0, id: e.id, key: e.key ?? "", world: e });
  }
  const flags = ctx.state.domain.flags;
  const sleepers = ctx.streamer.sleepers;
  for (const s of ctx.streamer.dormantSnapshots()) {
    const d = s.downed;
    if (!d?.dead || d.carried || d.hidden || sleepers.keepsCorpse(s.key)) continue;
    out.push({ tick: d.death?.tick ?? 0, id: ctx.streamer.entityIds.idOf(s.key, flags) ?? Number.MAX_SAFE_INTEGER, key: s.key, world: null });
  }
  return out.sort((a, b) => a.tick - b.tick || a.id - b.id || a.key.localeCompare(b.key));
};

/** What the rules ask of the scene: where she is (null without her) and whether she sees a point (`inPlayerView`). */
export interface CorpseSight {
  readonly player: Vec3 | null;
  readonly sees: (p: Vec3) => boolean;
}

const flat = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * One step of clearing (ADR-0119 §3, E2): the corpses gone this step, and whether each is in
 * sight, asked once a step and only of those the rules weigh (a ray each).
 */
class Clearing {
  readonly gone = new Set<Queued>();
  private readonly seen = new Map<Queued, boolean>();

  constructor(
    private readonly ctx: SimContext,
    private readonly sight: CorpseSight,
  ) {}

  /** In sight: one in the world she sees; one asleep never is. */
  inSight(c: Queued): boolean {
    if (!c.world || !this.sight.player) return false;
    let s = this.seen.get(c);
    if (s === undefined) {
      s = this.sight.sees(c.world.position);
      this.seen.set(c, s);
    }
    return s;
  }

  drop(c: Queued): void {
    this.gone.add(c);
    if (c.world) this.ctx.world.remove(c.world);
    else this.ctx.streamer.sleepers.forget(c.key);
  }

  /**
   * Keeps at most `limit` of `group` (the oldest first): past it the oldest out of sight goes; with
   * every one in sight, the oldest goes once the limit has been over for `CORPSE_IN_VIEW_SECONDS`.
   * No timer is kept (nor saved): with n over the limit k, the limit has been over at least since
   * the (k+1)-th oldest died, as no corpse comes back.
   */
  evict(group: readonly Queued[], limit: number): void {
    let left = group.filter((c) => !this.gone.has(c));
    const wait = Math.round(CORPSE_IN_VIEW_SECONDS / this.ctx.dt);
    while (left.length > limit) {
      const out = left.find((c) => !this.inSight(c)) ?? (this.ctx.tick - left[limit]!.tick >= wait ? left[0] : undefined);
      if (!out) return;
      this.drop(out);
      left = left.filter((c) => c !== out);
    }
  }
}

/**
 * Clears corpses away (ADR-0119 §3, stage E2), every step, by the rules in their order: far from
 * her (`CORPSE_FAR`) and out of sight, or past `CORPSE_SEEN_MAX`; at most `CORPSE_LOCAL` within
 * `CORPSE_LOCAL_RADIUS` of each; at most `pool` in the world. Past a limit the oldest out of sight
 * goes; in sight only after a minute over it. One in the world leaves it (the renderer lets it sink,
 * ADR-0119 §4); one asleep is forgotten. Its `dead:<key>` stays, so it does not come back.
 *
 * The pattern is an Object Pool that, full, evicts the oldest (Nystrom, "Game Programming
 * Patterns", "Object Pool"), FIFO by the tick of death, as `addContainer` does with bags; unlike
 * it, only one out of sight, and it reclaims no memory: it is a budget of entities.
 */
export const clearCorpses = (ctx: SimContext, sight: CorpseSight, pool: number): void => {
  const all = queue(ctx);
  if (all.length === 0) return;
  const step = new Clearing(ctx, sight);
  const her = sight.player;
  if (her) {
    for (const c of all) {
      if (!c.world) continue;
      const d = flat(c.world.position, her);
      if (d > CORPSE_FAR && (d > CORPSE_SEEN_MAX || !step.inSight(c))) step.drop(c);
    }
  }
  const lying = all.filter((c) => c.world && !step.gone.has(c));
  for (const c of lying) {
    if (step.gone.has(c)) continue;
    const at = c.world!.position;
    const round = lying.filter((o) => !step.gone.has(o) && flat(o.world!.position, at) <= CORPSE_LOCAL_RADIUS);
    if (round.length > CORPSE_LOCAL) step.evict(round, CORPSE_LOCAL);
  }
  step.evict(all, pool);
};
