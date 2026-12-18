import type { EntityId } from "@seki/core";
import { CARRY_DROP_TIME } from "../world/activity-types";
import type { Entity } from "../world/components";
import type { System } from "../world/context";
import { passerbyEntity, passerbyStop } from "../world/passersby";
import { stageStop } from "../content/ck-stage";
import { syncStageTip } from "../world/stage-tips";
import { syncCinemaTicket } from "../world/cinema-seat";

/**
 * Background passers-by (ADR-0040): keeps each resident chunk's few passers-by in the world
 * and points them at the spot of their routine's current slot. Streaming takes them out with
 * their chunk (they carry it), and they come back on their routine when it loads again. They
 * are never saved: a loaded game puts them at their spots for its clock. Uses no shared
 * randomness: each routine has a stream derived from the seed.
 */
export const createPasserbySystem = (): System => {
  const live = new Map<EntityId, Entity>();
  return {
    name: "passersby",
    run(ctx) {
      const clock = ctx.state.domain.clock;
      for (const [chunk, ids] of ctx.streamer.passerbyIds) {
        const resident = ctx.streamer.isLoaded(chunk);
        ids.forEach((id, index) => {
          let e = live.get(id);
          if (e && !ctx.world.has(e)) {
            live.delete(id);
            e = undefined;
          }
          // Struck by a car (ADR-0118): a full character since, never made again this session.
          if (!resident || ctx.session.runDown.has(id)) return;
          const stop = passerbyStop(ctx.seed, chunk, index, ids.length, clock);
          if (!stop) return;
          if (!e) {
            e = ctx.world.add(passerbyEntity(id, chunk, index, stop));
            live.set(id, e);
            ctx.streamer.streamedOut.delete(id);
            return;
          }
          const p = e.passerby;
          // The square before Centrum Kultury (ADR-0111): a busker at its place takes tips, the projectionist sells tickets.
          const role = stageStop(ctx.seed, chunk, index, clock);
          syncStageTip(ctx, e, role);
          syncCinemaTicket(ctx, e, role);
          if (!p || p.goal === stop.spot.at) return;
          p.goal = stop.spot.at;
          p.yaw = stop.spot.yaw;
          p.activity = stop.activity;
          // A load to carry there (ADR-0128), held to the spot and a moment more; none on a leg without one.
          if (stop.carry) p.carry = { activity: stop.carry, drop: CARRY_DROP_TIME };
          else delete p.carry;
          if (stop.spot.seat) p.seat = stop.spot.seat;
          else delete p.seat;
          p.waypoint = null;
          p.repath = 0;
        });
      }
    },
  };
};
