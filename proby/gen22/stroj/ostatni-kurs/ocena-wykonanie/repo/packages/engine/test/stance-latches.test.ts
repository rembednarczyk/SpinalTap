// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { EMPTY_INPUT, type InputFrame } from "@seki/core";
import { BrowserInput } from "../src/input/browser-input";
import { type ButtonMode, InputLatches } from "../src/input/keymap";

/**
 * Crouch and sprint (the user's decision of 29.11): a stance priority as in stealth games. In a
 * crouch the sprint button does nothing, she stands with the crouch button or a jump; crouching
 * ends a toggled sprint and wins over a held one. "Sprint stands up from a crouch" in the
 * control settings brings back a sprint press that drops a toggled crouch.
 */
const latches = (crouch: ButtonMode, sprint: ButtonMode, sprintLiftsCrouch?: boolean) => {
  const l = new InputLatches();
  l.setModes({ aim: "hold", crouch, sprint, ...(sprintLiftsCrouch === undefined ? {} : { sprintLiftsCrouch }) });
  return l;
};

const fwd: InputFrame = { ...EMPTY_INPUT, moveZ: 1 };
const stance = (f: InputFrame) => ({ crouch: f.crouch, sprint: f.sprint });
const CROUCHED = { crouch: true, sprint: false };
const RUNNING = { crouch: false, sprint: true };
const WALKING = { crouch: false, sprint: false };

/** A toggled crouch: one tick with the button down, then up. */
const tapCrouch = (l: InputLatches, f: InputFrame = fwd) => {
  const down = l.apply({ ...f, crouch: true });
  return { down, up: l.apply(f) };
};

describe("crouch over sprint, sprint does not stand her up (default)", () => {
  for (const sprint of ["toggle", "hold"] as const) {
    it(`toggled crouch, ${sprint} sprint: the sprint button keeps her down, the crouch button stands her up walking`, () => {
      const l = latches("toggle", sprint);
      tapCrouch(l);
      expect(stance(l.apply({ ...fwd, sprint: true }))).toEqual(CROUCHED);
      expect(stance(l.apply(sprint === "toggle" ? fwd : { ...fwd, sprint: true }))).toEqual(CROUCHED);
      const up = tapCrouch(l, sprint === "toggle" ? fwd : { ...fwd, sprint: true }).up;
      // A sprint pressed in a crouch latched nothing; a held one runs again once she is up.
      expect(stance(up)).toEqual(sprint === "toggle" ? WALKING : RUNNING);
    });

    it(`held crouch, ${sprint} sprint: the crouch wins while held, a sprint pressed in it latches nothing`, () => {
      const l = latches("hold", sprint);
      expect(stance(l.apply({ ...fwd, crouch: true, sprint: true }))).toEqual(CROUCHED);
      expect(stance(l.apply({ ...fwd, crouch: true, sprint: sprint === "hold" }))).toEqual(CROUCHED);
      expect(stance(l.apply({ ...fwd, sprint: sprint === "hold" }))).toEqual(sprint === "toggle" ? WALKING : RUNNING);
    });
  }

  it("a jump still drops a toggled crouch", () => {
    for (const lifts of [false, true]) {
      const l = latches("toggle", "toggle", lifts);
      tapCrouch(l);
      expect(l.apply({ ...fwd, jump: true }).crouch).toBe(false);
      expect(l.apply(fwd).crouch).toBe(false);
    }
  });

  it("is the default when the settings do not say", () => {
    const l = latches("toggle", "toggle");
    tapCrouch(l);
    expect(stance(l.apply({ ...fwd, sprint: true }))).toEqual(CROUCHED);
  });
});

