import type { World } from "miniplex";
import type { Entity } from "../world/components";
import type { System } from "../world/context";
import { inCreationOrder } from "../world/ordering";
import { planFor, scheduledInteraction, scheduledPose } from "../world/schedule";

/**
 * Daily plans: works out where each scheduled NPC should be at this step's time and what
 * talking to it means at this hour (e.g. a closed stall), by the plan the flags pick (ADR-0108).
 * Moving there is left to the AI, which walks after the pose with the usual collisions. No
 * randomness, no hidden state.
 */
export const scheduleSystem: System = {
  name: "schedule",
  run(ctx) {
    const { clock, flags } = ctx.state.domain;
    for (const e of inCreationOrder(ctx.world.with("schedule"))) {
      const plan = planFor(e.schedule.def, flags);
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
