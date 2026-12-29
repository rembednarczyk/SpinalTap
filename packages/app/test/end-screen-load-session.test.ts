import { beforeAll, describe, expect, it } from "vitest";
import { ACT_THREE_EPILOGUE, END_SCREEN, type SaveSnapshot, seenFlag } from "@seki/core";
import { RECALL_CALM_TICKS } from "../src/game-session";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-1877: a load on the end screen (F9). The screen belongs to the game it came up in: it goes with
 * that game, and closing it never marks it seen in the loaded one, which has its own ending ahead.
 */

const withFlag = (snap: SaveSnapshot, flag: string): SaveSnapshot => ({ ...snap, domain: { ...snap.domain, flags: [...snap.domain.flags, flag] } });

/** The end screen up after the epilogue, and a save from before it. */
const onEndScreen = () => {
  const t = setup();
  const { session, ui } = t;
  session.newGame();
  const before = session.saves.snapshot();
  session.restore(withFlag(before, seenFlag(ACT_THREE_EPILOGUE)), false);
  steps(session, RECALL_CALM_TICKS + 1);
  expect(ui.getState().endScreen).not.toBeNull();
  return { ...t, before };
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("a load on the end screen (G-1877)", () => {
  it("takes the screen off, gives the controls back and leaves the loaded game's ending unseen", () => {
    const { session, ui, before } = onEndScreen();
    session.restore(before, false);
    expect(ui.getState().endScreen).toBeNull();
    expect(session.inControl).toBe(true);
    // A press of the screen's button that comes late does nothing to the loaded game.
    session.intents.closeEndScreen();
    steps(session, 1);
    expect(session.sim.domain.flags).not.toContain(seenFlag(END_SCREEN));
    // The loaded game's own ending still brings it up.
    session.restore(withFlag(session.saves.snapshot(), seenFlag(ACT_THREE_EPILOGUE)), false);
    steps(session, RECALL_CALM_TICKS + 1);
    expect(ui.getState().endScreen).not.toBeNull();
    session.intents.closeEndScreen();
    expect(session.sim.domain.flags).toContain(seenFlag(END_SCREEN));
  });

  it("that would not draw is gone for this game alone, unseen: a load brings it up again (G-2190)", () => {
    const { session, ui } = onEndScreen();
    session.intents.partFailed("endScreen");
    expect(ui.getState().endScreen).toBeNull();
    expect(session.inControl).toBe(true);
    steps(session, RECALL_CALM_TICKS + 1);
    expect(ui.getState().endScreen).toBeNull();
    expect(session.sim.domain.flags).not.toContain(seenFlag(END_SCREEN));
    session.restore(session.saves.snapshot(), false);
    steps(session, RECALL_CALM_TICKS + 1);
    expect(ui.getState().endScreen).not.toBeNull();
  });

  it("comes up anew over a loaded game that has the epilogue behind it and the screen not seen", () => {
    const { session, ui } = onEndScreen();
    const was = ui.getState().endScreen;
    session.restore(session.saves.snapshot(), false);
    expect(ui.getState().endScreen).toBeNull();
    steps(session, RECALL_CALM_TICKS + 1);
    expect(ui.getState().endScreen).toEqual(was);
  });
});