describe("crouching out of a run", () => {
  for (const crouch of ["toggle", "hold"] as const) {
    it(`${crouch} crouch ends a toggled sprint, which stays off once she stands`, () => {
      const l = latches(crouch, "toggle");
      l.apply({ ...fwd, sprint: true });
      expect(stance(l.apply(fwd))).toEqual(RUNNING);
      expect(stance(l.apply({ ...fwd, crouch: true }))).toEqual(CROUCHED);
      // Toggled: the crouch lasts (before 29.11 the latched sprint dropped it at once).
      expect(stance(l.apply({ ...fwd, crouch: crouch === "hold" }))).toEqual(CROUCHED);
      const up = crouch === "toggle" ? tapCrouch(l).up : l.apply(fwd);
      expect(stance(up)).toEqual(WALKING);
    });

    it(`${crouch} crouch wins over a held sprint while it lasts, then she runs on`, () => {
      const l = latches(crouch, "hold");
      const run = { ...fwd, sprint: true };
      expect(stance(l.apply(run))).toEqual(RUNNING);
      expect(stance(l.apply({ ...run, crouch: true }))).toEqual(CROUCHED);
      expect(stance(l.apply({ ...run, crouch: crouch === "hold" }))).toEqual(CROUCHED);
      const up = crouch === "toggle" ? tapCrouch(l, run).up : l.apply(run);
      expect(stance(up)).toEqual(RUNNING);
    });
  }
});

describe("with 'Sprint stands up from a crouch' on", () => {
  for (const sprint of ["toggle", "hold"] as const) {
    it(`a ${sprint} sprint press drops a toggled crouch and she runs`, () => {
      const l = latches("toggle", sprint, true);
      tapCrouch(l);
      expect(stance(l.apply({ ...fwd, sprint: true }))).toEqual(RUNNING);
      expect(stance(l.apply({ ...fwd, sprint: sprint === "hold" }))).toEqual(RUNNING);
    });

    it(`a held crouch still wins over a ${sprint} sprint`, () => {
      const l = latches("hold", sprint, true);
      expect(stance(l.apply({ ...fwd, crouch: true }))).toEqual(CROUCHED);
      expect(stance(l.apply({ ...fwd, crouch: true, sprint: true }))).toEqual(CROUCHED);
    });
  }

  it("crouching while a sprint is held keeps her down: only a new press stands her up", () => {
    const l = latches("toggle", "hold", true);
    const run = { ...fwd, sprint: true };
    l.apply(run);
    expect(stance(l.apply({ ...run, crouch: true }))).toEqual(CROUCHED);
    expect(stance(l.apply(run))).toEqual(CROUCHED);
    l.apply(fwd);
    expect(stance(l.apply(run))).toEqual(RUNNING);
  });

  it("a crouch pressed in the same tick as a sprint wins", () => {
    const l = latches("toggle", "toggle", true);
    l.apply(fwd);
    expect(stance(l.apply({ ...fwd, crouch: true, sprint: true }))).toEqual(CROUCHED);
    expect(stance(l.apply(fwd))).toEqual(CROUCHED);
  });
});

describe("crouch and sprint on touch (the stick sprints at full deflection)", () => {
  let input: BrowserInput | null = null;
  afterEach(() => input?.dispose());

  const touch = (sprintLiftsCrouch: boolean) => {
    input = new BrowserInput(document.createElement("canvas"));
    input.enabled = true;
    input.setButtonModes({ aim: "toggle", crouch: "toggle", sprint: "hold", sprintLiftsCrouch });
    const pad = input.virtualPad;
    pad.press("crouch");
    input.poll();
    pad.release("crouch");
    return { i: input, pad };
  };

  it("pushing the stick fully keeps a toggled crouch by default", () => {
    const { i, pad } = touch(false);
    pad.setStick(0, 1);
    expect(stance(i.poll())).toEqual(CROUCHED);
    expect(stance(i.poll())).toEqual(CROUCHED);
  });

  it("with the setting on, pushing the stick fully stands her up running", () => {
    const { i, pad } = touch(true);
    pad.setStick(0, 1);
    expect(stance(i.poll())).toEqual(RUNNING);
  });
});
