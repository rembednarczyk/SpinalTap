import type { EntityId, Vec3 } from "@seki/core";
import { CROWD_CHUNKS } from "../content/crowd";
import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { type ResidentPlan, crowdCount, hidesFromRain, residentEntity, residentOf, standerActivity } from "../world/crowd";
import { slotOf } from "../world/passersby";
import { stepWeather } from "../world/step-weather";
import { inPlayerView } from "./crime-system";

/** Steps between looks at who may come or go (a look casts a ray per waiting resident). */
const LOOK_STEPS = 15;
/** Past this distance from the player a resident may come or go even in plain view (m). */
const UNSEEN_BEYOND = 55;

/** Would the player see someone come or go at `p`? Close, in front and in plain sight. */
const watched = (ctx: SimContext, player: Entity | null, p: Vec3): boolean =>
  player !== null && Math.hypot(p.x - player.position.x, p.z - player.position.z) < UNSEEN_BEYOND && inPlayerView(ctx, player, p);

interface Live {
  readonly entity: Entity;
  readonly plan: ResidentPlan;
  slot: number;
}

/** Is someone of a chunk's `cap` residents (ids by rank) in `live`? */
const peopledAfter = (live: ReadonlyMap<EntityId, Live>, cap: number, idOf: (i: number) => EntityId | null): boolean => {
  for (let i = 0; i < cap; i++) {
    const id = idOf(i);
    if (id !== null && live.has(id)) return true;
  }
  return false;
};

/**
 * The residents of the city (ADR-0041): keeps each resident chunk's crowd at the size the hour,
 * the district and the crowd density ask for. A chunk that streams in comes with its crowd; as
 * the hour changes people come and go, but never where the player is looking; in the rain those
 * out in the open without an umbrella go under a roof (ADR-0112 stage 3). Standers change
 * what they do with the passers-by's routine slots. Residents are never saved and use no shared
 * randomness: who each one is comes from the seed (world/crowd.ts).
 */
export const createCrowdSystem = (): System => {
  const live = new Map<EntityId, Live>();
  const resident = new Set<string>();
  /** The chunks with someone of theirs in `live` after their last pass. */
  const peopled = new Set<string>();
  let wait = 0;
  /** The rain at the last look (ADR-0112 stage 3): who of the open's crowd is under a roof. */
  let rain = 0;
  return {
    name: "crowd",
    run(ctx) {
      const cap = ctx.crowdCap;
      if (cap <= 0 && live.size === 0) return;
      const clock = ctx.state.domain.clock;
      const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
      wait -= 1;
      const look = wait <= 0;
      if (look) {
        wait = LOOK_STEPS;
        rain = stepWeather(ctx).rain;
      }
      const slot = slotOf(clock);
      ctx.streamer.chunks.forEach((chunk, order) => {
        const loaded = ctx.streamer.isLoaded(chunk.id);
        // Out of the stream and nobody of it in `live`, a chunk's pass only forgets it was in (so it comes back fresh, with
        // its crowd): its crowd is not asked for, so a chunk whose tile is not loaded is not read (ADR-0115 B3c6d1).
        if (!loaded && !peopled.has(chunk.id)) {
          resident.delete(chunk.id);
          return;
        }
        // A chunk out of the stream is peopled, so it had its crowd: its tile may have left with it (ADR-0115 B3c8b), not read.
        if (loaded && !CROWD_CHUNKS[chunk.id]) return;
        const fresh = loaded && !resident.has(chunk.id);
        if (loaded) resident.add(chunk.id);
        else resident.delete(chunk.id);
        const count = loaded ? crowdCount(chunk.id, cap, clock) : 0;
        for (let i = 0; i < cap; i++) {
          const id = ctx.streamer.entityIds.residentId(order, i);
          if (id === null) continue;
          let r = live.get(id);
          if (r && !ctx.world.has(r.entity)) {
            live.delete(id);
            r = undefined;
          }
          // Struck by a car (ADR-0118): a full character since, never made again this session.
          if (!loaded || ctx.session.runDown.has(id)) continue;
          const wanted = i < count;
          if (wanted && !r) {
            if (!fresh && !look) continue;
            const plan = residentOf(ctx.seed, chunk.id, i);
            if (!plan || hidesFromRain(plan, rain)) continue;
            const made = residentEntity(id, ctx.seed, plan, clock, (x, z) => ctx.streamer.ground.heightAt(x, z));
            if (!fresh && watched(ctx, player, made.position)) continue;
            live.set(id, { entity: ctx.world.add(made), plan, slot });
            ctx.streamer.streamedOut.delete(id);
          } else if (r && (!wanted || hidesFromRain(r.plan, rain))) {
            if (!look || watched(ctx, player, r.entity.position)) continue;
            ctx.world.remove(r.entity);
            live.delete(id);
            // Gone without a fall: the renderer takes it out as it does an unloaded chunk's.
            ctx.streamer.streamedOut.add(id);
          } else if (r && r.slot !== slot) {
            r.slot = slot;
            if (r.entity.passerby && !r.entity.passerby.lane) r.entity.passerby.activity = standerActivity(ctx.seed, r.plan, clock);
          }
        }
        if (peopledAfter(live, cap, (i) => ctx.streamer.entityIds.residentId(order, i))) peopled.add(chunk.id);
        else peopled.delete(chunk.id);
      });
    },
  };
};
