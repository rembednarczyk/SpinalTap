// @vitest-environment jsdom
import { act, cleanup, fireEvent, render as mount, screen } from "@testing-library/react";
import { GameUi, PART_RETRIES, PART_RETRY_MS, type UiState, createUiStore, patchUi, pushToast, translate } from "@seki/ui";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { bindCrashWatch, crashNotice, uiErrors } from "../src/crash-watch";
import { PANEL_TRAITS, type PanelId } from "../src/panels";
import { type Game, mountGame, run } from "./game-ui";
import { JOB_CARD, fillBag, openPanel } from "./open-panel";
import { CITY_BUILD_MS, buildCity } from "./story-helpers";

/*
 * G-2190: an error thrown while one part of the UI draws took the whole of it off the page, the pause and the stopped
 * game's window with it. The real UI on a real session; a part breaks on a value of the store that throws as it is read.
 */

const BOOM = "part broke";

/** A value that throws at any read of it: whatever draws from it fails. */
const poison = <T,>(): T => new Proxy({}, { get: () => { throw new Error(BOOM); } }) as T;

/** An object whose `field` throws; the rest of it reads as ever. */
const spoil = <T extends object>(of: T, field: keyof T): T => Object.defineProperty({ ...of }, field, { get: () => { throw new Error(BOOM); }, enumerable: true });

const start = (touch = false): Game => {
  const game = mountGame({ seed: 7, touch });
  run(() => game.session.newGame());
  game.step(1);
  fillBag(game.session);
  return game;
};

