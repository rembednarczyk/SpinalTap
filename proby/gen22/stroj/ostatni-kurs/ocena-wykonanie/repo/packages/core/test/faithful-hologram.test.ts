import { describe, expect, it } from "vitest";
import {
  ACT_THREE_ENDING_FLAG,
  ACT_TWO_ENDING_FLAG,
  FAITHFUL,
  KAGAMI_AMBUSH_FLAG,
  KAGAMI_JOB_FLAG,
  QUEST_DEFINITIONS,
  QUEST_FAITHFUL_HOLOGRAM,
  type QuestLog,
  type QuestReward,
  SQ_FAITHFUL_HOLOGRAM,
  endingFlag,
  evaluateQuests,
  faraHologramLit,
  faraKagamiAd,
  questStartFlag,
  stepObjective,
  stepTarget,
} from "../src";

/**
 * "Wierni hologramu", the first side job (ADR-0108): four steps, the last two ended in several ways
 * (`any`), each ending paying its own rewards (a reward's `when`), and what the renderer reads.
 */

const Q = QUEST_FAITHFUL_HOLOGRAM;
const START = [questStartFlag(SQ_FAITHFUL_HOLOGRAM)];
const BEFORE_CHOICE = [...START, FAITHFUL.warrant, FAITHFUL.offer];

/** Plays the flags in order, one evaluation each, and gathers what was paid. */
const play = (...batches: readonly string[][]): { log: QuestLog; paid: QuestReward[]; xp: number } => {
  let log: QuestLog = {};
  let flags: string[] = [];
  const paid: QuestReward[] = [];
  let xp = 0;
  for (const batch of batches) {
    flags = [...flags, ...batch];
    const r = evaluateQuests(log, QUEST_DEFINITIONS, flags);
    log = r.log;
    for (const t of r.transitions) {
      paid.push(...t.rewards);
      xp += t.xp;
    }
  }
  return { log, paid, xp };
};

const rep = (paid: readonly QuestReward[]) => Object.fromEntries(["civilians", "tessen", "kagami"].map((f) => [f, paid.reduce((s, r) => s + (r.type === "reputation" && r.faction === f ? r.delta : 0), 0)]));
const eddies = (paid: readonly QuestReward[]) => paid.reduce((s, r) => s + (r.type === "eddies" ? r.amount : 0), 0);

