import type { Entity } from "../world/components";
import type { SimContext, System } from "../world/context";
import { speedOn } from "../world/police-driver";
import { deserted } from "../world/police-seats";
import { SIREN_HEARD, paceOf, sirenOn, wailsAt } from "../world/police-siren";
import type { PoliceUnit } from "../world/police-unit";
import { CHASE_SECONDS, chaseGoal, chaseLacks, joinedUnits } from "../world/police-chase";
import { settleStops } from "./police-stop";
import { forwardSpeed } from "../world/vehicle/state";
import { worldTimeScale } from "./ability-system";
import { spotOf, stepBody } from "./police-unit-body";
import { flat, watched } from "./police-answer";
import { dispatch, release } from "./police-dispatch";
import { goesUnseen, stepStage } from "./police-stages";
import { afterHerCar } from "../world/police-pursuit";
import { stepPit } from "../world/police-pit";
import { stepApproach } from "../world/police-pit-approach";
import { stepBlock, turnAcross } from "../world/police-block";

/*
 * Tessen's patrol cars on calls (ADR-0116 §4, stage 5a): the order of a step's work. Who goes and how it gets back is the
 * dispatch's (`police-dispatch.ts`), a unit's body `police-unit-body.ts`'s, what it does in each stage `police-stages.ts`'s.
 * A call goes to the free patrol with the quickest way to it along the lane graph (A*, `police-lanes.ts`) if that way is `NEAR_UNIT` long at most; else the patrol of the nearest beat
 * comes in from a lane 120-260 m of driving short of the call, out of the player's sight. LOD of the
 * simulation (as the traffic's, ADR-0050, and a patrol's, G-1147): within `PATROL_RADIUS` of the player
 * the unit is a car with physics its driver drives (`police-driver.ts`); further off, or kept off a while
 * after it got stuck, it drives on along its way with no body, at its routes' speeds. It becomes a body
 * and stops being one only out of her sight, and goes back to the traffic only out of it. Stuck, it gives
 * up the body only after a while out of her sight (`UNSEEN_AFTER`), a hysteresis as open worlds keep a
 * car's physics a moment after it leaves the frame: at her first glance away it would vanish from before
 * her (G-1164). A body on its way it goes round first, as the traffic goes round her (`goRound`). Before the
 * vehicle system, which drives the cars by their controls. No randomness: the ties go to the lower beat, route and arc length.
 */

/** One step of a unit: off the street once unseen, its body come or gone with the player's distance (LOD), its siren, a new way after her, then its stage. */
const stepUnit = (ctx: SimContext, player: Entity | null, u: PoliceUnit, dt: number): void => {
  const here = spotOf(ctx, u);
  if (goesUnseen(u) && !watched(ctx, player, here)) return release(ctx, u);
  const speed = (): number => speedOn(u.path, u.along) * paceOf(u);
  const driving = !deserted(u) && (u.stage === "respond" || u.stage === "return");
  const body = stepBody(ctx, player, u, here, driving ? speed() : 0, dt);
  // Its siren on the way to the call (stage 5c): a wail now and then, where she hears it.
  if (body && player && sirenOn(u) && wailsAt(ctx.tick, u.id) && flat(body.position, player.position) <= SIREN_HEARD)
    ctx.bus.emit("PoliceSiren", { vehicleId: u.id, at: { ...body.position } });
  // To a road block on her way ahead at level 3 (stage 6g), else after her car (stage 6c): a new way to where she will be, from where it is.
  const block = stepBlock(ctx, u, here, (p) => watched(ctx, player, p));
  if (block === "set" || (block === null && afterHerCar(ctx, player, u, here, body ? Math.abs(forwardSpeed(body.car)) : speed()))) return;
  stepStage(ctx, { player, u, dt, here, body });
};

/**
 * The calls of the step answered, then every unit on one stepped in id order (ADR-0116 stage 5a).
 * Nothing to do (no call, nobody out): nothing read.
 */
export const policeCallSystem: System = {
  name: "police-calls",
  run(ctx) {
    const d = ctx.session.police;
    // Tessen hunting her: the level's number of cars to where she was last seen (stage 6b).
    const player = ctx.session.gameOver ? null : (ctx.world.with("player").first ?? null);
    // A stop for reckless driving (stage 8c2) she sat out, or ran from: before the hunt's count, which counts one she ran from.
    settleStops(ctx, player);
    const heat = ctx.state.domain.heat;
    const lacks = chaseLacks(d, heat, ctx.tick, ctx.dt, joinedUnits(ctx.state.domain.flags));
    if (d.calls.length === 0 && d.units.length === 0 && lacks === 0) return;
    // The hunt's to its goal, by the lane within the call's reach of her (`chaseGoal`), the board's ones first.
    const goal = lacks > 0 && heat.lastKnown ? chaseGoal(player?.position ?? null, heat.lastKnown) : null;
    for (const call of d.calls.splice(0)) dispatch(ctx, player, call);
    for (let i = 0; goal && heat.lastKnown && i < lacks; i++) dispatch(ctx, player, { at: { ...heat.lastKnown }, kind: "secure", seconds: CHASE_SECONDS }, goal);
    const dt = ctx.dt * worldTimeScale(ctx);
    for (const u of [...d.units].sort((a, b) => a.id - b.id)) {
      stepUnit(ctx, player, u, dt);
      // Level 3 after her car: its bumper into her rear corner (stage 6e), drawn up to it first (stage 6f).
      if (stepPit(ctx, u) === "free") stepApproach(ctx, u);
      // At its road block (stage 6g): its car turned across her lane.
      turnAcross(ctx, u);
    }
  },
};
