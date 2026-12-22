import { describe, expect, it } from "vitest";
import { DEFAULT_KEYMAP } from "@seki/engine";
import { CONTROL_LABELS, bindKey, controlsVm, keymapFor } from "../src/controls";

describe("key bindings", () => {
  it("lists every remappable control with its default keys", () => {
    const rows = controlsVm({});
    expect(rows.map((r) => r.action)).toEqual(CONTROL_LABELS.map(([a]) => a));
    expect(rows.find((r) => r.action === "jump")?.codes).toEqual(["Space"]);
    expect(keymapFor({})).toEqual(DEFAULT_KEYMAP);
  });

  it("binds a key to one control only and keeps just the changes", () => {
    const b = bindKey({}, "jump", "KeyF");
    // F leaves interact (E stays), jump is F alone.
    expect(b).toEqual({ jump: ["KeyF"], interact: ["KeyE"] });
    expect(keymapFor(b).jump).toEqual(["KeyF"]);
    // Binding a default back drops the override.
    expect(bindKey(b, "jump", "Space")).toEqual({ interact: ["KeyE"] });
    expect(bindKey({}, "notAnAction", "KeyZ")).toEqual({});
  });

  it("takes a key the game has since kept for itself off a saved binding (G-1982: N, the radio's)", () => {
    // Bound to N before N was the radio's: its default is back, the other key of a pair stays.
    expect(keymapFor({ jump: ["KeyN"] }).jump).toEqual(["Space"]);
    expect(keymapFor({ interact: ["KeyN", "KeyF"] }).interact).toEqual(["KeyF"]);
    // Its default went to another control meanwhile: that one keeps it, in either order.
    for (const saved of [{ jump: ["KeyN"], crouch: ["Space"] }, { crouch: ["Space"], jump: ["KeyN"] }]) {
      expect(keymapFor(saved)).toMatchObject({ jump: [], crouch: ["Space"] });
    }
    // Two controls that lost their keys do not both take one default back.
    expect(keymapFor({ interact: ["KeyN"], jump: ["KeyT"] })).toMatchObject({ interact: ["KeyE", "KeyF"], jump: ["Space"] });
    // A control the player cleared stays cleared.
    expect(keymapFor({ jump: [] }).jump).toEqual([]);
  });
});