const key = (code: string) => fireEvent.keyDown(document.activeElement ?? window, { code });
const hud = () => screen.queryByTestId("hud");
const pauses = (game: Game): boolean => {
  run(() => game.session.pause());
  const up = screen.queryByTestId("pause-menu") !== null;
  run(() => game.session.resume());
  return up;
};
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeAll(buildCity, CITY_BUILD_MS);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a part of the UI that throws as it draws (G-2190)", () => {
  it("the messages: only they go, and come back with room for the notice", () => {
    const game = start();
    run(() => patchUi(game.ui, { toasts: [spoil({ id: 1, kind: "system", title: "x", text: "" } as const, "title")] }));
    expect(document.querySelector(".toasts")).toBeNull();
    expect(hud()).not.toBeNull();
    expect(pauses(game)).toBe(true);
    run(() => pushToast(game.ui, { kind: "system", title: "told", text: "" }));
    wait(PART_RETRY_MS - 1);
    expect(screen.queryByText("told")).toBeNull();
    wait(1);
    expect(screen.queryByText("told")).not.toBeNull();
  });

  it("the HUD: comes back once it can be drawn, and after a few tries only with another game", () => {
    const game = start();
    const good = game.ui.getState().buffs;
    const broken = poison<UiState["buffs"]>();
    run(() => patchUi(game.ui, { buffs: broken }));
    expect(hud()).toBeNull();
    expect(document.querySelector(".toasts")).not.toBeNull();
    run(() => patchUi(game.ui, { buffs: good }));
    wait(PART_RETRY_MS);
    expect(hud()).not.toBeNull();
    // The two tries left, the last of them good.
    run(() => patchUi(game.ui, { buffs: broken }));
    wait(PART_RETRY_MS);
    run(() => patchUi(game.ui, { buffs: good }));
    wait(PART_RETRY_MS);
    expect(hud()).not.toBeNull();
    run(() => patchUi(game.ui, { buffs: broken }));
    run(() => patchUi(game.ui, { buffs: good }));
    wait(PART_RETRY_MS * 100);
    expect(hud()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    expect(pauses(game)).toBe(true);
    // Another game has all its tries.
    Object.assign(game.render, { prepare: () => new Promise(() => {}) });
    run(() => game.session.newGame());
    expect(game.session.screen).toBe("loading");
    run(() => patchUi(game.ui, { screen: "playing" }));
    expect(hud()).not.toBeNull();
    run(() => patchUi(game.ui, { buffs: broken }));
    run(() => patchUi(game.ui, { buffs: good }));
    wait(PART_RETRY_MS);
    expect(hud()).not.toBeNull();
  });

  it("three tries a second apart: past what is gone with its message, and no blink of the HUD at every error", () => {
    expect([PART_RETRIES, PART_RETRY_MS]).toEqual([3, 1000]);
  });

  /** What each window draws from, spoiled while it is up. */
  const SPOILT: Record<Exclude<PanelId, "ride">, () => Partial<UiState>> = {
    dialogue: () => ({ dialogue: poison() }),
    shop: () => ({ trade: poison() }),
    loot: () => ({ loot: poison() }),
    character: () => ({ inventory: poison() }),
    phone: () => ({ phone: poison() }),
    breach: () => ({ breach: poison() }),
    metro: () => ({ metroMap: poison() }),
    wait: () => ({ wait: poison() }),
    endScreen: () => ({ endScreen: poison() }),
  };

  it.each(Object.keys(SPOILT) as (keyof typeof SPOILT)[])("%s: closes and gives back the controls, the clock and its keys", (panel) => {
    const game = start();
    const { session, ui } = game;
    const before = ui.getState();
    run(() => openPanel(session, panel));
    expect(session.inControl).toBe(false);
    run(() => patchUi(ui, SPOILT[panel]()));
    const { trade, inventory, phone } = before;
    run(() => patchUi(ui, { trade, inventory, phone }));
    expect(session.inControl).toBe(true);
    expect(session.running).toBe(true);
    expect(ui.getState().controlBlocked).toBe(false);
    expect(hud()).not.toBeNull();
    expect(pauses(game)).toBe(true);
    game.step(2);
    expect(session["c"].panels.anyOpen("blocksControl")).toBe(false);
    expect(session.sim.session.dialogueActive).toBe(false);
    // Whole again for the next opening, its keys with it. The phone reads its threads closed too, so it waits for a try.
    wait(PART_RETRY_MS);
    if (panel === "character") key("KeyI");
    else if (panel === "phone") key("KeyT");
    else if (panel !== "endScreen") run(() => openPanel(session, panel));
    if (panel !== "endScreen") expect(PANEL_TRAITS[panel].blocksControl && session.inControl).toBe(false);
    if (panel === "shop") expect(document.querySelector(".shop")).not.toBeNull();
    if (panel === "character") expect(document.querySelector(".inv, .character, [data-pad-nav]")).not.toBeNull();
  });

  it("the bag that will not draw at all: every opening is a new try, and none holds the game", () => {
    const game = start();
    const { inventory } = game.ui.getState();
    run(() => patchUi(game.ui, { inventory: poison() }));
    for (let i = 0; i < PART_RETRIES + 3; i++) {
      key("KeyI");
      expect(game.ui.getState().characterTab).toBeNull();
      expect(game.session.running && game.session.inControl).toBe(true);
      expect(hud()).not.toBeNull();
    }
    run(() => patchUi(game.ui, { inventory }));
    key("KeyI");
    expect(game.session.characterScreenOpen).toBe(true);
    // Nor do they use up the tries of the window while it is closed, when nobody opens it.
    const { ammo } = game.ui.getState();
    key("KeyI");
    run(() => patchUi(game.ui, { ammo: poison() }));
    key("KeyI");
    expect(game.ui.getState().characterTab).toBeNull();
    run(() => patchUi(game.ui, { ammo }));
    wait(PART_RETRY_MS);
    key("KeyI");
    expect(game.session.characterScreenOpen).toBe(true);
  });

  it("the focus goes back to what had it before the window", () => {
    const game = start();
    const clock = screen.getByTestId("clock");
    clock.focus();
    run(() => game.session.intents.openWait());
    key("Tab");
    expect(document.activeElement).not.toBe(clock);
    run(() => patchUi(game.ui, { wait: poison() }));
    expect(document.activeElement).toBe(clock);
  });

  it("the card of a paid job over the talk that paid it: only the card goes, and the talk under it can be closed with its own", () => {
    const game = start();
    run(() => openPanel(game.session, "dialogue"));
    run(() => patchUi(game.ui, { debrief: spoil(JOB_CARD, "title") }));
    expect(game.ui.getState().debrief).toBeNull();
    expect(game.ui.getState().dialogue).not.toBeNull();
    run(() => patchUi(game.ui, { debrief: JOB_CARD }));
    run(() => patchUi(game.ui, { dialogue: poison() }));
    expect(game.ui.getState().dialogue).toBeNull();
    expect(game.session["c"].panels.anyOpen("blocksControl")).toBe(false);
  });

  it("the phone's pad that will not draw at all: after the tries its pause alone, and the menu, the save and the way out behind it", () => {
    const game = start(true);
    const pad = () => screen.queryByTestId("touch-controls");
    const button = () => screen.queryByTestId("touch-pause");
    expect(pad()!.contains(button())).toBe(true);
    const { phone } = game.ui.getState();
    run(() => patchUi(game.ui, { phone: spoil(phone, "unread") }));
    expect(pad()).toBeNull();
    for (let i = 0; i < PART_RETRIES; i++) wait(PART_RETRY_MS);
    expect(pad()).toBeNull();
    expect(button()!.closest(".touch__top")!.closest(".ui-layer--touch")).not.toBeNull();
    fireEvent.click(button()!);
    expect(screen.queryByTestId("pause-menu")).not.toBeNull();
    // Gone under the menu, as the pad is, and back after it.
    expect(button()).toBeNull();
    run(() => game.session.resume());
    fireEvent.click(button()!);
    expect(game.session.screen).toBe("paused");
    run(() => patchUi(game.ui, { phone }));
    run(() => game.session.newGame());
    game.step(1);
    expect(game.session.screen).toBe("playing");
  });

  it("a way out that throws too: the rest of the page stands, and the error is told", () => {
    const game = start();
    const told: unknown[] = [];
    const queue = globalThis.queueMicrotask;
    vi.spyOn(globalThis, "queueMicrotask").mockImplementation((f) => queue(() => {
      try {
        f();
      } catch (error) {
        told.push(error);
      }
    }));
    game.session["c"].wait.closeWait = () => {
      throw new Error("no way out");
    };
    run(() => game.session.intents.openWait());
    expect(() => run(() => patchUi(game.ui, { wait: poison() }))).not.toThrow();
    expect(hud()).not.toBeNull();
    expect(document.querySelector(".toasts")).not.toBeNull();
    return Promise.resolve().then(() => expect(told).toEqual([new Error("no way out")]));
  });

  it("a talk that will not draw half way through it starts over with the next one", () => {
    const game = start();
    const { session, ui } = game;
    run(() => openPanel(session, "dialogue"));
    const first = ui.getState().dialogue!;
    run(() => session.intents.choose(0));
    expect(ui.getState().dialogue!.lines).not.toEqual(first.lines);
    run(() => patchUi(ui, { dialogue: poison() }));
    expect(session.narrative.inConversation).toBe(false);
    game.step(1);
    run(() => openPanel(session, "dialogue"));
    expect(ui.getState().dialogue!.lines).toEqual(first.lines);
  });

  it("the pause: back to the game, and the next press opens it", () => {
    const game = start();
    const controls = game.ui.getState().waitBlocked;
    const text = vi.spyOn(game.session.intents, "partFailed");
    run(() => {
      patchUi(game.ui, { controls: poison() });
      game.session.pause();
    });
    expect(text).toHaveBeenCalledWith("pause");
    expect(game.session.screen).toBe("playing");
    expect(controls).toBeNull();
    run(() => patchUi(game.ui, { controls: [] }));
    expect(pauses(game)).toBe(true);
  });

  it("a scene that opens by itself and will not draw does not take the controls again and again", () => {
    const game = start();
    const { session } = game;
    const opened: string[] = [];
    const c = session["c"];
    const open = c.dialogue.open.bind(c.dialogue);
    c.dialogue.open = (id) => {
      opened.push(id);
      open(id);
      patchUi(game.ui, { dialogue: poison() });
    };
    // A flashback with answers: played only once they are given.
    const remember = () => run(() => {
      const { domain } = session.sim;
      session.sim["holder"].domain = { ...domain, character: { ...domain.character, memories: ["courier_case"] } };
    });
    remember();
    for (let i = 0; i < 5; i++) game.step(1);
    expect(opened).toEqual(["recall_courier_case"]);
    expect(session.inControl).toBe(true);
    run(() => session.newGame());
    game.step(1);
    remember();
    game.step(1);
    expect(opened).toHaveLength(2);
  });

  it("the title: its list of saves that will not draw leads back to it, and after the tries to the page's reload", () => {
    const game = mountGame({ seed: 7 });
    run(() => patchUi(game.ui, { hasSaves: true, slots: poison() }));
    for (let i = 0; i <= PART_RETRIES; i++) {
      expect(screen.queryByTestId("stopped-screen")).toBeNull();
      fireEvent.click(screen.getByText(translate("en", "title.load")));
      expect(screen.queryByTestId("title-screen")).toBeNull();
      if (i < PART_RETRIES) expect(screen.queryByTestId("stopped-screen")).toBeNull();
      wait(PART_RETRY_MS);
    }
    expect(screen.getByTestId("stopped-screen").textContent).toContain(BOOM);
    run(() => game.session.newGame());
    game.step(1);
    expect(screen.queryByTestId("stopped-screen")).toBeNull();
  });

  it("death and the loading screen that will not draw: the page's reload, gone with the screen", () => {
    const game = start();
    for (const broken of [{ screen: "dead", difficulty: poison() }, { screen: "loading", loading: poison() }] as Partial<UiState>[]) {
      run(() => patchUi(game.ui, broken));
      for (let i = 0; i < PART_RETRIES; i++) wait(PART_RETRY_MS);
      expect(screen.getByTestId("stopped-screen").textContent).toContain(BOOM);
      run(() => patchUi(game.ui, { screen: "playing" }));
      expect(screen.queryByTestId("stopped-screen")).toBeNull();
      expect(hud()).not.toBeNull();
    }
  });

  it("the stopped game's window comes up whatever has failed before it", () => {
    const game = start();
    run(() => patchUi(game.ui, { toasts: [poison()], buffs: poison() }));
    run(() => patchUi(game.ui, { stopped: "the end" }));
    expect(screen.getByTestId("stopped-screen").textContent).toContain("the end");
  });
});

