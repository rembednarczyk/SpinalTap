// @vitest-environment jsdom
import { act, fireEvent, screen } from "@testing-library/react";
import { BrowserInput } from "@seki/engine";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@seki/ui";
import { buttonModesFor } from "../src/controls";
import { sanitizeSettings } from "../src/settings";
import { type Game, mountGame, run, unmountGame } from "./game-ui";

/**
 * Crouch and sprint (the user's decision of 29.11) from the keyboard, through the engine's real
 * input adapter and the session, without a renderer (ADR-0046). Each step runs as the app's loop
 * does (main.tsx `applyControls`): the settings into the adapter, poll, step. By default a crouch
 * wins over Shift; "Sprint stands up from crouch", set through the settings intent, lets a Shift
 * press stand her up running.
 */
let input: BrowserInput | null = null;

afterEach(() => {
  unmountGame();
  input?.dispose();
  input = null;
});

const key = (type: "keydown" | "keyup", code: string) => window.dispatchEvent(new KeyboardEvent(type, { code }));

const start = (): Game => {
  input = new BrowserInput(document.createElement("canvas"));
  input.enabled = true;
  const game = mountGame({ seed: 7 });
  fireEvent.click(screen.getByRole("button", { name: "New Game" }));
  fireEvent.click(screen.getByRole("button", { name: "Start" }));
  game.step(2);
  // Out of the capsule room onto Plac Litewski, with room to run north.
  run(() => game.seki.teleport(70, -50, 0));
  game.step(2);
  return game;
};

const steps = (g: Game, n: number) =>
  act(() => {
    for (let k = 0; k < n; k++) {
      input!.setButtonModes(buttonModesFor(g.ui.getState().settings));
      g.session.step(input!.poll());
    }
    g.session.render(0);
  });

const stance = (g: Game) => {
  const p = g.session.sim.player()!.posture!;
  return { crouched: p.crouched, sprinting: p.sprinting };
};

/** A toggled crouch (the PC default): C down for a step, then up. */
const tapCrouch = (g: Game) => {
  key("keydown", "KeyC");
  steps(g, 1);
  key("keyup", "KeyC");
  steps(g, 1);
};

describe("the 'Sprint stands up from crouch' setting", () => {
  it("is off for old and broken entries, kept when chosen, and goes to the input adapter", () => {
    expect(sanitizeSettings({}).sprintLiftsCrouch).toBe(false);
    expect(sanitizeSettings({ sprintLiftsCrouch: "yes" }).sprintLiftsCrouch).toBe(false);
    expect(sanitizeSettings({ sprintLiftsCrouch: true }).sprintLiftsCrouch).toBe(true);
    expect(buttonModesFor({ ...DEFAULT_SETTINGS, sprintLiftsCrouch: true })).toEqual({ aim: "hold", crouch: "toggle", sprint: "hold", sprintLiftsCrouch: true });
  });
});

/** Forward and right at once: 45° off where she looks, so a crouch in the run is a crouch, not a dodge roll (ADR-0126). */
describe("crouch and sprint in a session (29.11)", () => {
  it("by default Shift keeps her crouched; with the setting on, a Shift press stands her up running", () => {
    const g = start();
    const s = g.ui.getState().settings;
    expect([s.crouchMode, s.sprintMode, s.sprintLiftsCrouch]).toEqual(["toggle", "hold", false]);
    key("keydown", "KeyW");
    key("keydown", "KeyD");
    steps(g, 5);
    tapCrouch(g);
    expect(stance(g)).toEqual({ crouched: true, sprinting: false });
    key("keydown", "ShiftLeft");
    steps(g, 10);
    expect(stance(g)).toEqual({ crouched: true, sprinting: false });
    key("keyup", "ShiftLeft");
    steps(g, 1);

    run(() => g.session.intents.changeSettings({ sprintLiftsCrouch: true }));
    expect(g.ui.getState().settings.sprintLiftsCrouch).toBe(true);
    key("keydown", "ShiftLeft");
    steps(g, 10);
    expect(stance(g)).toEqual({ crouched: false, sprinting: true });
    key("keyup", "ShiftLeft");
    key("keyup", "KeyW");
    key("keyup", "KeyD");
    steps(g, 1);
  });

  it("crouching out of a toggled run ends the run: she stands up walking", () => {
    const g = start();
    run(() => g.session.intents.changeSettings({ sprintMode: "toggle" }));
    key("keydown", "KeyW");
    key("keydown", "KeyD");
    key("keydown", "ShiftLeft");
    steps(g, 1);
    key("keyup", "ShiftLeft");
    steps(g, 10);
    expect(stance(g)).toEqual({ crouched: false, sprinting: true });
    tapCrouch(g);
    steps(g, 10);
    expect(stance(g)).toEqual({ crouched: true, sprinting: false });
    tapCrouch(g);
    steps(g, 10);
    expect(stance(g)).toEqual({ crouched: false, sprinting: false });
    key("keyup", "KeyW");
    key("keyup", "KeyD");
    steps(g, 1);
  });
});
