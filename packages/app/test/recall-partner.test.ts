import { beforeAll, describe, expect, it } from "vitest";
import { ACT_THREE_ENDING_FLAG, ACT_THREE_EPILOGUE, ACT_THREE_OPENING, ACT_TWO_OPENING, type DomainEvents, type DomainState, EMPTY_INPUT, QUEST_MIRROR, QUEST_SOURCE, pendingScene, recallDialogueId, seenFlag } from "@seki/core";
import { METRO_STATIONS, SIM_HZ } from "@seki/sim";
import { gangerAt } from "../../sim/test/corpse-scenes";
import { carAt, streetSim } from "../../sim/test/helpers";
import { RECALL_CALM_TICKS } from "../src/game-session";
import { CITY_BUILD_MS, buildCity, finishDialogue, frame, setup, steps, teleport } from "./story-helpers";

/*
 * G-2128: a scene that plays on its own (a flashback, an act's opening, the epilogue) is a talk with nobody. It opened
 * over whatever she had in focus: the one beside her played the talk, and the prompt of before came back after it.
 */

type Session = ReturnType<typeof setup>["session"];

const mori = (s: Session) => [...s.sim.world].find((e) => e.key === "mori")!;

/** She stands by Mori, he in focus, his prompt on the HUD; the focus events from then on. */
const byMori = () => {
  const t = setup();
  const { session, ui } = t;
  session.newGame();
  steps(session, 1);
  const at = mori(session).position;
  teleport(session, at.x + 1.5, at.z, -Math.PI / 2, 0, at.y);
  steps(session, 1);
  expect(session.sim.session.focusId).toBe(mori(session).id);
  expect(ui.getState().prompt).not.toBeNull();
  const heard: DomainEvents["InteractionFocusChanged"][] = [];
  session.sim.bus.on("InteractionFocusChanged", (e) => heard.push(e));
  return { ...t, heard };
};

const SCENES: readonly [string, (s: Session) => void][] = [
  ["a flashback", (s) => s.sim.enqueue({ type: "unlock-memory", memoryId: "courier_case" })],
  ["the epilogue", (s) => s.sim.enqueue({ type: "set-flag", flag: ACT_THREE_ENDING_FLAG })],
];

beforeAll(buildCity, CITY_BUILD_MS);

describe.each(SCENES)("%s by somebody (G-2128)", (_, due) => {
  it("is a talk with nobody, and nothing of before is left after it", () => {
    const { session, ui, heard } = byMori();
    due(session);
    steps(session, 1);
    expect(ui.getState().dialogue).not.toBeNull();
    steps(session, 2);
    expect(mori(session).activity).not.toBe("talk");
    expect(session.sim.session).toMatchObject({ dialogueActive: true, focusId: null, focusPrompt: null });
    expect(session.sim.session.talkingTo ?? null).toBeNull();
    expect(heard).toEqual([{ targetId: null, prompt: null }]);
    expect(ui.getState().prompt).toBeNull();
    // He has gone off meanwhile: as it closes, his prompt does not come back.
    session.sim.world.remove(mori(session));
    for (let i = 0; i < 20 && !ui.getState().dialogue?.ended; i++) session.intents.choose(0);
    session.intents.closeDialogue();
    expect(ui.getState().dialogue).toBeNull();
    expect(ui.getState().prompt).toBeNull();
  });
});

describe("after such a scene (G-2128)", () => {
  it("the one still beside her is in focus again", () => {
    const { session, ui } = byMori();
    const before = ui.getState().prompt;
    session.sim.enqueue({ type: "unlock-memory", memoryId: "courier_case" });
    steps(session, 1);
    finishDialogue(session, ui);
    expect(session.sim.session.focusId).toBe(mori(session).id);
    expect(ui.getState().prompt).toBe(before);
  });

  it("the end screen opens no talk: nobody plays one under it, and the prompt after it is of the one beside her", () => {
    const { session, ui } = byMori();
    const before = ui.getState().prompt;
    session.sim.enqueue({ type: "set-flag", flag: seenFlag(ACT_THREE_EPILOGUE) });
    session.sim.enqueue({ type: "set-flag", flag: ACT_THREE_ENDING_FLAG });
    steps(session, RECALL_CALM_TICKS + 1);
    expect(ui.getState().endScreen).not.toBeNull();
    expect(ui.getState().prompt).toBeNull();
    expect(session.sim.session.dialogueActive).toBe(false);
    expect(mori(session).activity).not.toBe("talk");
    session.intents.closeEndScreen();
    steps(session, 1);
    expect(ui.getState().prompt).toBe(before);
  });
});

