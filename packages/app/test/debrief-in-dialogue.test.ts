import { describe, expect, it } from "vitest";
import { M0_TARGET_TAG, killedFlag } from "@seki/core";
import { finishDialogue, setup, steps, talkToKaito, withKaitoPistol } from "./story-helpers";
import type { GameSession } from "../src/game-session";

/**
 * G-1116: the job's card comes up the moment the giver pays, inside the conversation, and the
 * conversation waits for it: no choice and no goodbye goes through till the card is closed. The
 * same for a contract off the board (`ContractDebrief`) and for the first job's pay (`QuestDebrief`).
 */

type Ui = ReturnType<typeof setup>["ui"];

/** Steps the world with the talk open, as frames do, till the card is up (at most 10 steps). */
const untilCard = (s: GameSession, ui: Ui) => {
  for (let i = 0; i < 10 && ui.getState().debrief === null; i++) steps(s, 1);
  expect(ui.getState().debrief).not.toBeNull();
  expect(ui.getState().dialogue).not.toBeNull();
};

/** Picks and goodbyes while the card is up change nothing in the talk or the world. */
const blocked = (s: GameSession, ui: Ui) => {
  const talk = ui.getState().dialogue;
  const contracts = s.sim.domain.contracts;
  // A talk that has ended offers only the goodbye, as the wheel does.
  if ((talk?.choices.length ?? 0) > 0) s.intents.choose(0);
  s.intents.closeDialogue();
  steps(s, 2);
  expect(ui.getState().dialogue).toBe(talk);
  expect(s.sim.domain.contracts).toEqual(contracts);
  expect(ui.getState().debrief).not.toBeNull();
};

describe("the job's card in the conversation that pays it (G-1116)", () => {
  it("a contract off Kaito's board: the card at the pay, the board waits for it", () => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 2);
    const snap = session.saves.snapshot();
    const domain = withKaitoPistol(snap.domain);
    session.restore(
      {
        ...snap,
        domain: {
          ...domain,
          quests: { m0_first_contract: { status: "completed" } },
          flags: [...domain.flags, "met_fixer", "reported_back", killedFlag(M0_TARGET_TAG)],
          contracts: { active: { id: "c1", kind: "eliminate", siteId: "car_wash", targets: 2, reward: 600, status: "cleared" }, completed: 0 },
        },
      },
      false,
    );
    steps(session, 2);
    talkToKaito(session);
    // Kaito pays at once (`contract_payday`) and goes on to the board's choices.
    expect(ui.getState().dialogue?.choices.length).toBeGreaterThan(0);
    untilCard(session, ui);
    expect(ui.getState().debrief).toMatchObject({ contractId: "c1", reward: 600 });
    expect(session.sim.domain.contracts.completed).toBe(1);
    blocked(session, ui);
    expect(session.sim.domain.contracts.active).toBeNull();
    // Closed, the board takes the pick: the next job.
    session.intents.dismissDebrief();
    session.intents.choose(0);
    session.intents.closeDialogue();
    steps(session, 1);
    expect(ui.getState().dialogue).toBeNull();
    expect(session.sim.domain.contracts.active?.status).toBe("active");
  });

  it("the first job's pay less the pistol: the card at the pay, the goodbye waits for it", () => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 2);
    talkToKaito(session);
    finishDialogue(session, ui);
    session.sim.enqueue({ type: "set-flag", flag: killedFlag(M0_TARGET_TAG) });
    steps(session, 2);
    talkToKaito(session);
    // Through the report, a step of the world after every pick, till Kaito pays.
    for (let i = 0; i < 10 && ui.getState().debrief === null && !ui.getState().dialogue?.ended; i++) {
      session.intents.choose(0);
      steps(session, 1);
    }
    untilCard(session, ui);
    expect(ui.getState().debrief).toMatchObject({ rank: null, deductions: [{ label: "item.unity9.name", amount: 300 }] });
    expect(session.sim.domain.quests.m0_first_contract).toEqual({ status: "completed" });
    blocked(session, ui);
    session.intents.dismissDebrief();
    for (let i = 0; i < 10 && !ui.getState().dialogue?.ended; i++) session.intents.choose(0);
    session.intents.closeDialogue();
    steps(session, 1);
    expect(ui.getState().dialogue).toBeNull();
  });
});
