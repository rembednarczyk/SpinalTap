// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, GameUi, type UiIntents, createUiStore } from "../src";

/** The loading screen of ADR-0057: a bar and the stage under way, in the player's language. */

const intents = (): UiIntents => new Proxy({}, { get: () => vi.fn() }) as UiIntents;

afterEach(cleanup);

describe("loading screen", () => {
  it("shows the share done and the stage under way, without the HUD", () => {
    render(<GameUi store={createUiStore({ screen: "loading", loading: { progress: 0.424, stage: "city" } })} intents={intents()} />);
    expect(screen.getByTestId("loading-screen")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("42");
    expect(screen.getByTestId("loading-stage").textContent).toBe("Streets round you");
    expect(screen.queryByTestId("hud")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("speaks Polish with the Polish setting", () => {
    const store = createUiStore({ screen: "loading", loading: { progress: 1, stage: "shaders" }, settings: { ...DEFAULT_SETTINGS, locale: "pl" } });
    render(<GameUi store={store} intents={intents()} />);
    expect(screen.getByRole("heading").textContent).toBe("Wczytywanie");
    expect(screen.getByTestId("loading-stage").textContent).toBe("Shadery");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
  });

  it("follows the store and clamps what it is given", () => {
    const store = createUiStore({ screen: "loading" });
    render(<GameUi store={store} intents={intents()} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
    expect(screen.getByTestId("loading-stage").textContent?.trim()).toBe("");
    store.setState({ loading: { progress: 1.7, stage: "models" } });
    return Promise.resolve().then(() => {
      expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
      expect(screen.getByTestId("loading-stage").textContent).toBe("Characters and weapons");
    });
  });

  it("names the map's tiles that did not load, with a retry and the way to the title (ADR-0115 B3c6d3)", () => {
    const own = { retryLoading: vi.fn(), quitToTitle: vi.fn() };
    const ui = new Proxy(own, { get: (t, k) => (k in t ? t[k as keyof typeof t] : vi.fn()) }) as unknown as UiIntents;
    render(<GameUi store={createUiStore({ screen: "loading", loading: { progress: 0, stage: "tiles", failed: ["9_0", "10_1"] } })} intents={ui} />);
    expect(screen.getByTestId("loading-stage").textContent).toBe("Map");
    expect(screen.getByTestId("loading-failed").textContent).toContain("The map round you did not load (tiles 9_0, 10_1).");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(own.retryLoading).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Main menu" }));
    expect(own.quitToTitle).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["en", false, "The game did not load.", "Try again", "Main menu"],
    ["pl", false, "Nie udało się wczytać gry.", "Spróbuj ponownie", "Menu główne"],
    // The notice of a new map stands in for the tiles' names only: a save that will not load is another matter.
    ["en", true, "The game did not load.", "Try again", "Main menu"],
  ] as const)("has a retry and the way to the title for a failure that names no tile (G-1988): %s, map updated %s", (locale, mapUpdated, text, retry, title) => {
    const own = { retryLoading: vi.fn(), quitToTitle: vi.fn() };
    const ui = new Proxy(own, { get: (t, k) => (k in t ? t[k as keyof typeof t] : vi.fn()) }) as unknown as UiIntents;
    render(<GameUi store={createUiStore({ screen: "loading", mapUpdated, loading: { progress: 0, stage: "tiles", failed: [] }, settings: { ...DEFAULT_SETTINGS, locale } })} intents={ui} />);
    expect(screen.getByTestId("loading-failed").querySelector("p")!.textContent).toBe(text);
    fireEvent.click(screen.getByRole("button", { name: retry }));
    expect(own.retryLoading).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: title }));
    expect(own.quitToTitle).toHaveBeenCalledTimes(1);
  });

  it("puts up the notice of a map deployed anew over the game, and in place of the tiles that would not come (ADR-0115 B3c8d4)", () => {
    const own = { reload: vi.fn(), retryLoading: vi.fn() };
    const ui = new Proxy(own, { get: (t, k) => (k in t ? t[k as keyof typeof t] : vi.fn()) }) as unknown as UiIntents;
    const store = createUiStore({ screen: "playing", mapUpdated: true });
    render(<GameUi store={store} intents={ui} />);
    expect(screen.getByTestId("map-updated").textContent).toContain("The city map has been updated. Save your game and reload the page.");
    expect(screen.getByTestId("hud")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect(own.reload).toHaveBeenCalledTimes(1);
    cleanup();
    // The tiles that would not come: the notice stands for their names and the retry, which would not bring them.
    render(<GameUi store={createUiStore({ screen: "loading", mapUpdated: true, loading: { progress: 0, stage: "tiles", failed: ["9_0"] }, settings: { ...DEFAULT_SETTINGS, locale: "pl" } })} intents={ui} />);
    expect(screen.queryByTestId("loading-failed")).toBeNull();
    expect(screen.getByTestId("map-updated").textContent).toContain("Mapa miasta została zaktualizowana. Zapisz grę i przeładuj stronę.");
    fireEvent.click(screen.getByRole("button", { name: "Przeładuj" }));
    expect(own.reload).toHaveBeenCalledTimes(2);
    expect(own.retryLoading).not.toHaveBeenCalled();
  });

  it("shows no notice while the map is the one the game opened", () => {
    render(<GameUi store={createUiStore({ screen: "loading", loading: { progress: 0, stage: "tiles", failed: ["9_0"] } })} intents={intents()} />);
    expect(screen.queryByTestId("map-updated")).toBeNull();
    expect(screen.getByTestId("loading-failed")).toBeTruthy();
  });

  it("is gone once the game plays", () => {
    render(<GameUi store={createUiStore({ screen: "playing" })} intents={intents()} />);
    expect(screen.queryByTestId("loading-screen")).toBeNull();
  });
});
