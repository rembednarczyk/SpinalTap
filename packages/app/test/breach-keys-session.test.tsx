// @vitest-environment jsdom
import { act, fireEvent, screen } from "@testing-library/react";
import type { MenuKey } from "@seki/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { bindHotkeys } from "../src/hotkeys";
import { type PadMenuTarget, feedPadMenu } from "../src/pad-menu-feed";
import { type Game, mountGame, run, unmountGame } from "./game-ui";

/**
 * Escape and the pad's B over a breach in the real session (G-1953), with the app's system keys on
 * the same window as in `main.tsx`: one press leaves the breach and nothing else hears it, so the
 * game that has the controls back a moment later does not pause.
 */

/** The listeners `bindHotkeys` put on the page, taken off after each test. */
const bound: (() => void)[] = [];

const start = (): Game => {
  const page = {
    addEventListener: (type: string, on: EventListener) => {
      window.addEventListener(type, on);
      bound.push(() => window.removeEventListener(type, on));
    },
  };
  const game = mountGame({ seed: 7 });
  const input = { locked: false, requestPointerLock: () => {}, releasePointerLock: () => {} };
  bindHotkeys({ window: page as Window, document: page as unknown as Document }, game.session, input, { unlock: () => {}, startAmbience: () => {} }, { touch: false, reference: false });
  fireEvent.click(screen.getByRole("button", { name: "New Game" }));
  fireEvent.click(screen.getByRole("button", { name: "Start" }));
  game.step(2);
  return game;
};

const escape = (repeat = false) => act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", repeat, bubbles: true, cancelable: true })));

const open = (game: Game): void => {
  run(() => game.seki.breach("crane"));
  expect(screen.getByTestId("breach")).toBeTruthy();
  expect(game.session.inControl).toBe(false);
};

const pad = (game: Game, ...keys: MenuKey[]) => {
  const target: PadMenuTarget = {
    inControl: () => game.session.inControl,
    paused: () => game.session.screen === "paused",
    pause: () => game.session.pause(),
    resume: () => game.session.resume(),
    press: (key, code) => window.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true })),
  };
  act(() => feedPadMenu(keys, target));
};

afterEach(() => {
  unmountGame();
  for (const off of bound.splice(0)) off();
  vi.restoreAllMocks();
});

/** The daemons each `breach-result` command brought to the simulation. */
const results = (game: Game) => {
  const sim = game.session.sim;
  const enqueue = vi.spyOn(sim, "enqueue");
  return () => enqueue.mock.calls.map(([c]) => c).flatMap((c) => (c.type === "breach-result" ? [c.daemons] : []));
};

describe("leaving a breach with one press (G-1953)", () => {
  it("disconnects on Escape without a pause, also while the key stays down, and pauses on the next press", () => {
    const game = start();
    const sent = results(game);
    open(game);
    escape();
    expect(screen.queryByTestId("breach")).toBeNull();
    expect(sent()).toEqual([[]]);
    expect(game.session.inControl).toBe(true);
    for (let i = 0; i < 3; i++) escape(true);
    expect(game.session.screen).toBe("playing");
    escape();
    expect(game.session.screen).toBe("paused");
    expect(sent()).toEqual([[]]);
  });

  it("stays open for an Escape held since before it opened", () => {
    const game = start();
    const sent = results(game);
    open(game);
    escape(true);
    expect(screen.getByTestId("breach")).toBeTruthy();
    expect(sent()).toEqual([]);
  });

  it("disconnects on the pad's B, and only Start pauses after it", () => {
    const game = start();
    const sent = results(game);
    open(game);
    pad(game, "back");
    expect(screen.queryByTestId("breach")).toBeNull();
    expect(sent()).toEqual([[]]);
    expect(game.session.screen).toBe("playing");
    pad(game, "back");
    expect(game.session.screen).toBe("playing");
    pad(game, "start");
    expect(game.session.screen).toBe("paused");
  });

  it("starts the run with A on the first cell and never sends it", () => {
    const game = start();
    const sent = results(game);
    open(game);
    pad(game, "confirm");
    expect(screen.getByTestId("breach-cell-0-0").textContent).toBe("[ ]");
    expect(sent()).toEqual([]);
  });
});
