import { describe, expect, it } from "vitest";
import { PadMenuReader, REPEAT_DELAY, REPEAT_EVERY, STICK_ON, stickAim } from "../src/input/pad-menu";

/** The pad read as menu keys (ADR-0107): edges of the buttons, the D-pad and the stick as held keys that repeat. */

const pad = (pressed: readonly number[] = [], axes: readonly number[] = [0, 0, 0, 0]) => {
  const buttons = Array.from({ length: 17 }, (_, i) => pressed.includes(i));
  return { buttons, axes };
};

describe("the pad in menus (ADR-0107)", () => {
  it("gives each button once, on its press: A confirms, B goes back, the bumpers turn tabs, Start", () => {
    const r = new PadMenuReader();
    expect(r.update(pad([0]), 0.016)).toEqual(["confirm"]);
    expect(r.update(pad([0]), 0.016)).toEqual([]);
    expect(r.update(pad([]), 0.016)).toEqual([]);
    expect(r.update(pad([1, 4, 5, 9]), 0.016)).toEqual(["back", "prevTab", "nextTab", "start"]);
  });

  it("repeats a held direction after a delay, then at a steady rate, as a held key does", () => {
    const r = new PadMenuReader();
    const dt = 0.02;
    let downs = 0;
    for (let t = 0; t < REPEAT_DELAY + 3 * REPEAT_EVERY + dt / 2; t += dt) downs += r.update(pad([13]), dt).filter((k) => k === "down").length;
    expect(downs).toBe(1 + 1 + 3);
    expect(r.update(pad([]), dt)).toEqual([]);
    expect(r.update(pad([12]), dt)).toEqual(["up"]);
  });

  it("reads the left stick as a direction on its main axis, with some slack before it lets go", () => {
    const r = new PadMenuReader();
    expect(r.update(pad([], [0.3, 0.1]), 0.016)).toEqual([]);
    expect(r.update(pad([], [STICK_ON + 0.05, 0.2]), 0.016)).toEqual(["right"]);
    // Back to 0.5: still the same push, no new key.
    expect(r.update(pad([], [0.5, 0]), 0.016)).toEqual([]);
    expect(r.update(pad([], [0.1, 0]), 0.016)).toEqual([]);
    expect(r.update(pad([], [0, -0.9]), 0.016)).toEqual(["up"]);
  });

  it("starts afresh when the pad is gone", () => {
    const r = new PadMenuReader();
    r.update(pad([0]), 0.016);
    expect(r.update(null, 0.016)).toEqual([]);
    expect(r.update(pad([0]), 0.016)).toEqual(["confirm"]);
  });

  it("gives the stick's angle for the dialogue wheel, and no direction keys from it while the wheel reads it (stage 2)", () => {
    expect(stickAim([0.2, 0.1])).toBeNull();
    expect(stickAim([1, 0])).toBe(0);
    expect(stickAim([0, 1])).toBe(90);
    expect(stickAim([0, -0.8])).toBe(-90);
    const r = new PadMenuReader();
    r.stickAsKeys = false;
    expect(r.update(pad([], [0, 0.9]), 0.016)).toEqual([]);
    expect(r.aim).toBe(90);
    // The D-pad still steps the highlight.
    expect(r.update(pad([13], [0, 0.9]), 0.016)).toEqual(["down"]);
    expect(r.update(null, 0.016)).toEqual([]);
    expect(r.aim).toBeNull();
  });
});
