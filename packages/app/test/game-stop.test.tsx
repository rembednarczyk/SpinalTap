// @vitest-environment jsdom
import { act, fireEvent, screen } from "@testing-library/react";
import type { MenuKey } from "@seki/engine";
import { patchUi, translate } from "@seki/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { drawMenu, drawPicture, gameLoop } from "../src/game-frame";
import { runFrames } from "../src/game-stop";
import { bindHotkeys } from "../src/hotkeys";
import { mountGame, run, unmountGame } from "./game-ui";
import { openPanel } from "./open-panel";
import { CITY_BUILD_MS, buildCity, frame } from "./story-helpers";

/*
 * G-2180: an error in one frame no longer ends the picture, and one in every frame ends it with the truth. The page's
 * frames on the real session and UI, with the engine's loop as Babylon's: a frame that throws is its last.
 */

/** Babylon's `_renderLoop`: the next frame is asked for only after this one came back. */
const babylonLoop = () => {
  const loops: (() => void)[] = [];
  let queued = false;
  return {
    scenes: [],
    currentRenderPassId: 0,
    restoreDefaultFramebuffer: () => {},
    get alive() {
      return queued;
    },
    runRenderLoop: (f: () => void) => {
      loops.push(f);
      queued = true;
    },
    stopRenderLoop: (f?: () => void) => {
      if (!f) loops.length = 0;
      else if (loops.includes(f)) loops.splice(loops.indexOf(f), 1);
      if (loops.length === 0) queued = false;
    },
    turn: () => {
      if (!queued) return;
      queued = false;
      for (const f of [...loops]) f();
      queued = loops.length > 0;
    },
  };
};

/** The page's listeners, gone after each test with its game. */
let gone = new AbortController();
const heardOn = (target: EventTarget) => ({ addEventListener: (type: string, l: EventListener) => target.addEventListener(type, l, { signal: gone.signal }) });

const page = (touch = false) => {
  const game = mountGame({ seed: 7, touch });
  const { session, ui } = game;
  const engine = babylonLoop();
  const calls: string[] = [];
  const pad: MenuKey[] = [];
  const input = {
    enabled: true,
    polls: 0,
    broken: false,
    releasePointerLock: () => void calls.push("release"),
    poll: () => {
      input.polls++;
      if (input.broken) throw new Error("no pad");
      return frame();
    },
    stickAsMenuKeys: (on: boolean) => void calls.push(`stick ${on}`),
    takeMenuKeys: () => pad.splice(0),
  };
  const turns: (() => void)[] = [];
  const reports: unknown[] = [];
  const faults = { step: null as Error | null, picture: null as Error | null, scene: null as Error | null };
  /** The card's room for a frame, and the scene the page draws after the session's part. */
  const stage = {
    pacer: { canDraw: true, frames: 0, drawn: () => void stage.pacer.frames++ },
    scene: { render: () => { if (faults.scene) throw faults.scene; } },
  };
  let now = 0;
  let pictures = 0;
  const loop = gameLoop({ now: () => now }, session, {
    update: () => {
      if (faults.step) throw faults.step;
      session.step(frame());
    },
    render: (alpha) => {
      if (faults.picture) throw faults.picture;
      session.render(alpha);
      if (drawPicture(stage, session, true)) pictures++;
    },
  });
  const saves = vi.spyOn(session.saves, "saveAsync");
  bindHotkeys({ window: heardOn(window) as Window, document: heardOn(document) as Document }, session, { locked: false, requestPointerLock: () => void calls.push("lock"), releasePointerLock: () => {} }, { unlock: () => {}, startAmbience: () => void calls.push("sound on") }, { touch, reference: false, stopped: () => ui.getState().stopped !== null });
  runFrames(() => void loop.frame(), {
    engine, ui, input, session, now: () => now, next: (turn) => void turns.push(turn), report: (e) => void reports.push(e),
    audio: { stopAll: () => void calls.push("silence") },
    press: (key, code) => window.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true })),
  });
  /** `n` turns of a 60 Hz screen: the engine's frames and the page's own, the UI drawn after each. */
  const turn = (n: number) => {
    for (let i = 0; i < n; i++) {
      run(() => {
        now += 1000 / 60;
        const own = turns.splice(0);
        engine.turn();
        for (const t of own) t();
      });
    }
  };
  return { ...game, engine, calls, pad, input, reports, faults, stage, turn, turns, saves, pictures: () => pictures };
};

const window_ = () => screen.queryByTestId("stopped-screen");

beforeAll(buildCity, CITY_BUILD_MS);
afterEach(() => {
  unmountGame();
  gone.abort();
  gone = new AbortController();
  vi.restoreAllMocks();
});

