import { describe, expect, it } from "vitest";
import { type DialogueInterruptReason, EMPTY_INPUT, type EntityId, type InputFrame } from "@seki/core";
import { ENCOUNTERS, type SimContext, Simulation } from "../src";
import { endTalk } from "../src/world/end-talk";
import { collect } from "./helpers";

/** A talk cut short, with its reason (ADR-0136 stage 3, taken out of `threaten`): the conversation over, the app told, no threat noted. */

const PARTNER = -22 as EntityId;

const cut = (reason: DialogueInterruptReason, { talking = true, gameOver = false } = {}) => {
  const sim = Simulation.create({ seed: 5 });
  const told = collect<unknown>(sim, "DialogueInterrupted");
  Object.assign(sim.session, { dialogueActive: talking, talkingTo: PARTNER, focusId: null, focusPrompt: "test.before", gameOver });
  sim.session.street2.encounter = ENCOUNTERS[0]!.id;
  const threat = sim.session.lastThreat;
  endTalk((sim as unknown as { context(i: InputFrame): SimContext }).context(EMPTY_INPUT), reason, 7);
  const { dialogueActive, talkingTo, focusPrompt, lastThreat } = sim.session;
  expect({ focusPrompt, lastThreat }, "left alone").toEqual({ focusPrompt: "test.before", lastThreat: threat });
  return { dialogueActive, talkingTo, scene: sim.session.street2.encounter !== null, told };
};

describe("endTalk", () => {
  it("ends the conversation and the street scene it was (G-1979), forgets the partner (G-1980) and tells the app why, once", () => {
    for (const reason of ["damage", "gunfire", "struck"] as const) {
      expect(cut(reason), reason).toEqual({ dialogueActive: false, talkingTo: null, scene: false, told: [{ reason, sourceId: 7 }] });
    }
  });

  it("says nothing with no conversation open, nor after the game is over", () => {
    expect(cut("struck", { talking: false })).toEqual({ dialogueActive: false, talkingTo: PARTNER, scene: true, told: [] });
    expect(cut("struck", { gameOver: true })).toEqual({ dialogueActive: true, talkingTo: PARTNER, scene: true, told: [] });
  });
});
