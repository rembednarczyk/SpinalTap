import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { type DomainEvents, EventBus, type QuestDefinition, createDomainState, hm, questStartFlag, setFlag, stackCount } from "@seki/core";
import {
  type Entity,
  type Interactable,
  OUT_OF_SIGHT,
  OYAJI_HOURS,
  type ScheduleDef,
  YATAI_HOURS,
  activityOf,
  keeperServes,
  oyajiStallOpen,
  planFor,
  scheduledPose,
  yataiOpen,
} from "../src";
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

  it("moves the character and changes its conversation once the flag is up (no player in the world)", () => {
    const { ctx } = context();
    const keeper = keeperAt(ctx, PLAN);
    scheduleSystem.run(ctx);
    expect(keeper.schedule?.pose?.position).toEqual(at(0, 0));
    expect(keeper.interactable?.dialogueId).toBe("sq_keeper");
    expect(activityOf(keeper, ctx.state.domain.clock)).toBe("sweep");

    raise(ctx, "sq_moved");
    scheduleSystem.run(ctx);
    expect(keeper.schedule?.pose?.position).toEqual(at(10, 0));
    expect(keeper.position).toEqual(at(10, 0));
    expect(keeper.interactable?.dialogueId).toBe("sq_keeper_after");
    expect(activityOf(keeper, ctx.state.domain.clock)).toBe("smoke");
  });
});

/** A keeper on `plan` at noon, standing at its stall, and the player at (x, z). */
const keeperAt = (ctx: SimContext, plan: ScheduleDef): Entity => {
  ctx.state.domain = { ...ctx.state.domain, clock: { seconds: hm(12) * 60 } };
  const keeper: Entity = { id: 1, key: "sq-keeper", position: at(0, 0), prevPosition: at(0, 0), yaw: 0, prevYaw: 0, pitch: 0, interactable: TALK, schedule: { def: plan, own: TALK, pose: null } };
  ctx.world.add(keeper);
  return keeper;
};
const playerAt = (ctx: SimContext, x: number, z: number): Entity => ctx.world.add({ id: 99, player: true, position: at(x, z), prevPosition: at(x, z), yaw: 0, prevYaw: 0, pitch: 0 });

/** The same keeper whose variant sends her 200 m east, to the far gate. */
const FAR: ScheduleDef = { ...PLAN, variants: [{ when: { all: ["sq_moved"] }, plan: { speed: 1.2, stops: [{ label: "far gate", at: hm(6), path: [at(200, 0)], yaw: 1, interaction: AFTER }] } }] };

describe("a plan changed by the flags, out of the player's sight (ADR-0108, stage 1)", () => {
  it("keeps the old place and conversation while the player is near, then puts her at the new one at once", () => {
    const { ctx } = context();
    const keeper = keeperAt(ctx, PLAN);
    const player = playerAt(ctx, 2, 0);
    scheduleSystem.run(ctx);
    raise(ctx, "sq_moved");
    for (const x of [2, 40, OUT_OF_SIGHT - 1]) {
      player.position = at(x, 0);
      scheduleSystem.run(ctx);
      expect(keeper.schedule?.pose?.position, `player at ${x} m`).toEqual(at(0, 0));
      expect(keeper.interactable?.dialogueId, `player at ${x} m`).toBe("sq_keeper");
    }
    // Away beyond sight of both places: one step, and she stands at the gate without a walk there.
    player.position = at(-OUT_OF_SIGHT - 1, 0);
    scheduleSystem.run(ctx);
    expect(keeper.position).toEqual(at(10, 0));
    expect(keeper.prevPosition).toEqual(at(10, 0));
    expect(keeper.schedule?.pose).toMatchObject({ position: at(10, 0), arrived: true });
    expect(keeper.interactable?.dialogueId).toBe("sq_keeper_after");
  });

  it("does not put her where the player stands looking, though the old place is out of sight", () => {
    const { ctx } = context();
    const keeper = keeperAt(ctx, FAR);
    const player = playerAt(ctx, 180, 0);
    scheduleSystem.run(ctx);
    raise(ctx, "sq_moved");
    scheduleSystem.run(ctx);
    expect(keeper.position).toEqual(at(0, 0));
    expect(keeper.interactable?.dialogueId).toBe("sq_keeper");
    player.position = at(100, 0);
    scheduleSystem.run(ctx);
    expect(keeper.position).toEqual(at(200, 0));
    expect(keeper.interactable?.dialogueId).toBe("sq_keeper_after");
  });

  it("leaves an alerted character on her plan until she calms down", () => {
    const { ctx } = context();
    const keeper = keeperAt(ctx, PLAN);
    keeper.ai = { home: at(0, 0), aggroRange: 18, attackRange: 20, alerted: true, watch: { yaw: 0, phase: 0 } } as Entity["ai"];
    playerAt(ctx, 300, 0);
    scheduleSystem.run(ctx);
    raise(ctx, "sq_moved");
    scheduleSystem.run(ctx);
    expect(keeper.position).toEqual(at(0, 0));
    keeper.ai!.alerted = false;
    scheduleSystem.run(ctx);
    expect(keeper.position).toEqual(at(10, 0));
  });
});

describe("shop hours by the plan the flags pick (ADR-0108, stage 1)", () => {
  it("read the same as Oyaji's and Fumiko's hours on the game's plans, every minute of the day", () => {
    for (let m = 0; m < 24 * 60; m++) {
      const clock = { seconds: m * 60 };
      expect(oyajiStallOpen(clock, []), `Oyaji at minute ${m}`).toBe(m >= OYAJI_HOURS.open && m < OYAJI_HOURS.close);
      expect(yataiOpen(clock, []), `Fumiko at minute ${m}`).toBe(m >= YATAI_HOURS.open || m < YATAI_HOURS.close);
    }
  });

  it("follow a variant: a keeper whose talk a flag's plan replaces does not serve", () => {
    const closed: Interactable = { ...TALK, dialogueId: "sq_keeper_closed" };
    const shop: ScheduleDef = {
      speed: 1.2,
      stops: [{ label: "stall", at: 0, path: [at(0, 0)], yaw: 0 }],
      variants: [{ when: { all: ["sq_shut"] }, plan: { speed: 1.2, stops: [{ label: "shut", at: 0, path: [at(0, 0)], yaw: 0, interaction: closed }] } }],
    };
    const noon = { seconds: hm(12) * 60 };
    expect(keeperServes(shop, noon, [])).toBe(true);
    expect(keeperServes(shop, noon, ["sq_shut"])).toBe(false);
    expect(keeperServes(undefined, noon, [])).toBe(false);
    // In the world he keeps the plan he holds until out of sight: the shop goes by that one.
    expect(keeperServes(shop, noon, ["sq_shut"], shop)).toBe(true);
    expect(keeperServes(shop, noon, [], shop.variants?.[0]?.plan)).toBe(false);
  });
});
