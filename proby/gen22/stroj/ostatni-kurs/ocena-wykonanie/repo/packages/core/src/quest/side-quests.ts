import { type Flags, hasFlag } from "../state/flags";
import { ACT_THREE_ENDING_FLAG, ACT_TWO_ENDING_FLAG, endingFlag } from "../story/story";
import { KAGAMI_AMBUSH_FLAG, KAGAMI_JOB_FLAG } from "./definitions";
import type { QuestCondition, QuestDefinition } from "./quest-graph";

/**
 * The side jobs (ADR-0108): taken in a conversation (ink `start_quest`), each step ended by the
 * flags its conversations raise. Plan: `docs/plany/zadania-poboczne.md`.
 */

/** "Wierni hologramu" on Plac po Farze: the hologram of St Michael's over the fara's foundations. */
export const SQ_FAITHFUL_HOLOGRAM = "sq_faithful_hologram";

/**
 * Its flags, raised by the ink (`sq-hologram.ink`, Hideo's branch in `m4-ulica.ink`). The last
 * three are its endings, the state the world reads (who stands at the foundations, the hologram
 * and Kagami's ad); `forged` and `bribed` say how the permit was kept.
 */
export const FAITHFUL = {
  /** Hideo showed the shutdown order Tessen sent him with. */
  warrant: "faithful_warrant",
  /** Kurosawa made Kagami's offer for the church's scan. */
  offer: "faithful_offer",
  /** By the projector: keep the hologram on (the permit is still to get past Hideo). */
  planKeep: "faithful_plan_keep",
  /** By the projector: Seki took it to give to Tessen (Hideo is still to take it). */
  planHand: "faithful_plan_hand",
  /** Ending: the permit got past Hideo, the hologram stays on. */
  kept: "faithful_kept",
  forged: "faithful_forged",
  bribed: "faithful_bribed",
  /** Setsuko gave Seki the collection's envelope (with the plan to keep the hologram): the bribe needs it (G-1010). */
  envelope: "faithful_envelope",
  /** Ending: the scan went to Kagami, the hologram is dark for good. */
  sold: "faithful_sold",
  /** Ending: the projector went to Tessen, the sexton is gone. */
  surrendered: "faithful_surrendered",
} as const;

const flag = (name: string): QuestCondition => ({ type: "flag", flag: name });

export const QUEST_FAITHFUL_HOLOGRAM: QuestDefinition = {
  id: SQ_FAITHFUL_HOLOGRAM,
  title: "quest.sq_faithful_hologram.title",
  main: false,
  xp: 300,
  steps: [
    {
      id: "warrant",
      xp: 100,
      objective: "quest.sq_faithful_hologram.warrant",
      target: { actor: "hideo" },
      completeWhen: flag(FAITHFUL.warrant),
      rewards: [],
    },
    {
      id: "kagami_offer",
      xp: 100,
      objective: "quest.sq_faithful_hologram.kagami_offer",
      target: { actor: "kurosawa-zamkowa" },
      // Kurosawa is one man: while the main thread keeps him elsewhere, he makes the offer there (the first match wins).
      variants: [
        { when: flag(ACT_THREE_ENDING_FLAG), objective: "quest.sq_faithful_hologram.kagami_offer", target: { actor: "kurosawa-zamkowa" } },
        { when: flag(endingFlag("kagami")), objective: "quest.sq_faithful_hologram.kagami_offer.castle", target: { actor: "kurosawa-castle" } },
        { when: flag(ACT_TWO_ENDING_FLAG), objective: "quest.sq_faithful_hologram.kagami_offer", target: { actor: "kurosawa-zamkowa" } },
        { when: flag(KAGAMI_AMBUSH_FLAG), objective: "quest.sq_faithful_hologram.kagami_offer.away", target: { actor: "kurosawa" } },
        { when: flag(KAGAMI_JOB_FLAG), objective: "quest.sq_faithful_hologram.kagami_offer.passage", target: { actor: "kurosawa" } },
      ],
      completeWhen: flag(FAITHFUL.offer),
      rewards: [],
    },
    {
      id: "projector",
      xp: 150,
      objective: "quest.sq_faithful_hologram.projector",
      target: { actor: "nao" },
      completeWhen: { type: "any", of: [flag(FAITHFUL.planKeep), flag(FAITHFUL.planHand), flag(FAITHFUL.sold)] },
      rewards: [],
    },
    {
      id: "settle",
      xp: 250,
      objective: "quest.sq_faithful_hologram.settle",
      target: { actor: "hideo" },
      variants: [{ when: flag(FAITHFUL.planHand), objective: "quest.sq_faithful_hologram.settle.hand", target: { actor: "hideo" } }],
      completeWhen: { type: "any", of: [flag(FAITHFUL.kept), flag(FAITHFUL.sold), flag(FAITHFUL.surrendered)] },
      // Each ending pays its own (ADR-0108: a reward's `when`).
      rewards: [
        { type: "reputation", faction: "civilians", delta: 10, when: flag(FAITHFUL.kept) },
        { type: "reputation", faction: "tessen", delta: -10, when: flag(FAITHFUL.forged) },
        { type: "reputation", faction: "tessen", delta: -5, when: flag(FAITHFUL.bribed) },
        { type: "eddies", amount: 2000, when: flag(FAITHFUL.sold) },
        { type: "reputation", faction: "kagami", delta: 10, when: flag(FAITHFUL.sold) },
        { type: "reputation", faction: "civilians", delta: -10, when: flag(FAITHFUL.sold) },
        { type: "reputation", faction: "tessen", delta: 5, when: flag(FAITHFUL.surrendered) },
      ],
    },
  ],
};

export const SIDE_QUESTS: readonly QuestDefinition[] = [QUEST_FAITHFUL_HOLOGRAM];

/**
 * What the renderer shows on Plac po Farze (its own PR): the church's hologram is lit until the
 * projector leaves the foundations (the scan sold, or the projector taken to give to Tessen).
 */
export const faraHologramLit = (flags: Flags): boolean => !hasFlag(flags, FAITHFUL.sold) && !hasFlag(flags, FAITHFUL.planHand) && !hasFlag(flags, FAITHFUL.surrendered);

/** Kagami's ad stands on the square once the scan was sold to it. */
export const faraKagamiAd = (flags: Flags): boolean => hasFlag(flags, FAITHFUL.sold);

/** The vigil's candles burn before the chancel once the hologram is kept (the ending "kept", as the vigil's people). */
export const faraVigil = (flags: Flags): boolean => hasFlag(flags, FAITHFUL.kept);
