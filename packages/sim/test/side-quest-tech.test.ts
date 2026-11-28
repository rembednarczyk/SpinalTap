import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { type DomainEvents, EventBus, type QuestDefinition, createDomainState, hm, questStartFlag, setFlag, stackCount } from "@seki/core";
import { type Entity, type Interactable, type ScheduleDef, activityOf, planFor, scheduledPose } from "../src";
import { questSystemOf } from "../src/systems/quest-system";
import { scheduleSystem } from "../src/systems/schedule-system";
import type { SimContext } from "../src/world/context";

/**
 * The simulation's side of side quests (ADR-0108): the quest graph started by a conversation's
 * flag, a step ended by either of its ways paying items, and a daily plan by the flags.
 */

const SIDE: QuestDefinition = {
  id: "sq_fixture",
  title: "quest.sq_fixture.title",
  main: false,
  steps: [
    { id: "ask", objective: "quest.sq_fixture.ask", completeWhen: { type: "flag", flag: "sq_asked" }, rewards: [] },
    {
      id: "settle",
      objective: "quest.sq_fixture.settle",
      completeWhen: { type: "any", of: [{ type: "flag", flag: "sq_paid" }, { type: "flag", flag: "sq_fought" }] },
      rewards: [{ type: "items", items: [{ item: "bandage", qty: 2 }] }],
    },
  ],
};

/** The slice of a context the quest and schedule systems use. */
const context = () => {
  const bus = new EventBus<DomainEvents>();
  const events: { type: string; payload: unknown }[] = [];
  for (const type of ["QuestAdvanced", "QuestCompleted", "ItemAdded"] as const) bus.on(type, (payload) => events.push({ type, payload }));
  const ctx = { world: new World<Entity>(), state: { domain: createDomainState(), flagsDirty: false }, bus } as unknown as SimContext;
  return { ctx, events };
};

const raise = (ctx: SimContext, flag: string) => {
  ctx.state.domain = { ...ctx.state.domain, flags: setFlag(ctx.state.domain.flags, flag) };
  ctx.state.flagsDirty = true;
};

describe("a side quest in the simulation (ADR-0108)", () => {
  const system = questSystemOf([SIDE]);

  it("starts by the conversation's flag and reports its first step", () => {
    const { ctx, events } = context();
    raise(ctx, questStartFlag(SIDE.id));
    system.run(ctx);
    expect(ctx.state.domain.quests[SIDE.id]).toEqual({ status: "active", stepIndex: 0 });
    expect(events).toEqual([{ type: "QuestAdvanced", payload: { questId: SIDE.id, stepId: "ask", objective: "quest.sq_fixture.ask" } }]);
  });

  it("ends either way, and its reward puts the items in the bag", () => {
    for (const way of ["sq_paid", "sq_fought"]) {
      const { ctx, events } = context();
      for (const flag of [questStartFlag(SIDE.id), "sq_asked", way]) raise(ctx, flag);
      const before = stackCount(ctx.state.domain.inventory, "bandage");
      system.run(ctx);
      expect(ctx.state.domain.quests[SIDE.id], way).toEqual({ status: "completed" });
      expect(stackCount(ctx.state.domain.inventory, "bandage") - before, way).toBe(2);
      expect(events.map((e) => e.type)).toEqual(["QuestAdvanced", "QuestAdvanced", "ItemAdded", "QuestCompleted"]);
      expect(events[2]?.payload).toMatchObject({ defId: "bandage", qty: 2, source: "quest" });
    }
  });
});

const at = (x: number, z: number) => ({ x, y: 0, z });
const TALK: Interactable = { kind: "dialogue", dialogueId: "sq_keeper", prompt: "prompt.talk", radius: 2 };
const AFTER: Interactable = { ...TALK, dialogueId: "sq_keeper_after" };
/** A keeper by the stall all day; once `sq_moved` is up, by the gate with another conversation. */
const PLAN: ScheduleDef = {
  speed: 1.2,
  stops: [{ label: "stall", at: 0, path: [at(0, 0)], yaw: 0, activity: "sweep" }],
  variants: [{ when: { all: ["sq_moved"] }, plan: { speed: 1.2, stops: [{ label: "gate", at: hm(6), path: [at(10, 0)], yaw: 1, interaction: AFTER, activity: "smoke" }] } }],
};

describe("a daily plan by the flags (ADR-0108)", () => {
  it("picks the first variant whose condition holds, else its own", () => {
    expect(planFor(PLAN, [])).toBe(PLAN);
    expect(planFor(PLAN, ["sq_moved"])).toBe(PLAN.variants?.[0]?.plan);
    expect(scheduledPose(planFor(PLAN, ["sq_moved"]), { seconds: hm(12) * 60 }).position).toEqual(at(10, 0));
  });

  it("moves the character and changes its conversation once the flag is up", () => {
    const { ctx } = context();
    ctx.state.domain = { ...ctx.state.domain, clock: { seconds: hm(12) * 60 } };
    const keeper: Entity = { id: 1, key: "sq-keeper", position: at(0, 0), prevPosition: at(0, 0), yaw: 0, prevYaw: 0, pitch: 0, interactable: TALK, schedule: { def: PLAN, own: TALK, pose: null } };
    ctx.world.add(keeper);
    scheduleSystem.run(ctx);
    expect(keeper.schedule?.pose?.position).toEqual(at(0, 0));
    expect(keeper.interactable?.dialogueId).toBe("sq_keeper");
    expect(activityOf(keeper, ctx.state.domain.clock)).toBe("sweep");

    raise(ctx, "sq_moved");
    scheduleSystem.run(ctx);
    expect(keeper.schedule?.pose?.position).toEqual(at(10, 0));
    expect(keeper.interactable?.dialogueId).toBe("sq_keeper_after");
    keeper.position = at(10, 0);
    expect(activityOf(keeper, ctx.state.domain.clock)).toBe("smoke");
  });
});
