import { type EntityId, type EventBus, type DomainEvents, type Vec3, GAME_SECONDS_PER_REAL_SECOND } from "@seki/core";
import { TRAFFIC_RANGE } from "../content/traffic";
import { type TrafficTime, trafficStep } from "./traffic-clock";
import { drive } from "./traffic-drive";
import { comeAndGo } from "./traffic-spawn";
import { flat } from "./traffic-ways";
import type { Vehicle } from "./traffic-yield";
import type { System } from "../world/context";
import { worldTimeScale } from "./ability-system";

/** Steps between looks at which vehicles come and go (a look may cast a ray per vehicle): reckoning, no driver's rule. */
const LOOK_STEPS = 10;

/**
 * The street's traffic (ADR-0050): keeps the vehicles of the lanes round the player at the
 * number the hour and the density ask for (Tessen's patrols at every density, G-1147), drives
 * each along its lane towards where its
 * timetable says it should be, stops it before anyone in its way and behind the vehicle ahead,
 * sounds the horn at the player and goes round them, and frightens it with a shot. Vehicles
 * come and go out of the player's sight; they are never saved and use no shared randomness.
 */
export const createTrafficSystem = (): System => {
  const live = new Map<EntityId, Vehicle>();
  const shots: Vec3[] = [];
  let bus: EventBus<DomainEvents> | null = null;
  let wait = 0;
  let last: Vec3 | null = null;
  let behind = 0;
  return {
    name: "traffic",
    run(ctx) {
      const range = TRAFFIC_RANGE[ctx.traffic];
      if (ctx.bus !== bus) {
        bus = ctx.bus;
        bus.on("Disturbance", (d) => {
          if (d.kind === "gunshot") shots.push(d.at);
        });
      }
      for (const [id, e] of live) if (!ctx.world.has(e)) live.delete(id);
      const step = trafficStep(behind, ctx.dt, worldTimeScale(ctx));
      behind = step.behind;
      const time: TrafficTime = { clock: { seconds: ctx.state.domain.clock.seconds - behind * GAME_SECONDS_PER_REAL_SECOND }, dt: step.dt, slowed: step.slowed };
      const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
      const focus = player?.position ?? null;
      // A new game, a load, a metro ride or a teleport: the street fills at once.
      const fresh = focus !== null && (last === null || flat(focus, last) > 40);
      last = focus;
      wait -= 1;
      if (wait <= 0 || fresh) {
        wait = LOOK_STEPS;
        comeAndGo(ctx, live, player, range.radius, fresh, time.clock);
      }
      const near = shots.splice(0);
      for (const v of [...live.values()].sort((a, b) => a.id - b.id)) drive(ctx, live, v, player, near, time);
    },
  };
};