describe("Wierni hologramu in the quest graph (ADR-0108)", () => {
  it("is a side job taken in a conversation, after the main thread", () => {
    expect(Q).toMatchObject({ id: SQ_FAITHFUL_HOLOGRAM, main: false, title: "quest.sq_faithful_hologram.title" });
    expect(QUEST_DEFINITIONS.at(-1)).toBe(Q);
    expect(Q.steps.map((s) => s.id)).toEqual(["warrant", "kagami_offer", "projector", "settle"]);
    expect(play(START).log[Q.id]).toEqual({ status: "active", stepIndex: 0 });
  });

  it("goes Hideo, Kurosawa, the projector, one step at a time", () => {
    expect(play(START, [FAITHFUL.warrant]).log[Q.id]).toEqual({ status: "active", stepIndex: 1 });
    // Kagami's offer before Hideo's order counts only once the order is shown.
    expect(play(START, [FAITHFUL.offer]).log[Q.id]).toEqual({ status: "active", stepIndex: 0 });
    expect(play(BEFORE_CHOICE).log[Q.id]).toEqual({ status: "active", stepIndex: 2 });
  });

  it("keeps the hologram on by Nao's forgery or the collection money: people up, Tessen down", () => {
    for (const [way, tessen] of [[FAITHFUL.forged, -10], [FAITHFUL.bribed, -5]] as const) {
      const r = play(BEFORE_CHOICE, [FAITHFUL.planKeep], [way, FAITHFUL.kept]);
      expect(r.log[Q.id], way).toEqual({ status: "completed" });
      expect(rep(r.paid), way).toEqual({ civilians: 10, tessen, kagami: 0 });
      expect(eddies(r.paid)).toBe(0);
    }
    // The plan alone ends nothing: the permit has yet to get past Hideo.
    expect(play(BEFORE_CHOICE, [FAITHFUL.planKeep]).log[Q.id]).toEqual({ status: "active", stepIndex: 3 });
  });

  it("sells the scan to Kagami by the projector, in one go: eddies and Kagami up, people down", () => {
    const r = play(BEFORE_CHOICE, [FAITHFUL.sold]);
    expect(r.log[Q.id]).toEqual({ status: "completed" });
    expect(eddies(r.paid)).toBe(2000);
    expect(rep(r.paid)).toEqual({ civilians: -10, tessen: 0, kagami: 10 });
  });

  it("gives the projector to Tessen through Hideo: Tessen up", () => {
    expect(play(BEFORE_CHOICE, [FAITHFUL.planHand]).log[Q.id]).toEqual({ status: "active", stepIndex: 3 });
    const r = play(BEFORE_CHOICE, [FAITHFUL.planHand], [FAITHFUL.surrendered]);
    expect(r.log[Q.id]).toEqual({ status: "completed" });
    expect(rep(r.paid)).toEqual({ civilians: 0, tessen: 5, kagami: 0 });
    expect(eddies(r.paid)).toBe(0);
  });

  it("earns the same experience by every ending: its steps and the quest's", () => {
    const all = Q.steps.reduce((s, step) => s + (step.xp ?? 0), Q.xp ?? 0);
    expect(play(BEFORE_CHOICE, [FAITHFUL.sold]).xp).toBe(all);
    expect(play(BEFORE_CHOICE, [FAITHFUL.planHand], [FAITHFUL.surrendered]).xp).toBe(all);
    expect(play(BEFORE_CHOICE, [FAITHFUL.planKeep], [FAITHFUL.forged, FAITHFUL.kept]).xp).toBe(all);
  });

  it("sends the player to Kurosawa wherever the main thread keeps him", () => {
    const offer = Q.steps[1]!;
    const at = (flags: string[]) => [stepObjective(offer, flags), stepTarget(offer, flags)?.actor];
    expect(at([])).toEqual(["quest.sq_faithful_hologram.kagami_offer", "kurosawa-zamkowa"]);
    expect(at([KAGAMI_JOB_FLAG])).toEqual(["quest.sq_faithful_hologram.kagami_offer.passage", "kurosawa"]);
    expect(at([KAGAMI_JOB_FLAG, KAGAMI_AMBUSH_FLAG])).toEqual(["quest.sq_faithful_hologram.kagami_offer.away", "kurosawa"]);
    expect(at([KAGAMI_JOB_FLAG, KAGAMI_AMBUSH_FLAG, ACT_TWO_ENDING_FLAG])).toEqual(["quest.sq_faithful_hologram.kagami_offer", "kurosawa-zamkowa"]);
    expect(at([KAGAMI_JOB_FLAG, ACT_TWO_ENDING_FLAG, endingFlag("kagami")])).toEqual(["quest.sq_faithful_hologram.kagami_offer.castle", "kurosawa-castle"]);
    expect(at([KAGAMI_JOB_FLAG, ACT_TWO_ENDING_FLAG, endingFlag("kagami"), ACT_THREE_ENDING_FLAG])).toEqual(["quest.sq_faithful_hologram.kagami_offer", "kurosawa-zamkowa"]);
  });

  it("tells the renderer whether the hologram is lit and Kagami's ad stands", () => {
    expect(faraHologramLit([])).toBe(true);
    expect(faraHologramLit([FAITHFUL.planKeep, FAITHFUL.kept])).toBe(true);
    for (const off of [FAITHFUL.sold, FAITHFUL.planHand, FAITHFUL.surrendered]) expect(faraHologramLit([off]), off).toBe(false);
    expect(faraKagamiAd([FAITHFUL.sold])).toBe(true);
    expect(faraKagamiAd([FAITHFUL.planHand, FAITHFUL.surrendered])).toBe(false);
  });
});
