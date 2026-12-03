import { describe, expect, it } from "vitest";
import { VEHICLE_SIZE } from "@seki/core";
import { BREAK_IN_PROMPT, EXIT_CAR_PROMPT } from "@seki/sim";
import { contentText } from "../src/content-text";
import type { GameSession } from "../src/game-session";
import { type Ui, frame, nearKaito, setup, steps, teleport } from "./story-helpers";

/**
 * The prompt a panel hid comes back when it closes (G-1083). The wait window and the character
 * menu put the prompt away while they are up; the simulation names it only when its focus changes,
 * so at the wheel "Get out" (ADR-0097) stayed gone, and with it the phone's "Use" button, the
 * phone's only way out of the car.
 */

/** The south end of Plac Litewski, with parked cars along its streets. */
const SQUARE = { x: 70, z: -50 } as const;

/** She breaks into a parked sedan near Plac Litewski and sits at its wheel, the car standing. */
const atTheWheel = (session: GameSession): void => {
  teleport(session, SQUARE.x, SQUARE.z);
  // The square's chunk streams in with its parked cars.
  steps(session, 30);
  const p = session.sim.player()!.position;
  const sedans = [...session.sim.world]
    .filter((e) => e.parkedCar?.model === "sedan" && Math.abs(e.position.y - p.y) < 2)
    .sort((a, b) => Math.hypot(a.position.x - p.x, a.position.z - p.z) - Math.hypot(b.position.x - p.x, b.position.z - p.z));
  const out = VEHICLE_SIZE.sedan.width / 2 + 0.7;
  for (const car of sedans.slice(0, 8)) {
    const yaw = car.parkedCar!.yaw;
    // The car's left in the world (left-handed, y up): its heading (sin, cos) turned to (-cos, sin).
    teleport(session, car.position.x - Math.cos(yaw) * out, car.position.z + Math.sin(yaw) * out, 0, 0, car.position.y + 0.05);
    for (let i = 0; i < 30 && session.sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) session.step(frame());
    if (session.sim.session.focusPrompt !== BREAK_IN_PROMPT) continue;
    session.step(frame({ interact: true }));
    for (let i = 0; i < 900 && session.sim.session.carAct; i++) session.step(frame());
    steps(session, 10);
    if (session.sim.session.driving !== null) return;
  }
  throw new Error("no parked sedan to break into");
};

const shown = (ui: Ui) => ui.getState().prompt;

describe("the prompt after a panel closes (G-1083)", () => {
  it("gives 'Get out' back at the wheel after the wait window", () => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 5);
    atTheWheel(session);
    const getOut = contentText(ui.getState().settings.locale, EXIT_CAR_PROMPT);
    expect(shown(ui)).toBe(getOut);
    session.intents.openWait();
    expect(ui.getState().wait).not.toBeNull();
    expect(shown(ui)).toBeNull();
    session.intents.closeWait();
    expect(shown(ui)).toBe(getOut);
    // And it stays while the car stands.
    steps(session, 30);
    expect(shown(ui)).toBe(getOut);
  });

  it("gives 'Get out' back at the wheel after the character menu", () => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 5);
    atTheWheel(session);
    const getOut = contentText(ui.getState().settings.locale, EXIT_CAR_PROMPT);
    session.intents.openCharacterScreen("inventory");
    expect(shown(ui)).toBeNull();
    session.intents.closeCharacterScreen();
    expect(shown(ui)).toBe(getOut);
    steps(session, 30);
    expect(shown(ui)).toBe(getOut);
  });

  it("gives it back from the phone too, in the language chosen while the panel was up", () => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 5);
    atTheWheel(session);
    session.intents.openPhone();
    expect(shown(ui)).toBeNull();
    session.intents.changeSettings({ locale: "pl" });
    expect(shown(ui)).toBeNull();
    session.intents.closePhone();
    expect(shown(ui)).toBe(contentText("pl", EXIT_CAR_PROMPT));
  });

  it("gives the prompt back on foot too, the same way: by Kaito after the wait window", () => {
    const { session, ui } = setup();
    session.newGame();
    const [x, z, yaw] = nearKaito(session);
    teleport(session, x, z, yaw);
    steps(session, 10);
    const talk = shown(ui);
    expect(talk).not.toBeNull();
    session.intents.openWait();
    expect(shown(ui)).toBeNull();
    session.intents.closeWait();
    expect(shown(ui)).toBe(talk);
  });

  it("shows nothing after a panel where nothing was in reach", () => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 5);
    teleport(session, SQUARE.x, SQUARE.z);
    steps(session, 10);
    expect(session.sim.session.focusPrompt).toBeNull();
    session.intents.openWait();
    session.intents.closeWait();
    expect(shown(ui)).toBeNull();
  });
});