describe("an error in one frame", () => {
  it.each(["step", "picture"] as const)("in the %s: that frame is lost, the steps and the picture go on, the game may be started anew", (where) => {
    const p = page();
    run(() => p.session.newGame());
    p.turn(5);
    const { tick } = p.session.sim;
    const drawn = p.pictures();
    p.faults[where] = new Error("boom");
    p.turn(1);
    expect(p.pictures()).toBe(drawn);
    p.faults[where] = null;
    p.turn(30);
    expect(p.engine.alive).toBe(true);
    expect(p.pictures()).toBe(drawn + 30);
    expect(p.session.sim.tick).toBeGreaterThanOrEqual(tick + 30);
    expect(p.reports).toEqual([new Error("boom")]);
    expect(window_()).toBeNull();
    const old = p.session.sim;
    run(() => p.session.newGame());
    p.turn(5);
    expect(p.session.sim).not.toBe(old);
    expect(p.session.screen).toBe("playing");
    expect(p.session.sim.tick).toBeGreaterThan(0);
  });

  it("behind the loading screen: the start is prepared on the frames after it and the game comes on", async () => {
    const p = page();
    /** Prepared on the page's frames, as the renderer does: over ten of them. */
    let left = 10;
    let ready = (): void => {};
    p.render.updateTransform = () => void (p.session.preparing && --left === 0 && ready());
    Object.assign(p.render, { prepare: () => new Promise<void>((done) => (ready = done)) });
    run(() => p.session.newGame());
    expect(p.session.screen).toBe("loading");
    left = 10;
    p.faults.picture = new Error("boom");
    p.turn(1);
    p.faults.picture = null;
    p.turn(10);
    await act(async () => {});
    expect(p.session.screen).toBe("playing");
  });
});

describe("the autosave asked for by a place no picture can show (G-2190)", () => {
  const AUTO = "auto";
  const inPlay = async () => {
    const p = page();
    const write = vi.spyOn(p.persistence, "save");
    run(() => p.session.newGame());
    p.turn(5);
    const autos = () => write.mock.calls.filter(([slot]) => slot === AUTO).length;
    const settle = () => act(async () => {});
    p.session.pageHidden();
    await settle();
    expect(autos()).toBe(1);
    /** The next frame's step enters the clinic, more than the cooldown of places after the last save. */
    const enter = () => {
      p.session["c"].autosave["savedTick"] = null;
      const step = p.session.step.bind(p.session);
      p.session.step = (input) => {
        p.session.step = step;
        step(input);
        p.session.bus.emit("InteriorEntered", { interiorId: "clinic" });
        step(input);
      };
    };
    return { ...p, autos, settle, enter };
  };

  it("the frame that asks is the first to fail: the last good save stays, to the stopped game and past it", async () => {
    const p = await inPlay();
    p.enter();
    p.faults.scene = new Error("no picture");
    p.turn(1);
    await p.settle();
    expect(p.reports).toHaveLength(1);
    p.session.pageHidden();
    p.turn(60 * 3);
    p.session.pageHidden();
    await p.settle();
    expect(window_()).not.toBeNull();
    expect(p.autos()).toBe(1);
  });

  it("drawn, it is written in that very frame; with no room on the card in the next one that is", async () => {
    const p = await inPlay();
    p.enter();
    p.turn(1);
    await p.settle();
    expect(p.autos()).toBe(2);
    p.enter();
    p.stage.pacer.canDraw = false;
    const { frames } = p.stage.pacer;
    p.turn(3);
    await p.settle();
    expect(p.autos()).toBe(2);
    expect(p.stage.pacer.frames).toBe(frames);
    p.stage.pacer.canDraw = true;
    p.turn(1);
    await p.settle();
    expect(p.autos()).toBe(3);
    expect(p.stage.pacer.frames).toBe(frames + 1);
  });

  it("an error with nothing asked: hidden before the next whole picture, the page writes nothing", async () => {
    const p = await inPlay();
    p.faults.scene = new Error("no picture");
    p.turn(1);
    p.faults.scene = null;
    p.stage.pacer.canDraw = false;
    // A frame that came back but drew nothing says nothing of the picture.
    p.turn(1);
    p.session.pageHidden();
    await p.settle();
    expect(p.autos()).toBe(1);
    p.stage.pacer.canDraw = true;
    p.turn(1);
    await p.settle();
    expect(p.autos()).toBe(2);
  });

  it("the reference still is drawn whatever room the card has", () => {
    const drawn: string[] = [];
    const still = { scene: { render: () => void drawn.push("scene") }, pacer: { canDraw: false, drawn: () => void drawn.push("fence") } };
    const told = { pictureDrawn: () => void drawn.push("told") };
    expect(drawPicture(still, told, false)).toBe(true);
    expect(drawPicture(still, told, true)).toBe(false);
    expect(drawn).toEqual(["scene", "told"]);
  });
});