/** The act of `quest` has begun, its opening not played yet. */
const actBegun = (quest: string) => (s: Session): void => {
  const { holder } = s.sim as unknown as { holder: { domain: DomainState } };
  holder.domain = { ...holder.domain, quests: { ...holder.domain.quests, [quest]: { status: "active", stepIndex: 0 } } };
};

/** What plays on its own, and the knot it opens. */
const ALONE: readonly [string, (s: Session) => void, string][] = [
  ["a flashback", SCENES[0]![1], recallDialogueId("courier_case")],
  ["act II's opening", actBegun(QUEST_MIRROR.id), ACT_TWO_OPENING],
  ["act III's opening", actBegun(QUEST_SOURCE.id), ACT_THREE_OPENING],
  ["the epilogue", SCENES[1]![1], ACT_THREE_EPILOGUE],
];

/** A new game with her in the street, and whether a talk is up. */
const inStreet = () => {
  const { session, ui } = setup();
  session.newGame();
  steps(session, 1);
  const { x, y, z } = streetSim({ seed: 1 }).player()!.position;
  teleport(session, x, z, 0, 0, y);
  steps(session, 1);
  return { session, at: { x, y, z }, open: () => ui.getState().dialogue !== null };
};

describe.each(ALONE)("%s waits for her to stand on her feet, as a street scene does (G-2146)", (_, due, knot) => {
  it("neither at the wheel nor getting out: it plays as soon as she is out", () => {
    const { session, at, open } = inStreet();
    const { sim } = session;
    const zero = { x: 0, y: 0, z: 0 };
    const car = sim.world.add({ id: 990_001, position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: zero, view: { kind: "vehicle", model: "sedan", tint: 0 }, car: carAt(sim, "sedan", at.x, at.z, 0, at.y) });
    sim.session.driving = car.id;
    due(session);
    steps(session, 30);
    expect(sim.session.driving).toBe(car.id);
    expect(pendingScene(sim.domain)).toBe(knot);
    expect(open()).toBe(false);
    session.step(frame({ interact: true }));
    for (let i = 0; i < 5 * SIM_HZ && sim.session.driving !== null; i++) {
      expect(open()).toBe(false);
      session.step(EMPTY_INPUT);
    }
    expect(sim.session.driving).toBeNull();
    steps(session, 2);
    expect(open()).toBe(true);
  });

  it("nor in the air: it plays as she lands", () => {
    const { session, at, open } = inStreet();
    teleport(session, at.x, at.z, 0, 0, at.y + 2);
    steps(session, 3);
    due(session);
    let inAir = 0;
    for (; inAir < 2 * SIM_HZ; inAir++) {
      session.step(EMPTY_INPUT);
      if (session.sim.player()!.fall === undefined) break;
      expect(open()).toBe(false);
    }
    expect(inAir).toBeGreaterThan(5);
    steps(session, 1);
    expect(open()).toBe(true);
  });

  it("nor with a body on her shoulder: it plays as she puts it down", () => {
    const { session, at, open } = inStreet();
    const { sim } = session;
    const body = gangerAt(sim, 990_002, { x: at.x + 0.8, y: at.y, z: at.z }, 0);
    steps(session, 2);
    sim.enqueue({ type: "carry-body" });
    steps(session, 2);
    expect(sim.session.carrying).toBe(body.id);
    due(session);
    for (let i = 0; i < 30; i++) {
      session.step(EMPTY_INPUT);
      expect(open()).toBe(false);
    }
    sim.enqueue({ type: "drop-body" });
    steps(session, 2);
    expect(sim.session.carrying).toBeNull();
    expect(open()).toBe(true);
  });

  it("due on a metro ride, it plays on the platform she comes out on, in a game loaded in the car", () => {
    const { session } = inStreet();
    const kiosk = METRO_STATIONS.find((s) => s.id === "shinsekai")!.entrances[0]!;
    teleport(session, kiosk.ticket.x, kiosk.ticket.z, kiosk.ticketYaw, 0, kiosk.ticket.y);
    session.debug.openMetro("shinsekai");
    session.intents.selectMetroStop("kanal");
    session.intents.buyMetroTicket();
    session.step(EMPTY_INPUT);
    expect(session.sim.domain.metro.ride).not.toBeNull();
    due(session);
    session.sim.applyPendingCommands();
    const next = setup();
    next.session.restore(session.saves.snapshot(), false);
    const { sim } = next.session;
    for (let i = 0; i < 30 * SIM_HZ && sim.domain.metro.ride; i++) {
      expect(next.ui.getState().dialogue).toBeNull();
      next.session.step(EMPTY_INPUT);
    }
    expect(sim.domain.metro.ride).toBeNull();
    steps(next.session, 1);
    expect(next.ui.getState().dialogue).not.toBeNull();
  });
});
