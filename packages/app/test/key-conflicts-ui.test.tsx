// @vitest-environment jsdom
import { cleanup, fireEvent, render as mount } from "@testing-library/react";
import { DEFAULT_KEYMAP } from "@seki/engine";
import { GameUi, RESERVED_KEYS, type UiIntents, patchUi } from "@seki/ui";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { bindHotkeys } from "../src/hotkeys";
import { PANEL_TRAITS, type PanelId } from "../src/panels";
import { type Game, mountGame, run, unmountGame } from "./game-ui";
import { JOB_CARD, fillBag, openPanel } from "./open-panel";
import { CITY_BUILD_MS, buildCity } from "./story-helpers";

/*
 * No default key does two things with one press (G-1982: B sounded the horn and changed the station). What a
 * press does is read off the running UI and the system keys, not off a list, and added to what the key map
 * makes of it; on foot, at the wheel and under every panel.
 */

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((l) => `Key${l}`);
const DIGITS = [..."0123456789"].flatMap((d) => [`Digit${d}`, `Numpad${d}`]);
const OTHERS = ["Escape", "Enter", "Space", "Tab", "Backspace", "BracketLeft", "BracketRight", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "AltLeft", "ControlLeft", "F5", "F9"];
const CODES = [...new Set([...LETTERS, ...DIGITS, ...OTHERS, ...Object.values(DEFAULT_KEYMAP).flat()])];
/** The keys the UI and the system listen to, for the ten panels: under them the key map is off, and each press is a React render. */
const UI_CODES = [...RESERVED_KEYS, ...DEFAULT_KEYMAP.wait, ...DEFAULT_KEYMAP.interact, ...DEFAULT_KEYMAP.horn, "Enter", "Space", "BracketLeft", "BracketRight", "ArrowUp", "ArrowDown", "Digit1"];

/** The car's own actions: nothing on foot. */
const CAR_ONLY = new Set(["horn", "signalLeft", "signalRight"]);
/** What the key map makes of a press; the wait key is the UI's to read, so it is counted there. */
const actionsOf = (code: string, driving: boolean): string[] =>
  Object.entries(DEFAULT_KEYMAP)
    .filter(([action, codes]) => action !== "wait" && (driving || !CAR_ONLY.has(action)) && codes.includes(code))
    .map(([action]) => action);

/** Calls that report what is on screen, not something the player did. */
const REPORTS = new Set(["setPreviewViewport", "readThread"]);

let release: (() => void) | null = null;

/** A running game whose UI and system keys write down what each press asks of it, and do none of it. */
const start = (): { game: Game; press: (code: string) => string[] } => {
  const game = mountGame({ seed: 7 });
  run(() => game.session.newGame());
  game.step(1);
  fillBag(game.session);
  cleanup();
  let asked: string[] = [];
  const intents = new Proxy(game.session.intents, {
    get: (_, name) => () => {
      if (!REPORTS.has(String(name))) asked.push(String(name));
    },
  }) as UiIntents;
  const note = (name: string) => () => void asked.push(name);
  const quiet = () => {};
  const heard: (readonly [string, EventListener])[] = [];
  const target = { addEventListener: (type: string, f: EventListener) => void (heard.push([type, f]), window.addEventListener(type, f)) };
  const { session } = game;
  const system = {
    get screen() {
      return session.screen;
    },
    get inControl() {
      return session.inControl;
    },
    // As the session's own pause: only in play (`SessionFlow.pause`).
    pause: () => void (session.inControl && asked.push("pause")),
    resume: note("resume"),
    saves: { saveAsync: () => Promise.resolve(asked.push("save") > 0), loadAsync: () => Promise.resolve(asked.push("load") > 0) },
  };
  bindHotkeys({ window: target as unknown as Window, document: new EventTarget() as Document }, system, { locked: false, requestPointerLock: quiet, releasePointerLock: quiet }, { unlock: quiet, startAmbience: quiet }, { touch: false, reference: false });
  release = () => heard.forEach(([type, f]) => window.removeEventListener(type, f));
  mount(<GameUi store={game.ui} intents={intents} />);
  const press = (code: string): string[] => {
    asked = [];
    const { characterTab } = game.ui.getState();
    fireEvent.keyDown(document.activeElement ?? window, { code, key: code.startsWith("Key") ? code.slice(3).toLowerCase() : code });
    const done = asked;
    asked = [];
    // The character menu turns in the store before the app is asked: back to what the app has open.
    run(() => patchUi(game.ui, { characterTab }));
    return done;
  };
  return { game, press };
};

const doubled = (of: (code: string) => string[], codes = CODES): Record<string, string[]> => Object.fromEntries(codes.map((c) => [c, of(c)] as const).filter(([, does]) => does.length > 1));

beforeAll(buildCity, CITY_BUILD_MS);
afterEach(() => {
  release?.();
  release = null;
  unmountGame();
});

describe("one default key, one thing (G-1982)", () => {
  it.each([
    ["on foot", false],
    ["at the wheel", true],
  ])("%s", (_, driving) => {
    const { press } = start();
    const heard = new Map(CODES.map((code) => [code, press(code)] as const));
    const does = (code: string) => [...actionsOf(code, driving), ...heard.get(code)!];
    expect(doubled(does)).toEqual({});
    // Nor can the player bind a second thing to a key the UI hears: it is kept out of the bindings, or is one (the wait).
    expect(CODES.filter((code) => heard.get(code)!.length > 0 && !RESERVED_KEYS.has(code) && !DEFAULT_KEYMAP.wait.includes(code))).toEqual([]);
    // The guard hears the UI's keys: the radio on N, the menu, the phone, the pause and the wait.
    expect(["KeyN", "KeyI", "KeyT", "KeyP", "KeyL", "KeyB"].map(does)).toEqual([["nextRadioStation"], ["openCharacterScreen"], ["openPhone"], ["pause"], ["openWait"], driving ? ["horn"] : []]);
  });

  it("under every panel, where the key map is off, with a paid job's card on screen (G-1984)", () => {
    const { game, press } = start();
    const { session } = game;
    const found: Partial<Record<PanelId, Record<string, string[]>>> = {};
    for (const panel of Object.keys(PANEL_TRAITS) as PanelId[]) {
      run(() => openPanel(session, panel));
      run(() => patchUi(game.ui, { debrief: JOB_CARD }));
      run(() => session.render(0));
      expect(session.inControl, `${panel} is up`).toBe(false);
      const twice = doubled(press, UI_CODES);
      if (Object.keys(twice).length > 0) found[panel] = twice;
      run(() => {
        session["view"].closePanels();
        session["c"].metro.reset();
        session.render(0);
      });
    }
    expect(found).toEqual({});
  });
});
