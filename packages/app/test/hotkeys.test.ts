import { beforeEach, describe, expect, it } from "vitest";
import { type HotkeyInput, type HotkeyOptions, type HotkeySession, bindHotkeys } from "../src/hotkeys";

/** The system keys and the pointer lock's pause, out of `main.tsx` (god object hunt 22.12, H8). */

let calls: string[];
let screen: HotkeySession["screen"];
let inControl: boolean;
let locked: boolean;
let win: EventTarget;
let doc: EventTarget;

const bind = (options: Partial<HotkeyOptions> = {}): void => {
  const note = (name: string) => () => void calls.push(name);
  const session: HotkeySession = {
    get screen() {
      return screen;
    },
    get inControl() {
      return inControl;
    },
    pause: note("pause"),
    resume: note("resume"),
    saves: {
      saveAsync: (slot) => Promise.resolve(calls.push(`save ${slot}`) > 0),
      loadAsync: (slot) => Promise.resolve(calls.push(`load ${slot}`) > 0),
    },
  };
  const input: HotkeyInput = {
    get locked() {
      return locked;
    },
    requestPointerLock: note("lock"),
    releasePointerLock: note("release"),
  };
  const audio = { unlock: note("unlock"), startAmbience: note("ambience") };
  bindHotkeys({ window: win as unknown as Window, document: doc as unknown as Document }, session, input, audio, { touch: false, reference: false, ...options });
};

/** Presses a key; returns whether the browser's own action was stopped. */
const press = (code: string, repeat = false): boolean => {
  const e = Object.assign(new Event("keydown", { cancelable: true }), { code, repeat });
  win.dispatchEvent(e);
  return e.defaultPrevented;
};

beforeEach(() => {
  calls = [];
  screen = "playing";
  inControl = true;
  locked = false;
  win = new EventTarget();
  doc = new EventTarget();
});

describe("bindHotkeys", () => {
  it("saves on F5 and loads on F9 in the browser's place", () => {
    bind();
    expect(press("F5")).toBe(true);
    expect(press("F9")).toBe(true);
    expect(calls).toEqual(["unlock", "save quick", "unlock", "load quick"]);
  });

  it("lets any other key only wake the sound", () => {
    bind();
    expect(press("KeyW")).toBe(false);
    expect(calls).toEqual(["unlock"]);
  });

  it("pauses and resumes on Esc, which the pointer lock takes for itself", () => {
    bind();
    press("Escape");
    screen = "paused";
    press("Escape");
    screen = "playing";
    locked = true;
    press("Escape");
    expect(calls).toEqual(["unlock", "pause", "unlock", "resume", "unlock"]);
  });

  it("leaves an Esc a panel took, and one held down, out of the pause (G-1953)", () => {
    const panel = (e: Event): void => e.preventDefault();
    win.addEventListener("keydown", panel);
    bind();
    press("Escape");
    win.removeEventListener("keydown", panel);
    press("Escape", true);
    screen = "paused";
    press("Escape", true);
    expect(calls).toEqual(["unlock", "unlock", "unlock"]);
    press("Escape");
    expect(calls).toEqual(["unlock", "unlock", "unlock", "unlock", "resume"]);
  });

  it("pauses on P with the pointer let go first, once a press and only in control", () => {
    bind();
    press("KeyP");
    press("KeyP", true);
    inControl = false;
    press("KeyP");
    screen = "paused";
    press("KeyP");
    expect(calls).toEqual(["unlock", "release", "pause", "unlock", "unlock", "unlock", "resume"]);
  });

  it("starts the sound and takes the pointer on a click in play", () => {
    bind();
    win.dispatchEvent(new Event("pointerdown"));
    inControl = false;
    win.dispatchEvent(new Event("pointerdown"));
    expect(calls).toEqual(["unlock", "ambience", "lock", "unlock", "ambience"]);
  });

  it("never takes the pointer on a touch screen", () => {
    bind({ touch: true });
    win.dispatchEvent(new Event("pointerdown"));
    expect(calls).toEqual(["unlock", "ambience"]);
  });

  it("pauses when the pointer is lost in play, not when it is taken, out of play or in the reference frame", () => {
    const change = (): void => void doc.dispatchEvent(new Event("pointerlockchange"));
    bind();
    change();
    expect(calls).toEqual(["pause"]);
    locked = true;
    change();
    locked = false;
    inControl = false;
    change();
    expect(calls).toEqual(["pause"]);
    doc = new EventTarget();
    inControl = true;
    bind({ reference: true });
    change();
    expect(calls).toEqual(["pause"]);
  });

  it("leaves every key, the click and the pointer to the browser once the game has stopped (G-2180)", () => {
    bind({ stopped: () => true });
    for (const code of ["F5", "F9", "Escape", "KeyP"]) expect(press(code), code).toBe(false);
    win.dispatchEvent(new Event("pointerdown"));
    doc.dispatchEvent(new Event("pointerlockchange"));
    expect(calls).toEqual([]);
  });
});