describe("the character menu in place of the game", () => {
  it("is drawn on the whole canvas by the frame's time, once the card has room for it (ADR-0079 K2)", () => {
    const told: string[] = [];
    const pacer = { canDraw: true, drawn: () => void told.push("fence") };
    const wholeCanvas = (draw: () => void): void => {
      told.push("whole");
      draw();
      told.push("as it was");
    };
    const stage = { engine: { getDeltaTime: () => 20 }, pacer, wholeCanvas };
    const preview = { render: (dt: number) => void told.push(`menu ${dt}`) };
    drawMenu(stage, preview);
    expect(told.splice(0)).toEqual(["whole", "menu 0.02", "as it was", "fence"]);
    pacer.canDraw = false;
    drawMenu(stage, preview);
    expect(told).toEqual([]);
  });
});

describe("an error in every frame", () => {
  const stopped = (touch = false, before: (p: ReturnType<typeof page>) => void = () => {}) => {
    const p = page(touch);
    run(() => p.session.newGame());
    p.turn(5);
    before(p);
    p.faults.picture = new Error("no picture");
    p.pad.push("down", "confirm");
    p.turn(60 * 3);
    return p;
  };
  const reload = () => screen.getByRole("button");

  it("stops the game with its window, silent, the pointer free, and tries no more", () => {
    const p = stopped();
    expect(p.engine.alive).toBe(false);
    expect(window_()!.textContent).toContain(translate("en", "crash.stopped"));
    expect(window_()!.textContent).toContain("no picture");
    expect(p.calls).toEqual(["stick true", "release", "silence"]);
    expect(p.input.enabled).toBe(false);
    expect(p.reports).toHaveLength(1);
    // Nothing of the game on the page to press: no HUD, no notice that it goes on.
    expect(screen.getAllByRole("button")).toEqual([reload()]);
    const { tick } = p.session.sim;
    p.faults.picture = null;
    p.turn(60);
    expect(p.session.sim.tick).toBe(tick);
  });

  it.each(["en", "pl"] as const)("says so in the player's language: %s", (locale) => {
    const p = stopped(false, ({ ui }) => run(() => patchUi(ui, { settings: { ...ui.getState().settings, locale } })));
    for (const key of ["crash.stopped", "crash.stoppedText", "crash.reload"] as const) expect(window_()!.textContent).toContain(translate(locale, key));
    expect(p.ui.getState().stopped).toContain("no picture");
  });

  it("the keyboard: an arrow or Tab comes to the button, and the game's keys are the browser's", () => {
    const p = stopped();
    fireEvent.keyDown(window, { code: "ArrowDown", key: "ArrowDown" });
    expect(document.activeElement).toBe(reload());
    reload().blur();
    fireEvent.keyDown(window, { code: "Tab", key: "Tab" });
    expect(document.activeElement).toBe(reload());
    for (const code of ["F5", "F9", "Escape", "KeyP", "KeyT", "KeyI"]) expect(fireEvent.keyDown(window, { code }), code).toBe(true);
    fireEvent.pointerDown(window);
    expect(p.saves).not.toHaveBeenCalled();
    expect(p.calls).not.toContain("lock");
    expect(p.calls).not.toContain("sound on");
    expect(p.session.screen).toBe("playing");
  });

  it("the pad: an arrow comes to the button and A presses it, what was pressed in play does not", () => {
    const p = stopped();
    const reloads = vi.spyOn(p.session.intents, "reload");
    expect(p.pad).toEqual([]);
    expect(document.activeElement).toBe(document.body);
    p.pad.push("start", "back");
    p.turn(1);
    expect(p.session.screen).toBe("playing");
    p.pad.push("down");
    p.turn(1);
    expect(document.activeElement).toBe(reload());
    expect(reloads).not.toHaveBeenCalled();
    p.pad.push("confirm");
    p.turn(1);
    expect(reloads).toHaveBeenCalledTimes(1);
  });

  it("touch: the button, with no pad on the screen", () => {
    const p = stopped(true);
    const reloads = vi.spyOn(p.session.intents, "reload");
    expect(screen.queryByTestId("touch-controls")).toBeNull();
    fireEvent.click(reload());
    expect(reloads).toHaveBeenCalledTimes(1);
  });

  it("over a window that was up: its keys are the stopped game's", () => {
    const p = stopped(false, ({ session }) => run(() => openPanel(session, "wait")));
    expect(screen.queryByTestId("wait-window")).toBeNull();
    const { seconds } = p.session.sim.clock;
    fireEvent.keyDown(window, { code: "Enter", key: "Enter" });
    expect(p.session.sim.clock.seconds).toBe(seconds);
  });

  it("a pad that throws too ends its own reading, and the window stays", () => {
    const p = stopped();
    p.input.broken = true;
    expect(() => p.turn(1)).toThrow("no pad");
    const { polls } = p.input;
    p.turn(10);
    expect(p.input.polls).toBe(polls);
    expect(window_()).not.toBeNull();
  });
});