describe("the error of a part, told", () => {
  it("one entry in the console per ten seconds, whatever part it is from", () => {
    let now = 0;
    const reports: unknown[] = [];
    const caught = uiErrors(() => now, (e) => void reports.push(e));
    caught("a");
    now = 9_999;
    caught("b");
    expect(reports).toEqual(["a"]);
    now = 10_000;
    caught("c");
    expect(reports).toEqual(["a", "c"]);
  });

  it("the player sees the notice of the crash watch, also when it was the messages that broke", () => {
    const ui = createUiStore({ screen: "playing" });
    const thrown: unknown[] = [];
    const on = new Map<string, (e: Event) => void>();
    const win = { addEventListener: (t: string, l: (e: Event) => void) => void on.set(t, l), removeEventListener: () => {} };
    bindCrashWatch(win as never, { addEventListener() {}, removeEventListener() {} }, () => 0, crashNotice(ui, "v1"));
    const intents = { partFailed: () => patchUi(ui, { toasts: [] }) } as never;
    mount(<GameUi store={ui} intents={intents} />, { onCaughtError: uiErrors(() => 0, (e) => void thrown.push(e)) } as never);
    act(() => patchUi(ui, { toasts: [poison()] }));
    expect(thrown).toHaveLength(1);
    act(() => on.get("error")!({ error: thrown[0] } as unknown as Event));
    act(() => vi.advanceTimersByTime(PART_RETRY_MS));
    expect(screen.queryByText(translate("en", "crash.error"))).not.toBeNull();
  });
});
