// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SampleBank } from "../src/audio/samples";
import { Scene } from "../src/babylon";
import { FILE_RETRY_S, FileGone, FileRetries, fetchFile, fileRetriesOf } from "../src/file-retry";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKitLoader } from "../src/renderer/city-kit-loader";
import type { Stage } from "../src/renderer/stage";
import { CloseUpFiles } from "../src/renderer/vehicle-closeup-files";
import { FakeAudioContext } from "./fixtures/fake-audio-context";

/** A file whose server never answers, or stops halfway, is lost like one cut off (G-2138): the models' limits hold for all. */

const START_MS = 180_000;
const IDLE_MS = 30_000;
const NO_BODY_MS = 120_000;

const onDisk = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

/** The network: each ask's answer in order, "hung" as a browser holds it, rejecting only once aborted. */
const net = (...answers: ("hung" | (() => unknown))[]) => {
  const signals: AbortSignal[] = [];
  const fetch = vi.fn((_: string, init: { signal: AbortSignal }) => {
    signals.push(init.signal);
    const a = answers.length > 1 ? answers.shift()! : answers[0]!;
    if (a !== "hung") return Promise.resolve(a());
    return new Promise((_ok, no) => init.signal.addEventListener("abort", () => no(init.signal.reason as Error)));
  });
  vi.stubGlobal("fetch", fetch);
  return { fetch, signals };
};
const answer = (bytes: () => ArrayBuffer) => () => ({ ok: true, status: 200, arrayBuffer: async () => bytes() });

/** What came of `ask`, told without waiting for it: undefined while it is under way. */
const outcome = (ask: Promise<unknown>) => {
  const seen: { came?: unknown; failed?: Error } = {};
  void ask.then((x) => (seen.came = x), (e: Error) => (seen.failed = e));
  return seen;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  // Babylon tells of new meshes from one queue for the whole worker, its timer started by the first in
  // it: a fake timer thrown away here would keep the queue shut for the files that run after this one.
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a file's download that hangs (G-2138)", () => {
  it.each([
    ["no answer", START_MS, "hung" as const],
    ["a body that never starts", IDLE_MS, () => ({ ok: true, status: 200, body: { getReader: () => ({ cancel: async () => undefined, read: () => new Promise(() => undefined) }) } })],
    ["an unreadable body that never ends", NO_BODY_MS, () => ({ ok: true, status: 200, body: null, arrayBuffer: () => new Promise(() => undefined) })],
  ])("%s: given up on after %i ms, not a millisecond sooner, its connection let go, to be asked for again", async (_, limit, how) => {
    const { signals } = net(how);
    const seen = outcome(fetchFile("rain.ogg"));
    await vi.advanceTimersByTimeAsync(limit - 1);
    expect([seen.failed, signals[0]!.aborted]).toEqual([undefined, false]);
    await vi.advanceTimersByTimeAsync(1);
    expect(seen.failed?.message).toMatch(/rain\.ogg did not download/);
    expect(seen.failed).not.toBeInstanceOf(FileGone);
    expect(signals[0]!.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a slow one that keeps coming comes whole, and leaves no clock running", async () => {
    let sent = 0;
    const chunk = () => new Promise((ok) => setTimeout(() => ok(sent < 8 ? { done: false, value: new Uint8Array([++sent]) } : { done: true }), IDLE_MS - 1));
    net(() => ({ ok: true, status: 200, body: { getReader: () => ({ cancel: async () => undefined, read: chunk }) } }));
    const seen = outcome(fetchFile("rain.ogg").then((b) => [...new Uint8Array(b)]));
    await vi.advanceTimersByTimeAsync(9 * IDLE_MS);
    expect(seen).toEqual({ came: [1, 2, 3, 4, 5, 6, 7, 8] });
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    [404, true],
    [499, true],
    [408, false],
    [503, false],
  ])("an answer of %i: no use asking again %s, its page let go unread", async (status, gone) => {
    const cancel = vi.fn(async () => undefined);
    net(() => ({ ok: false, status, body: { cancel } }));
    const seen = outcome(fetchFile("rain.ogg"));
    await vi.advanceTimersByTimeAsync(0);
    expect(seen.failed?.message).toBe(`rain.ogg: ${status}`);
    expect(seen.failed instanceof FileGone).toBe(gone);
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});

describe("whoever needs a file that hung asks for it again by its clock (G-2138)", () => {
  /** The limit passes, then the clock of the lost file. */
  const wait = async (retries: FileRetries) => {
    await vi.advanceTimersByTimeAsync(START_MS);
    retries.update(FILE_RETRY_S);
    await vi.advanceTimersByTimeAsync(0);
  };

  it("a recording", async () => {
    const { fetch } = net("hung", answer(() => new ArrayBuffer(8000)));
    const retries = new FileRetries();
    const bank = new SampleBank(undefined, retries);
    bank.load(new FakeAudioContext().asContext(), ["shot.ogg"]);
    await wait(retries);
    expect(bank.get("shot.ogg")).toBeNull();
    await vi.advanceTimersByTimeAsync(0);
    expect(bank.get("shot.ogg")).not.toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("a car's close-up", async () => {
    const { fetch } = net("hung", answer(() => onDisk("vehicles/veh-porsche-hi.glb")));
    const retries = new FileRetries();
    const files = new CloseUpFiles((n) => `${n}.glb`, undefined, undefined, retries);
    const car = {};
    files.get("veh-porsche-hi", car);
    await wait(retries);
    expect(files.get("veh-porsche-hi", car)).toBeNull();
    await vi.advanceTimersByTimeAsync(0);
    expect(files.get("veh-porsche-hi", car)).not.toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("the city's kit, put in behind the next loading screen", async () => {
    const { fetch } = net("hung", answer(() => onDisk("city-kit.glb")));
    const scene = new Scene(new NullEngine());
    const loader = new CityKitLoader({
      stage: { scene, glow: null } as unknown as Stage,
      materials: new ToonMaterials(scene),
      shadow: { invalidateStatics: () => undefined } as never,
      dressing: { setKit: () => undefined } as never,
      blocks: () => [],
    });
    loader.load("city-kit.glb", []);
    await wait(fileRetriesOf(scene.getEngine()));
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(loader.kit).toBeNull();
    await loader.enter();
    expect(loader.kit).not.toBeNull();
    scene.dispose();
  });
});
