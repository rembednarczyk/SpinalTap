import { describe, expect, it } from "vitest";
import { type EffectDescriptor, EMPTY_INPUT, type RenderPort } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { SIM_HZ } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { LINE_PACE, LinePacer, lineSeconds } from "../src/controllers/line-pace";
import { GameSession } from "../src/game-session";
import { nearKaito } from "./story-helpers";

describe("the time a line of a conversation takes (ADR-0124 §2)", () => {
  it("is a lead plus the characters at the language's pace", () => {
    const line = "x".repeat(69);
    expect(lineSeconds(line, "pl")).toBeCloseTo(0.4 + 69 / 14, 6);
    expect(lineSeconds(line, "en")).toBeCloseTo(0.4 + 69 / 15, 6);
    expect(lineSeconds(line, "pl")).toBeGreaterThan(lineSeconds(line, "en"));
  });

  it("stays within the floor and the ceiling of LINE_PACE (threshold, decision 12.12)", () => {
    // A wider ceiling or floor, or a guard taken away, moves these off the exact values.
    expect(lineSeconds("x".repeat(1000), "pl")).toBe(9);
    expect(lineSeconds("x".repeat(1000), "en")).toBe(LINE_PACE.maxSeconds);
    expect(lineSeconds("Ok.", "en")).toBe(1.5);
    expect(lineSeconds("", "pl")).toBe(LINE_PACE.minSeconds);
    // Just under the ceiling: still by its characters.
    expect(lineSeconds("x".repeat(120), "en")).toBeCloseTo(8.4, 6);
  });
});

describe("LinePacer: the lines of a step one at a time", () => {
  it("brings the lines out in order, each after its own time, and is done after the last one", () => {
    const p = new LinePacer([2, 1, 3]);
    expect([p.spoken, p.done, p.current]).toEqual([1, false, 2]);
    expect(p.tick(1.9)).toBe(false);
    expect(p.tick(0.2)).toBe(true);
    expect([p.spoken, p.current]).toEqual([2, 1]);
    p.tick(1);
    expect(p.spoken).toBe(3);
    p.tick(2.8);
    expect(p.done).toBe(false);
    p.tick(0.2);
    expect([p.spoken, p.done]).toEqual([3, true]);
    expect(p.tick(5)).toBe(false);
  });

  it("skips one line, or straight to the end, and nothing once done", () => {
    const p = new LinePacer([5, 5, 5]);
    p.tick(4);
    expect(p.skip()).toBe(true);
    // The next line starts its time from naught.
    p.tick(4.9);
    expect(p.spoken).toBe(2);
    expect(p.skipAll()).toBe(true);
    expect([p.spoken, p.done]).toEqual([3, true]);
    expect(p.skip()).toBe(false);
    expect(p.skipAll()).toBe(false);
    const last = new LinePacer([5]);
    expect(last.skip()).toBe(true);
    expect([last.spoken, last.done]).toEqual([1, true]);
  });

  it("has nothing to say for a step without lines: done at once", () => {
    const p = new LinePacer([]);
    expect([p.spoken, p.done]).toEqual([0, true]);
  });
});

const audio = { play() {}, stopAll() {} };

/** Seki in front of Kaito with the talk open (his first meeting: three lines of his and one of narration). */
const talkToKaito = (locale: "en" | "pl" = "en") => {
  const effects: EffectDescriptor[] = [];
  const render: RenderPort = { spawn() {}, updateTransform() {}, despawn() {}, clear() {}, setCameraMode() {}, attachCamera() {}, playEffect: (e) => effects.push(e), setAppearance() {} };
  const ui = createUiStore();
  const session = new GameSession({ render, audio, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 7, now: () => new Date(2026, 9, 27, 21, 0) });
  session.newGame();
  session.intents.changeSettings({ locale });
  const player = session.sim.player()!;
  const [x, z, yaw] = nearKaito(session);
  player.position = { x, y: 0, z };
  player.prevPosition = player.position;
  player.yaw = yaw;
  session.step(EMPTY_INPUT);
  session.step({ ...EMPTY_INPUT, interact: true });
  const vm = () => ui.getState().dialogue!;
  const talks = () => effects.filter((e): e is Extract<EffectDescriptor, { kind: "talk" }> => e.kind === "talk");
  const steps = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds * SIM_HZ); i++) session.step(EMPTY_INPUT);
  };
  return { session, ui, vm, talks, steps };
};

describe("a conversation said line by line (ADR-0124, sessions without a renderer)", () => {
  it("opens on the first line and brings the next one after the time it takes to say it", () => {
    const { vm, steps } = talkToKaito();
    const lines = vm().lines;
    expect(lines.length).toBeGreaterThan(2);
    expect(vm()).toMatchObject({ spoken: 1, speaking: true });
    const first = lineSeconds(lines[0]!.text, "en");
    steps(first - 0.1);
    expect(vm().spoken).toBe(1);
    steps(0.2);
    expect(vm()).toMatchObject({ spoken: 2, speaking: true });
  });

  it("is speaking till the last line has had its time: the options wait for the end", () => {
    const { vm, steps } = talkToKaito();
    const total = vm().lines.reduce((s, l) => s + lineSeconds(l.text, "en"), 0);
    steps(total - 0.2);
    expect(vm()).toMatchObject({ spoken: vm().lines.length, speaking: true });
    steps(0.3);
    expect(vm().speaking).toBe(false);
    expect(vm().choices.length).toBeGreaterThan(0);
  });

  it("skips one line at a time, the last skip ending the step; holding skips the next step at once", () => {
    const { session, vm } = talkToKaito();
    const n = vm().lines.length;
    for (let i = 2; i <= n; i++) {
      session.intents.skipLine();
      expect(vm()).toMatchObject({ spoken: i, speaking: true });
    }
    session.intents.skipLine();
    expect(vm()).toMatchObject({ spoken: n, speaking: false });
    session.intents.choose(0);
    expect(vm()).toMatchObject({ spoken: 1, speaking: true });
    session.intents.skipLines();
    expect(vm()).toMatchObject({ spoken: vm().lines.length, speaking: false });
  });

  it("moves the partner's mouth for each of its own lines, for that line's time, and stops it on a skip to the end", () => {
    const { session, vm, talks } = talkToKaito();
    const lines = vm().lines;
    expect(talks().at(-1)?.seconds).toBeCloseTo(lineSeconds(lines[0]!.text, "en"), 6);
    session.intents.skipLine();
    // The second line is narration: the mouth stops.
    expect(lines[1]!.speaker).toBeNull();
    expect(talks().at(-1)?.seconds).toBe(0);
    session.intents.skipLine();
    expect(talks().at(-1)?.seconds).toBeCloseTo(lineSeconds(lines[2]!.text, "en"), 6);
    session.intents.skipLines();
    expect(talks().at(-1)?.seconds).toBe(0);
  });

  it("times the lines in the player's language", () => {
    const { vm, steps } = talkToKaito("pl");
    const first = lineSeconds(vm().lines[0]!.text, "pl");
    expect(first).not.toBeCloseTo(lineSeconds(vm().lines[0]!.text, "en"), 2);
    steps(first - 0.1);
    expect(vm().spoken).toBe(1);
    steps(0.2);
    expect(vm().spoken).toBe(2);
  });
});
