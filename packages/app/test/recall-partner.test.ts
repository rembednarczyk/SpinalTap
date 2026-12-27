import { beforeAll, describe, expect, it } from "vitest";
import { ACT_THREE_ENDING_FLAG, ACT_THREE_EPILOGUE, type DomainEvents, seenFlag } from "@seki/core";
import { RECALL_CALM_TICKS } from "../src/game-session";
import { CITY_BUILD_MS, buildCity, finishDialogue, setup, steps, teleport } from "./story-helpers";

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
