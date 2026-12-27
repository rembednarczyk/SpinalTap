// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import type { Locale } from "@seki/core";
import { ARENA_TEXT } from "@seki/ui/arena-text";
import { arenaPanel } from "../src/arena/arena-panel";
import { ArenaPlay, type ArenaScene, TEMPOS } from "../src/arena/arena-play";
import { SITUATION_IDS } from "../src/arena/situations";

/** The arena's player and its panel (ADR-0144): the clock of a situation played by hand. */

const STEP = 1 / 60;

/** A scene of so many steps, and what it was asked for. */
const stage = (length = 6) => {
  const log: string[] = [];
  const drawn: { view: string; at: number; seconds: number; steps: number }[] = [];
  let step = 0;
  let files: (() => void) | null = null;
  let held = false;
  const scene: ArenaScene = {
    async open(situation, hour, seed) {
      log.push([situation, hour, ...(seed === undefined ? [] : [seed])].join(" "));
      step = 0;
      if (held) await new Promise<void>((r) => (files = r));
      return length;
    },
    advance: () => {
      if (step === length) throw new Error("past the end");
      step++;
    },
    // Where the picture stands, in steps from the start.
    draw: (view, alpha, seconds, steps) => void drawn.push({ view, at: step - 1 + alpha, seconds, steps }),
  };
  const play = new ArenaPlay(scene, { situation: "stop", hour: 13 });
  return { play, log, drawn, last: () => drawn.at(-1)!, step: () => step, hold: () => (held = true), arrive: () => files!() };
};
const opened = async (length?: number) => {
  const s = stage(length);
  await s.play.open();
  return s;
};

describe("a situation played by hand", () => {
  it("opens standing at its start and plays to its end, at the game's speed", async () => {
    const { play, last, step, log } = await opened(3);
    expect([log, play.state.playing, last().at, play.state.steps]).toEqual([["stop 13"], false, 0, 3]);
    play.frame(STEP);
    expect(step()).toBe(0);
    await play.toggle();
    const at = [1, 2, 3, 4].map(() => (play.frame(STEP), last().at));
    expect(at).toEqual([expect.closeTo(1), expect.closeTo(2), expect.closeTo(3), expect.closeTo(3)]);
    expect([play.state.step, play.state.playing]).toEqual([3, false]);
  });

  it.each(TEMPOS)("at %f of the speed the picture moves as much slower, evenly, and between the steps", async (tempo) => {
    const { play, drawn, step } = await opened(12);
    play.setTempo(tempo);
    await play.toggle();
    drawn.length = 0;
    for (let i = 0; i < 10; i++) play.frame(STEP);
    drawn.forEach((d, i) => expect(d.at).toBeCloseTo((i + 1) * tempo));
    expect(drawn.reduce((s, d) => s + d.seconds, 0)).toBeCloseTo(10 * STEP * tempo);
    expect(drawn.reduce((s, d) => s + d.steps, 0)).toBe(step());
    expect(step()).toBe(Math.ceil(10 * tempo - 1e-3));
  });

  it("does not leap after a hidden tab: a frame counts for a tenth of a second at most", async () => {
    const { play, step } = await opened(100);
    await play.toggle();
    play.frame(0.09);
    expect(step()).toBe(6);
    play.frame(5);
    expect(step()).toBe(12);
  });

  it("paused, stands at the end of the step under way; a frame on is one step, to the last", async () => {
    const { play, last, step } = await opened(3);
    play.setTempo(0.25);
    await play.toggle();
    play.frame(STEP);
    expect(last().at).toBeCloseTo(0.25);
    await play.toggle();
    expect([play.state.playing, last().at]).toEqual([false, 1]);
    expect(last().seconds).toBeCloseTo(0.75 * STEP);
    for (const at of [2, 3, 3]) {
      play.next();
      expect([last().at, step(), play.state.step]).toEqual([at, at, at]);
    }
    expect(last()).toMatchObject({ seconds: expect.closeTo(STEP), steps: 1 });
  });

  it("played again at its end starts anew, at the same hour", async () => {
    const { play, log, step, last } = await opened(1);
    await play.toggle();
    play.frame(0.05);
    // A slow device's frame longer than what is left: the picture stands at the end, not past it.
    expect([play.state.playing, last().at]).toEqual([false, 1]);
    await play.toggle();
    expect([log, step(), play.state.playing]).toEqual([["stop 13", "stop 13"], 0, true]);
  });

  it("opened in the middle of a step stands at the start, not on the way to it", async () => {
    const { play, last } = await opened(3);
    play.setTempo(0.25);
    await play.toggle();
    play.frame(STEP);
    expect(last().at).toBeCloseTo(0.25);
    await play.open();
    expect(last()).toEqual({ view: "bok", at: 0, seconds: 0, steps: 0 });
  });

  it("does nothing while its files load, and only the last situation asked for counts", async () => {
    const { play, hold, arrive, drawn, step, log } = await opened();
    hold();
    drawn.length = 0;
    const first = play.open({ situation: "cios" });
    await Promise.resolve();
    await play.toggle();
    play.next();
    play.redraw();
    play.setView("przod");
    expect([play.state.loading, play.state.playing, drawn, step()]).toEqual([true, false, [], 0]);
    arrive();
    await first;
    expect([play.state.loading, drawn.map((d) => d.view)]).toEqual([false, ["przod"]]);
    // One still loading when the next is asked for: its end changes nothing.
    const slow = play.open({ situation: "chod" });
    await Promise.resolve();
    arrive();
    const next = play.open({ situation: "auto", hour: 21, seed: 4 });
    await slow;
    expect(play.state).toMatchObject({ situation: "auto", loading: true });
    await Promise.resolve();
    arrive();
    await next;
    expect(play.state).toMatchObject({ situation: "auto", hour: 21, loading: false });
    expect(log.at(-1)).toBe("auto 21 4");
  });

  it("the other camera shows the same moment, playing or not", async () => {
    const { play, last } = await opened();
    await play.toggle();
    play.setTempo(0.5);
    play.frame(STEP);
    play.setView("przod");
    expect(last()).toEqual({ view: "przod", at: expect.closeTo(0.5), seconds: 0, steps: 0 });
    play.frame(STEP);
    expect(last()).toMatchObject({ view: "przod", at: expect.closeTo(1) });
  });

  it("played on past the panel, goes on from there", async () => {
    const { play } = await opened(3);
    play.stand(3);
    play.next();
    expect(play.state.step).toBe(3);
  });
});

