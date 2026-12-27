import { describe, expect, it } from "vitest";
import { type Contract, type DomainState, EMPTY_INPUT, type EntityId, type InputFrame, SECONDS_PER_HOUR, contractChargesKey, contractItemKey } from "@seki/core";
import { type Entity, type SimContext, type Simulation, cinemaShowKey, metroStation, stageShow } from "../src";
import { interactionSystem } from "../src/systems/interaction-system";
import { threaten } from "../src/systems/combat-system";
import { takeCharges } from "../src/systems/sabotage-loud";
import { EXIT_CAR_PROMPT } from "../src/world/vehicle/car-seat";
import { SEARCH_PROMPT } from "../src/world/bodies";
import { STAND_PROMPT, buyTicket, standUp } from "../src/world/cinema-seat";
import { CONTRACT_HOOKS } from "../src/content/contract-hooks";
import { readHookTerminal } from "../src/world/hook-tracker";
import { metroSystem, travelMetro } from "../src/world/metro-ride";
import { helpPasserBy } from "../src/world/micro-events";
import { tipArtist } from "../src/world/stage-tips";
import { endDialogue } from "../src/world/story-commands";
import { runEncounters } from "../src/world/street-scenes";
import { besideHer, corpse, gangerAt, plac } from "./corpse-scenes";
import { carAt, collect, streetSim } from "./helpers";
import { enterKanal } from "./micro-scenes";

/**
 * What every place of the simulation that writes the focus and the conversation (`focusId`, `focusPrompt`,
 * `dialogueActive`, `talkingTo`) leaves in all four, and what it tells the HUD (refactor H9). The places differ,
 * and the differences are written down here as they are, not as they should be. Each is called by itself, with
 * values nobody else sets in the four beforehand, so a field left alone shows.
 */

type Four = Pick<SimContext["session"], "dialogueActive" | "focusId" | "focusPrompt" | "talkingTo">;
const FOCUS = { focusId: -11 as EntityId, focusPrompt: "test.before" } as const;
const NO_FOCUS = { focusId: null, focusPrompt: null } as const;
/** Nobody is talking; a partner no play leaves behind: whether it is cleared shows. */
const QUIET: Four = { ...FOCUS, dialogueActive: false, talkingTo: -22 };
/** A conversation under way, with a focus no play leaves in one: whether it is cleared shows. */
const TALK: Four = { ...FOCUS, dialogueActive: true, talkingTo: -22 };
/** What the HUD hears when the prompt is taken away. */
const CLEARED = [{ targetId: null, prompt: null }];

const ctxOf = (sim: Simulation, input: Partial<InputFrame> = {}): SimContext =>
  (sim as unknown as { context(i: InputFrame): SimContext }).context({ ...EMPTY_INPUT, ...input });

const patch = (ctx: SimContext, change: Partial<DomainState>): void => {
  ctx.state.domain = { ...ctx.state.domain, ...change };
};

/** Runs `event` from `before` and gives the four fields after it with the focus events it sent. */
const after = (sim: Simulation, before: Four, event: () => void): Four & { heard: unknown[] } => {
  const heard = collect<unknown>(sim, "InteractionFocusChanged");
  Object.assign(sim.session, before);
  event();
  const { dialogueActive, focusId, focusPrompt, talkingTo } = sim.session;
  return { dialogueActive, focusId, focusPrompt, talkingTo, heard };
};

const job = (kind: Contract["kind"], extra: Partial<Contract> = {}): DomainState["contracts"] => ({
  active: { id: "c4", kind, siteId: "tessen_office", targets: 0, reward: 1, status: "active", ...extra } as Contract,
  completed: 2,
});

/** The first hour from now on at which `on` holds, set on the clock. */
const atHour = (ctx: SimContext, on: (clock: DomainState["clock"]) => boolean): void => {
  for (let h = 0; h < 24 * 14; h++) {
    const clock = { seconds: h * SECONDS_PER_HOUR };
    if (!on(clock)) continue;
    patch(ctx, { clock });
    return;
  }
  throw new Error("no such hour in two weeks");
};

/** A thing put into the world `dz` metres north of her, with `parts` on it. */
const put = (sim: Simulation, dz: number, parts: Partial<Entity>): Entity => {
  const position = besideHer(sim, 0, dz);
  return sim.world.add({ id: 990_001, position, prevPosition: position, yaw: 0, prevYaw: 0, pitch: 0, ...parts });
};

/** The street with nothing in reach but `thing`, 1 m north of her. */
const beside = (interactable: NonNullable<Entity["interactable"]>, key?: string): { sim: Simulation; thing: Entity } => {
  const sim = streetSim({ seed: 5 });
  for (const e of [...sim.world.with("interactable")]) sim.world.remove(e);
  return { sim, thing: put(sim, 1, { interactable, ...(key ? { key } : {}) }) };
};

