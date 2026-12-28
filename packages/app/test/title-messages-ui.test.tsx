// @vitest-environment jsdom
import { act, screen } from "@testing-library/react";
import type { RenderPort } from "@seki/core";
import { encodeSave } from "@seki/persistence";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_MS } from "../src/controllers/shared";
import { type Game, mountGame, run, unmountGame } from "./game-ui";
import { CITY_BUILD_MS, buildCity } from "./story-helpers";

/* G-1989: what a load or an import came to is told on the title, where there is no HUD, and what the game says stays with it. */

let g: Game;
beforeAll(buildCity, CITY_BUILD_MS);
beforeEach(() => {
  vi.useFakeTimers();
  g = mountGame({ seed: 5 });
});
afterEach(() => {
  unmountGame();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const titles = () => [...document.querySelectorAll(".toast__title")].map((t) => t.textContent);
const file = () => encodeSave(g.session.saves.snapshot());

describe("messages of a save on the title (G-1989)", () => {
  it.each([
    ["a load the storage fails", "Couldn't load the game", () => (vi.spyOn(g.persistence, "load").mockRejectedValue(new Error("no disk")), g.session.saves.loadAsync("slot-1"))],
    ["a file that is no save", "Could not import the file", () => g.session.saves.importAsync("{}")],
    ["a file imported", "Save imported", () => g.session.saves.importAsync(file())],
  ])("%s: told once, and gone by itself", async (_, title, act_) => {
    await act(async () => void (await act_()));
    expect(screen.getByTestId("title-screen")).toBeTruthy();
    expect(titles()).toEqual([title]);
    act(() => void vi.advanceTimersByTime(TOAST_MS));
    expect(titles()).toEqual([]);
  });

  it("the way to the title leaves the game's messages behind", async () => {
    run(() => g.session.newGame());
    expect(titles()).not.toEqual([]);
    run(() => g.session.intents.quitToTitle());
    expect(titles()).toEqual([]);
  });

  it("a new game takes the title's message down for its own", async () => {
    await act(async () => void (await g.session.saves.importAsync("{}")));
    run(() => g.session.newGame());
    expect(titles()).toEqual(["Krakowskie Przedmieście"]);
  });

  it("a game loaded is told when it is on, not behind the loading screen", async () => {
    await g.persistence.save("slot-1", g.session.saves.snapshot());
    let ready = () => {};
    (g.render as RenderPort).prepare = () => new Promise<void>((done) => void (ready = done));
    await act(async () => void (await g.session.saves.loadAsync("slot-1")));
    expect(screen.getByTestId("loading-screen")).toBeTruthy();
    expect(titles()).toEqual([]);
    await act(async () => ready());
    expect(screen.getByTestId("hud")).toBeTruthy();
    expect(titles()).toEqual(["Game loaded"]);
  });
});
