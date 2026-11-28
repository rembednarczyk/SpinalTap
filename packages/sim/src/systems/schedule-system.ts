import type { World } from "miniplex";
import type { Entity } from "../world/components";
import type { System } from "../world/context";
import { inCreationOrder } from "../world/ordering";
import { planInForce } from "../world/plan-swap";
import { planFor, scheduledInteraction, scheduledPose } from "../world/schedule";

/**
 * Daily plans: works out where each scheduled NPC should be at this step's time and what
 * talking to it means at this hour (e.g. a closed stall), by the plan the flags pick (ADR-0108);
 * a plan the flags changed takes over only out of the player's sight (`planInForce`, stage 1).
 * Moving there is left to the AI, which walks after the pose with the usual collisions. No
 * randomness; the plan held goes through a save (v54), a character woken with its chunk takes the flags' one.
 */
export const scheduleSystem: System = {
  name: "schedule",
  run(ctx) {
    const { clock, flags } = ctx.state.domain;
    const player = ctx.world.with("player").first?.position;
    for (const e of inCreationOrder(ctx.world.with("schedule"))) {
      const plan = planInForce(e, planFor(e.schedule.def, flags), clock, player);
      const pose = scheduledPose(plan, clock);
      e.schedule.plan = plan;
      e.schedule.pose = pose;
      setInteraction(ctx.world, e, scheduledInteraction(plan, pose.stop, e.schedule.own));
    }
  },
};

const setInteraction = (world: World<Entity>, e: Entity, next: Entity["interactable"] | null): void => {
  if ((e.interactable ?? null) === next) return;
  if (next === null) world.removeComponent(e, "interactable");
  else if (e.interactable) e.interactable = next;
  else world.addComponent(e, "interactable", next);
};