describe("focus and conversation after each event of the simulation (H9)", () => {
  it("the interaction system names what is in reach and leaves the partner of the last talk alone", () => {
    const { sim, thing } = beside({ kind: "dialogue", dialogueId: "d", prompt: "test.talk", radius: 2 });
    expect(after(sim, QUIET, () => interactionSystem.run(ctxOf(sim)))).toEqual({
      dialogueActive: false, focusId: thing.id, focusPrompt: "test.talk", talkingTo: -22, heard: [{ targetId: thing.id, prompt: "test.talk" }],
    });
    // The same again says nothing twice; the prompt changing under the same focus does.
    const same = { ...QUIET, focusId: thing.id, focusPrompt: "test.talk" };
    expect(after(sim, same, () => interactionSystem.run(ctxOf(sim))).heard).toEqual([]);
    expect(after(sim, { ...same, focusPrompt: "test.closed" }, () => interactionSystem.run(ctxOf(sim)))).toMatchObject({ focusPrompt: "test.talk", heard: [{ targetId: thing.id, prompt: "test.talk" }] });
    // In a conversation it touches nothing.
    expect(after(sim, TALK, () => interactionSystem.run(ctxOf(sim)))).toEqual({ ...TALK, heard: [] });
    // Out of reach: nothing in focus.
    sim.world.remove(thing);
    expect(after(sim, QUIET, () => interactionSystem.run(ctxOf(sim)))).toEqual({ ...QUIET, ...NO_FOCUS, heard: CLEARED });
  });

  it("the key on somebody opens the talk with them and clears the focus", () => {
    const { sim, thing } = beside({ kind: "dialogue", dialogueId: "d", prompt: "test.talk", radius: 2 });
    expect(after(sim, { ...QUIET, focusId: thing.id, focusPrompt: "test.talk" }, () => interactionSystem.run(ctxOf(sim, { interact: true })))).toEqual({
      dialogueActive: true, ...NO_FOCUS, talkingTo: thing.id, heard: CLEARED,
    });
  });

  it("the key on the job's crate clears the focus only", () => {
    const { sim, thing } = beside({ kind: "pickup", dialogueId: "", prompt: "test.take", radius: 2 }, contractItemKey("c4"));
    const ctx = ctxOf(sim, { interact: true });
    patch(ctx, { contracts: job("retrieve") });
    expect(after(sim, QUIET, () => interactionSystem.run(ctx))).toEqual({ ...QUIET, ...NO_FOCUS, heard: [{ targetId: thing.id, prompt: "test.take" }, ...CLEARED] });
    expect(sim.domain.contracts.active?.status).toBe("cleared");
  });

  it("searching a body opens a talk with the body as the partner", () => {
    const sim = plac();
    sim.step();
    const g = gangerAt(sim, 4300, besideHer(sim, 0, 2), 80);
    g.health = { ...g.health!, current: 0 };
    g.lastHitBy = sim.player()!.id;
    sim.step();
    const body = corpse(sim, g.id)!;
    const find = (input: Partial<InputFrame>) => () => {
      sim.session.bodyTarget = { id: body.id, distance: 0 };
      interactionSystem.run(ctxOf(sim, input));
    };
    expect(after(sim, QUIET, find({}))).toEqual({ ...QUIET, focusId: body.id, focusPrompt: SEARCH_PROMPT, heard: [{ targetId: body.id, prompt: SEARCH_PROMPT }] });
    expect(after(sim, { ...QUIET, focusId: body.id, focusPrompt: SEARCH_PROMPT }, find({ interact: true }))).toEqual({
      dialogueActive: true, ...NO_FOCUS, talkingTo: body.id, heard: CLEARED,
    });
  });

  it("at the wheel the focus is her car while she can get out, nothing while she cannot", () => {
    const sim = streetSim({ seed: 5 });
    const at = besideHer(sim, 0, 3);
    const car = put(sim, 3, { car: carAt(sim, "sedan", at.x, at.z, 0) });
    sim.session.driving = car.id;
    expect(after(sim, QUIET, () => interactionSystem.run(ctxOf(sim)))).toEqual({
      ...QUIET, focusId: car.id, focusPrompt: EXIT_CAR_PROMPT, heard: [{ targetId: car.id, prompt: EXIT_CAR_PROMPT }],
    });
    sim.session.driving = -1;
    expect(after(sim, QUIET, () => interactionSystem.run(ctxOf(sim)))).toEqual({ ...QUIET, ...NO_FOCUS, heard: CLEARED });
  });

  it("the cinema: sitting down and standing up clear the focus; seated, the prompt stands with no target", () => {
    const sim = streetSim({ seed: 5 });
    const ctx = ctxOf(sim);
    atHour(ctx, (clock) => cinemaShowKey(ctx.seed, clock) !== null);
    patch(ctx, { wallet: { eddies: 500 } });
    const player = sim.player()!;
    expect(after(sim, QUIET, () => buyTicket(ctx, player))).toEqual({ ...QUIET, ...NO_FOCUS, heard: CLEARED });
    expect(player.activity).toBe("sit");
    expect(after(sim, QUIET, () => interactionSystem.run(ctx))).toEqual({ ...QUIET, focusId: null, focusPrompt: STAND_PROMPT, heard: [{ targetId: null, prompt: STAND_PROMPT }] });
    expect(after(sim, QUIET, () => standUp(ctx, player))).toEqual({ ...QUIET, ...NO_FOCUS, heard: CLEARED });
  });

  it("a tip and a hand to a passer-by clear the focus only", () => {
    const sim = streetSim({ seed: 5 });
    const ctx = ctxOf(sim);
    atHour(ctx, (clock) => stageShow(ctx.seed, clock) !== null);
    patch(ctx, { wallet: { eddies: 500 } });
    const busker = put(sim, 1, { passerby: { chunk: "x", index: 0 } as Entity["passerby"] & object });
    expect(after(sim, QUIET, () => tipArtist(ctx, busker))).toEqual({ ...QUIET, ...NO_FOCUS, heard: CLEARED });

    const aid = enterKanal("aid").sim;
    const victim = [...aid.world].find((e) => e.id === aid.session.street2.micro!.victim)!;
    expect(after(aid, QUIET, () => helpPasserBy(ctxOf(aid), victim))).toEqual({ ...QUIET, ...NO_FOCUS, heard: CLEARED });
  });

  it("the armoury's case used up clears the focus when it was the one in focus, and only then", () => {
    for (const focused of [true, false]) {
      const sim = streetSim({ seed: 5 });
      const ctx = ctxOf(sim);
      patch(ctx, { contracts: job("sabotage") });
      const box = put(sim, 1, { key: contractChargesKey("c4") });
      const before: Four = focused ? { ...QUIET, focusId: box.id } : QUIET;
      expect(after(sim, before, () => takeCharges(ctx, box))).toEqual(focused ? { ...QUIET, ...NO_FOCUS, heard: CLEARED } : { ...QUIET, heard: [] });
      expect(sim.world.has(box)).toBe(false);
    }
  });

  it("a street encounter and a hook's mail open the talk without naming a partner: the last one stays", () => {
    const sim = streetSim({ seed: 5 });
    const ctx = ctxOf(sim);
    patch(ctx, { flags: ["met_fixer"], heat: { ...sim.domain.heat, level: 0 } });
    const at = sim.player()!.position;
    const def = { id: "test_scene", knot: "k", district: "shinsekai", fromHour: 0, toHour: 24, once: true, at: { x: at.x, z: at.z }, radius: 3 } as const;
    expect(after(sim, QUIET, () => runEncounters(ctx, sim.player()!, def.district, [def]))).toEqual({ dialogueActive: true, ...NO_FOCUS, talkingTo: -22, heard: CLEARED });

    const mail = CONTRACT_HOOKS.find((h) => h.id === "hook_infiltrate_1")!;
    const terminal = put(sim, 0, { interactable: { kind: "read", dialogueId: mail.knot, prompt: "p", radius: 1 } });
    patch(ctx, { contracts: job("infiltrate") });
    expect(after(sim, QUIET, () => readHookTerminal(ctx, terminal))).toEqual({ dialogueActive: true, ...NO_FOCUS, talkingTo: -22, heard: CLEARED });
  });

  it("the end of a dialogue forgets the partner and leaves the focus alone, telling the HUD nothing", () => {
    const sim = streetSim({ seed: 5 });
    expect(after(sim, TALK, () => endDialogue(ctxOf(sim)))).toEqual({ ...FOCUS, dialogueActive: false, talkingTo: null, heard: [] });
  });

  it("violence ends the talk as its dialogue does: the partner forgotten (G-1980), the focus left alone", () => {
    const sim = streetSim({ seed: 5 });
    const cut = collect<unknown>(sim, "DialogueInterrupted");
    expect(after(sim, TALK, () => threaten(ctxOf(sim), "gunfire", 7))).toEqual({ ...TALK, dialogueActive: false, talkingTo: null, heard: [] });
    expect(cut).toEqual([{ reason: "gunfire", sourceId: 7 }]);
  });

  it("a ticket for the metro ends the talk and clears the focus; a ride found under way clears the focus only, without a word", () => {
    const sim = streetSim({ seed: 5 });
    const ctx = ctxOf(sim);
    const from = metroStation("shinsekai");
    patch(ctx, { wallet: { eddies: 500 }, heat: { ...sim.domain.heat, level: 0 } });
    const player = sim.player()!;
    player.position = { ...from.entrances[0].ticket };
    expect(after(sim, TALK, () => travelMetro(ctx, { type: "travel-metro", to: "kanal" }))).toEqual({ dialogueActive: false, ...NO_FOCUS, talkingTo: null, heard: CLEARED });
    expect(sim.domain.metro.ride).not.toBeNull();
    // As after a load mid-ride: the player built anew, back in the world.
    sim.world.add(player);
    expect(after(sim, TALK, () => metroSystem.run(ctx))).toEqual({ ...TALK, ...NO_FOCUS, heard: [] });
    expect(sim.session.passenger).toBe(player);
  });
});
