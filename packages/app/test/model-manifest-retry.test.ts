// @vitest-environment jsdom
import { FileRetries } from "@seki/engine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadCast } from "../src/boot-cast";

/**
 * The models' manifest after a lost connection (G-2129): the start goes on without it, and once it
 * comes both scenes get the cast, as when it comes in time. A manifest that is not there or is
 * broken is no manifest, asked for once.
 */

const URL_ = "https://x.pl/gra/models/manifest.json";
const CAST = { heroine: { url: "https://x.pl/gra/models/seki.vrm" } };

type Answer = "lost" | "cut" | "held" | number | string;
const OK = JSON.stringify({ heroine: { url: "seki.vrm" } });

/** The page's start, its answers in order (the last one for every ask after it), and what the two scenes were given. */
const start = (...answers: Answer[]) => {
  const asked = vi.fn((_: string): Promise<unknown> => {
    const a = answers.length > 1 ? answers.shift()! : answers[0]!;
    if (a === "lost") return Promise.reject(new TypeError("Failed to fetch"));
    if (a === "held") return new Promise(() => undefined);
    if (a === "cut") return Promise.resolve({ ok: true, status: 200, arrayBuffer: () => Promise.reject(new TypeError("network error")) });
    if (typeof a === "number") return Promise.resolve({ ok: false, status: a });
    return Promise.resolve({ ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(a).buffer });
  });
  vi.stubGlobal("fetch", asked);
  const retries = new FileRetries();
  const calls: [string, unknown][] = [];
  const listens = (name: string) => (x?: unknown) => void calls.push([name, x]);
  let first: Promise<unknown> = Promise.resolve();
  const loading = { loadCharacterModels: (m: Promise<unknown>) => void (first = m), setCharacterModels: listens("game"), setWeaponModels: () => undefined, retries };
  loadCast({ renderer: { loading }, preview: { setModels: listens("menu"), warm: listens("warm") } }, URL_, "standard", "https://x.pl/gra/");
  const settle = async () => {
    for (let i = 0; i < 20; i++) await Promise.resolve();
  };
  const seconds = async (n: number) => {
    // What has failed by now has its clock running before the first second.
    await settle();
    for (let s = 0; s < n; s++) {
      retries.update(1);
      await settle();
    }
  };
  return { asked, calls, seconds, settle, first: () => first, late: () => calls.filter(([to, m]) => to === "game" || (to === "menu" && Object.keys(m as object).length > 0)) };
};

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the models' manifest after a lost connection (G-2129)", () => {
  it.each(["lost", "cut", 500, 503, 408, 429] as const)("starts at once without it after %s, and gives both scenes the cast when it comes", async (failure) => {
    const s = start(failure, OK);
    await expect(s.first()).resolves.toEqual({});
    await s.settle();
    // The menu's preview stands as it does today without a manifest.
    expect(s.calls.map(([to]) => to)).toEqual(["menu", "menu", "warm"]);
    await s.seconds(4);
    expect(s.asked).toHaveBeenCalledTimes(1);
    expect(s.late()).toEqual([]);
    await s.seconds(1);
    expect(s.asked).toHaveBeenCalledTimes(2);
    expect(s.late()).toEqual([["game", CAST], ["menu", CAST]]);
    await s.seconds(200);
    expect(s.asked).toHaveBeenCalledTimes(2);
  });

  it("comes after three failures, once", async () => {
    const s = start("lost", 502, "cut", OK);
    await s.seconds(5 + 10 + 19);
    expect(s.late()).toEqual([]);
    await s.seconds(1);
    expect(s.late()).toEqual([["game", CAST], ["menu", CAST]]);
    expect(s.asked).toHaveBeenCalledTimes(4);
  });

  it("is asked for once a minute at most while the connection never comes back, one ask at a time", async () => {
    const s = start("lost");
    await s.seconds(75);
    expect(s.asked).toHaveBeenCalledTimes(5);
    await s.seconds(600);
    expect(s.asked).toHaveBeenCalledTimes(15);
    const held = start("lost", "held");
    await held.seconds(600);
    expect(held.asked).toHaveBeenCalledTimes(2);
  });

  it.each([404, 403, 499, "<!doctype html>", "[]", "{}"])("asks once for a manifest answered with %s", async (answer) => {
    const s = start(answer);
    await expect(s.first()).resolves.toEqual({});
    await s.seconds(200);
    expect(s.asked).toHaveBeenCalledTimes(1);
    expect(s.late()).toEqual([]);
  });

  it("never answered, is given up on after 180 s: the start gets no manifest, and both scenes the cast once it comes (G-2138)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const s = start("held", OK);
    let first: unknown;
    void s.first().then((m) => (first = m));
    await vi.advanceTimersByTimeAsync(179_999);
    await s.seconds(100);
    expect(first).toBeUndefined();
    expect(s.asked).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(first).toEqual({});
    await s.seconds(4);
    expect(s.asked).toHaveBeenCalledTimes(1);
    await s.seconds(1);
    expect(s.asked).toHaveBeenCalledTimes(2);
    expect(s.late()).toEqual([["game", CAST], ["menu", CAST]]);
  });

  it("stops asking once the server says there is none", async () => {
    const s = start("lost", 404);
    await s.seconds(300);
    expect(s.asked).toHaveBeenCalledTimes(2);
    expect(s.late()).toEqual([]);
  });
});
