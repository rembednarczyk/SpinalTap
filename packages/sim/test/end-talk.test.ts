import { describe, expect, it } from "vitest";
import { type DialogueInterruptReason, EMPTY_INPUT, type EntityId, type InputFrame } from "@seki/core";
import { type SimContext, Simulation } from "../src";
import { endTalk } from "../src/world/end-talk";
import { collect } from "./helpers";

/** A talk cut short, with its reason (ADR-0136 stage 3, taken out of `threaten`): the conversation over, the app told, no threat noted. */

const PARTNER = -22 as EntityId;

const cut = (reason: DialogueInterruptReason, { talking = true, gameOver = false } = {}) => {
  const sim = Simulation.create({ seed: 5 });
  const told = collect<unknown>(sim, "DialogueInterrupted");
  Object.assign(sim.session, { dialogueActive: talking, talkingTo: PARTNER, focusId: null, focusPrompt: "test.before", gameOver });
  const threat = sim.session.lastThreat;
  endTalk((sim as unknown as { context(i: InputFrame): SimContext }).context(EMPTY_INPUT), reason, 7);
  const { dialogueActive, talkingTo, focusPrompt, lastThreat } = sim.session;
  expect({ talkingTo, focusPrompt, lastThreat }, "left alone").toEqual({ talkingTo: PARTNER, focusPrompt: "test.before", lastThreat: threat });
  return { dialogueActive, told };
};

describe("endTalk", () => {
  it("ends the conversation and tells the app why, once", () => {
    for (const reason of ["damage", "gunfire", "struck"] as const) {
      expect(cut(reason), reason).toEqual({ dialogueActive: false, told: [{ reason, sourceId: 7 }] });
    }
  });

  it("says nothing with no conversation open, nor after the game is over", () => {
    expect(cut("struck", { talking: false })).toEqual({ dialogueActive: false, told: [] });
    expect(cut("struck", { gameOver: true })).toEqual({ dialogueActive: true, told: [] });
  });
});
