import { describe, expect, it } from "vitest";
import { type EffectDescriptor, EMPTY_INPUT, type RenderPort } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { SIM_HZ } from "@seki/sim";
import { DEFAULT_SETTINGS, LINE_PACE_RANGE, type SettingsVm, createUiStore } from "@seki/ui";
import { lineSeconds } from "../src/controllers/line-pace";
import { GameSession } from "../src/game-session";
import { SETTINGS_KEY, loadSettings, sanitizeSettings, saveSettings } from "../src/settings";
import { nearKaito } from "./story-helpers";

const pace = (linePace: unknown) => sanitizeSettings({ ...DEFAULT_SETTINGS, linePace }).linePace;

describe("the line pace and the manual mode in the settings (ADR-0124 E3)", () => {
  it("defaults to 1x with the lines moving on by themselves, also for an entry saved before them", () => {
    expect([DEFAULT_SETTINGS.linePace, DEFAULT_SETTINGS.lineAutoAdvance]).toEqual([1, true]);
    expect(LINE_PACE_RANGE).toEqual([0.75, 1.5]);
    const old = { getItem: () => JSON.stringify({ volume: 0.5, rev: 3 }), setItem() {} };
    expect(loadSettings(old)).toMatchObject({ volume: 0.5, linePace: 1, lineAutoAdvance: true });
    expect(sanitizeSettings({ linePace: "fast", lineAutoAdvance: 1 })).toMatchObject({ linePace: 1, lineAutoAdvance: true });
  });

  it("holds the pace within 0.75-1.5x on both sides of each end (threshold, decision 20.12)", () => {
    expect([pace(0.74), pace(0.75), pace(0.8), pace(0.5)]).toEqual([0.75, 0.75, 0.8, 0.75]);
    expect([pace(1.45), pace(1.5), pace(1.51), pace(3)]).toEqual([1.45, 1.5, 1.5, 1.5]);
  });

  it("rounds the pace to the slider's step of 0.05", () => {
    expect([pace(1.12), pace(1.13), pace(0.97)]).toEqual([1.1, 1.15, 0.95]);
  });

  it("saves and reads both back", () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    const chosen: SettingsVm = { ...DEFAULT_SETTINGS, linePace: 1.25, lineAutoAdvance: false };
    expect(saveSettings(storage, chosen)).toBe(true);
    expect(JSON.parse(data.get(SETTINGS_KEY)!)).toMatchObject({ linePace: 1.25, lineAutoAdvance: false });
    expect(loadSettings(storage)).toMatchObject({ linePace: 1.25, lineAutoAdvance: false });
  });
});

const audio = { play() {}, stopAll() {} };

/** Seki in front of Kaito with the talk open, at the pace and the mode given. */
const talkToKaito = (settings: Partial<SettingsVm>) => {
  const effects: EffectDescriptor[] = [];
  const render: RenderPort = { spawn() {}, updateTransform() {}, despawn() {}, clear() {}, setCameraMode() {}, attachCamera() {}, playEffect: (e) => effects.push(e), setAppearance() {} };
  const ui = createUiStore();
  const session = new GameSession({ render, audio, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 7, now: () => new Date(2026, 9, 27, 21, 0) });
  session.newGame();
  session.intents.changeSettings({ locale: "en", ...settings });
  const player = session.sim.player()!;
  const [x, z, yaw] = nearKaito(session);
  player.position = { x, y: 0, z };
  player.prevPosition = player.position;
  player.yaw = yaw;
  session.step(EMPTY_INPUT);
  session.step({ ...EMPTY_INPUT, interact: true });
  const vm = () => ui.getState().dialogue!;
  const mouth = () => effects.filter((e): e is Extract<EffectDescriptor, { kind: "talk" }> => e.kind === "talk").at(-1)?.seconds;
  const steps = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds * SIM_HZ); i++) session.step(EMPTY_INPUT);
  };
  const first = lineSeconds(vm().lines[0]!.text, "en");
  return { session, vm, mouth, steps, first };
};

describe("the line pace in a conversation (ADR-0124 E3, sessions without a renderer)", () => {
  it("at 1.5x a line is over in two thirds of its time, before it would be at 1x", () => {
    const { vm, mouth, steps, first } = talkToKaito({ linePace: 1.5 });
    expect(mouth()).toBeCloseTo(first / 1.5, 6);
    steps(first / 1.5 - 0.1);
    expect(vm().spoken).toBe(1);
    steps(0.2);
    expect(vm().spoken).toBe(2);
    expect(first / 1.5 + 0.1).toBeLessThan(first);
  });

  it("at 0.75x a line stays on a third longer, past its time at 1x", () => {
    const { vm, mouth, steps, first } = talkToKaito({ linePace: 0.75 });
    expect(mouth()).toBeCloseTo(first / 0.75, 6);
    steps(first / 0.75 - 0.1);
    expect(first / 0.75 - 0.1).toBeGreaterThan(first);
    expect(vm().spoken).toBe(1);
    steps(0.2);
    expect(vm().spoken).toBe(2);
  });

  it("a pace changed in the middle of a line counts from then on", () => {
    const { session, vm, steps, first } = talkToKaito({});
    steps(first / 2);
    session.intents.changeSettings({ linePace: 1.5 });
    steps(first / 3 - 0.1);
    expect(vm().spoken).toBe(1);
    steps(0.2);
    expect(vm().spoken).toBe(2);
  });

  it("in the manual mode a line waits for Next however long, and Next moves on", () => {
    const { session, vm, mouth, steps, first } = talkToKaito({ lineAutoAdvance: false });
    // The mouth still moves for the time of the line; only the move to the next one waits.
    expect(mouth()).toBeCloseTo(first, 6);
    // Past the ceiling of the longest line (9 s at 1x).
    steps(10);
    expect(vm()).toMatchObject({ spoken: 1, speaking: true });
    session.intents.skipLine();
    expect(vm()).toMatchObject({ spoken: 2, speaking: true });
    steps(10);
    expect(vm().spoken).toBe(2);
    // Back to the automatic mode: the line being said runs its time again.
    session.intents.changeSettings({ lineAutoAdvance: true });
    const second = lineSeconds(vm().lines[1]!.text, "en");
    steps(second - 0.1);
    expect(vm().spoken).toBe(2);
    steps(0.2);
    expect(vm().spoken).toBe(3);
  });
});
