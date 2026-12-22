import { afterEach, describe, expect, it, vi } from "vitest";
import { ACT_THREE_EPILOGUE, type AudioPort, type GameCommand, type RenderPort, createDomainState, seenFlag } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import type { Simulation } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { EndScreenController } from "../src/controllers/end-screen-controller";
import { GameSession } from "../src/game-session";

const render: RenderPort = {
  spawn() {},
  updateTransform() {},
  despawn() {},
  clear() {},
  setCameraMode() {},
  attachCamera() {},
  playEffect() {},
  setAppearance() {},
};
const silent: AudioPort = { play() {}, stopAll() {} };

afterEach(() => vi.restoreAllMocks());

describe("the panels' registry (H10)", () => {
  it("knows every controller of the session that can be open", () => {
    const session = new GameSession({ render, audio: silent, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore({ screen: "playing" }), story: STORY_SOURCE, seed: () => 2024, now: () => new Date(2026, 10, 1, 20, 0), scenery: false });
    const known: string[] = [];
    const unknown: string[] = [];
    for (const [name, controller] of Object.entries(session["c"])) {
      if (!("isOpen" in controller)) continue;
      expect(session.inControl).toBe(true);
      vi.spyOn(controller as { readonly isOpen: boolean }, "isOpen", "get").mockReturnValue(true);
      (session.inControl ? unknown : known).push(name);
      vi.restoreAllMocks();
    }
    expect(unknown).toEqual([]);
    expect(known.sort()).toEqual(["character", "dialogue", "endScreen", "loot", "metro", "phone", "shop", "wait"]);
  });

  it("closes the end screen without marking it seen or moving the pointer", () => {
    const domain = { ...createDomainState(), flags: [seenFlag(ACT_THREE_EPILOGUE)] };
    const commands: GameCommand[] = [];
    const sim = { domain, session: { dialogueActive: false }, enqueue: (c: GameCommand) => commands.push(c) } as unknown as Simulation;
    const ui = createUiStore();
    const calls: string[] = [];
    const endScreen = new EndScreenController({ sim: () => sim, ui, focus: { panel: () => calls.push("panel"), settle: () => calls.push("settle") } });
    endScreen.showIfDue();
    expect(ui.getState().endScreen).not.toBeNull();
    endScreen.closeSilently();
    expect(endScreen.isOpen).toBe(false);
    expect(ui.getState().endScreen).toBeNull();
    expect(commands).toEqual([]);
    expect(calls).toEqual(["panel"]);
  });
});
