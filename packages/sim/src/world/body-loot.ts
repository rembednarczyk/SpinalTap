import { type LootContainer, type LootState, bestLootRarity, releaseFromBody } from "@seki/core";
import type { Entity } from "./components";
import type { SimContext } from "./context";
import { lootExpiry } from "./domain-ops";

/** How far a body moves (on her shoulder) before its loot's place follows it, metres on the ground. */
const FOLLOW_STEP = 0.5;
/** How far it comes down (killed in the air, G-2195) before its loot's place does, metres: the loot is where the body lies. */
const FOLLOW_DOWN = 0.1;

/** The loot still in a dead body (ADR-0119 §5, E3 part 2), null when there is none or it is emptied. */
export const lootInBody = (ctx: SimContext, body: Entity): LootContainer | null => {
  if (!body.key || !body.downed?.dead) return null;
  return ctx.state.domain.loot.containers.find((c) => c.body === body.key && c.lines.length > 0) ?? null;
};

/** Reports a release: the bags pushed out past the limit, and the new bag dropped. */
const report = (ctx: SimContext, evicted: readonly LootContainer[], released: readonly LootContainer[]): void => {
  for (const old of evicted) ctx.bus.emit("LootExpired", { containerKey: old.key });
  for (const c of released) ctx.bus.emit("LootDropped", { containerKey: c.key, at: c.position, best: bestLootRarity(c.lines) });
};

/**
 * A body put into a hiding place (ADR-0119 E3, the user 13.12): its loot falls out at `at`, by the
 * hiding place, as a bag of the usual 300 s, as one of a body cleared away. Nothing is lost.
 */
export const dropBodyLoot = (ctx: SimContext, body: Entity, at: Entity["position"]): void => {
  const c = lootInBody(ctx, body);
  if (!c) return;
  const r = releaseFromBody(ctx.state.domain.loot, c.key, at, ctx.streamer.chunkIdAt(at), lootExpiry(ctx));
  ctx.state.domain = { ...ctx.state.domain, loot: r.loot };
  report(ctx, r.evicted, r.released ? [r.released] : []);
};

const moved = (loot: LootState, c: LootContainer, at: Entity["position"], chunk: string): LootState => ({
  ...loot,
  containers: loot.containers.map((x) => (x === c ? { ...x, position: { x: at.x, y: at.y, z: at.z }, chunk } : x)),
});

/**
 * The loot in bodies goes with them (ADR-0119 §5, E3 part 2). A body carried off takes its loot's
 * place along (saved with it), and put into a hiding place it lets it fall (`dropBodyLoot`); a body asleep with its chunk (an older save's) keeps it. A body gone
 * from the world by any way (cleared away, its chunk asleep, ADR-0119 §3) leaves its loot where it
 * last lay as a bag of the usual 300 s, among the bags' 12: the takeaway bag of the user's rule 3
 * (6.12, `style: "takeaway"`, E3 part 4). One searched empty is gone already and leaves nothing.
 */
export const followBodyLoot = (ctx: SimContext): void => {
  const start = ctx.state.domain.loot;
  const inBodies = start.containers.filter((c) => c.body !== undefined);
  if (inBodies.length === 0) return;
  const bodies = new Map<string, Entity>();
  for (const e of ctx.world.with("downed")) if (e.key && e.downed.dead) bodies.set(e.key, e);
  let asleep: Set<string> | null = null;
  let loot = start;
  const evicted: LootContainer[] = [];
  const released: LootContainer[] = [];
  for (const c of inBodies) {
    const b = bodies.get(c.body!);
    if (b) {
      if (Math.hypot(b.position.x - c.position.x, b.position.z - c.position.z) > FOLLOW_STEP || Math.abs(b.position.y - c.position.y) > FOLLOW_DOWN) loot = moved(loot, c, b.position, ctx.streamer.chunkIdAt(b.position));
      continue;
    }
    asleep ??= new Set(ctx.streamer.dormantSnapshots().flatMap((s) => (s.downed?.dead ? [s.key] : [])));
    if (asleep.has(c.body!)) continue;
    const r = releaseFromBody(loot, c.key, c.position, c.chunk, lootExpiry(ctx), true);
    loot = r.loot;
    evicted.push(...r.evicted);
    if (r.released) released.push(r.released);
  }
  if (loot === start) return;
  ctx.state.domain = { ...ctx.state.domain, loot };
  report(ctx, evicted, released);
};