describe("the panel", () => {
  afterEach(() => document.body.replaceChildren());
  const panel = async (locale: Locale = "pl", length?: number) => {
    const s = await opened(length);
    arenaPanel(document, locale, s.play);
    const part = <E extends HTMLElement>(id: string) => document.querySelector<E>(`[data-arena="${id}"]`)!;
    const choose = async (id: string, value: string) => {
      const list = part<HTMLSelectElement>(id);
      list.value = value;
      expect(list.value).toBe(value);
      list.dispatchEvent(new Event("change"));
      await Promise.resolve();
      await Promise.resolve();
    };
    const press = async (id: string) => {
      part(id).click();
      await Promise.resolve();
      await Promise.resolve();
    };
    return { ...s, part, choose, press };
  };

  it("has no part lower or narrower than a finger", async () => {
    await panel();
    const parts = [...document.querySelectorAll<HTMLElement>("button, select, output")];
    expect(parts).toHaveLength(8);
    for (const { dataset, style } of parts) expect([dataset.arena, style.minHeight, Number.parseInt(style.minWidth) >= 44]).toEqual([dataset.arena, "44px", true]);
  });

  it("has every situation and every hour, and opens the one chosen", async () => {
    const { part, choose, log } = await panel();
    expect([...part<HTMLSelectElement>("situation").options].map((o) => [o.value, o.text])).toEqual(SITUATION_IDS.map((id) => [id, ARENA_TEXT.pl[`arena.${id}`]]));
    expect([...part<HTMLSelectElement>("hour").options].map((o) => Number(o.value))).toEqual(Array.from({ length: 24 }, (_, h) => h));
    expect(part<HTMLSelectElement>("hour").value).toBe("13");
    await choose("situation", "oslona-ranny");
    await choose("hour", "0");
    expect(log).toEqual(["stop 13", "oslona-ranny 13", "oslona-ranny 0"]);
  });

  it("plays, pauses, steps, starts anew and changes the speed and the camera, saying what is on", async () => {
    const { part, press, choose, play, log } = await panel("pl", 90);
    expect([part("play").textContent, part("time").textContent, part("view").textContent]).toEqual(["Start", "0,00 / 1,50 s", "Z boku"]);
    await press("step");
    await press("step");
    expect(part("time").textContent).toBe("0,03 / 1,50 s");
    await press("play");
    expect([part("play").textContent, play.state.playing]).toEqual(["Pauza", true]);
    await press("play");
    expect([part("play").textContent, play.state.playing]).toEqual(["Start", false]);
    await press("view");
    expect([part("view").textContent, play.state.view]).toEqual(["Z przodu", "przod"]);
    await press("view");
    expect(play.state.view).toBe("bok");
    expect([...part<HTMLSelectElement>("tempo").options].map((o) => o.text)).toEqual(["×1", "×0,5", "×0,25", "×0,1"]);
    await choose("tempo", "0.25");
    expect(play.state.tempo).toBe(0.25);
    await press("again");
    expect([log.length, play.state.step]).toEqual([2, 0]);
  });

  it("while the files load says so and takes no press", async () => {
    const { part, hold, choose, arrive } = await panel("en");
    hold();
    await choose("situation", "cios");
    expect(part("time").textContent).toBe("Loading…");
    expect(["play", "step", "again"].map((id) => part<HTMLButtonElement>(id).disabled)).toEqual([true, true, true]);
    arrive();
    await new Promise((r) => setTimeout(r));
    expect([part("time").textContent, part<HTMLButtonElement>("play").disabled]).toEqual(["0.00 / 0.10 s", false]);
  });
});
