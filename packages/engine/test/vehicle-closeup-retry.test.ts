// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Scene } from "../src/babylon";
import { FileGone, FileRetries, fileRetriesOf } from "../src/file-retry";
import { CloseUpFiles } from "../src/renderer/vehicle-closeup-files";
import { VehicleViews } from "../src/renderer/vehicle-views";

/** A look's close-up file lost to the connection (G-2130) is asked for again by the car that needs it, once its clock lets it. */

const NAME = "veh-porsche-hi";
const file = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/vehicles/${NAME}.glb`, import.meta.url));
const bytes = (): ArrayBuffer => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
const settle = () => new Promise((ok) => setTimeout(ok, 0));

/** The files, their answers given by the test (`asks`) or, for as long as `answers` lasts, at once. */
const stage = (...answers: ("lost" | "gone" | "broken" | "ok")[]) => {
  const asks: { ok: (b: ArrayBuffer) => void; fail: (e: Error) => void }[] = [];
  const retries = new FileRetries();
  let letGo = 0;
  const fetch = (): Promise<ArrayBuffer> =>
    new Promise((ok, fail) => {
      asks.push({ ok, fail });
      const a = answers.length > 1 ? answers.shift() : answers[0];
      if (a === "lost") fail(new TypeError("Failed to fetch"));
      if (a === "gone") fail(new FileGone("404"));
      if (a === "broken") ok(new ArrayBuffer(8));
      if (a === "ok") ok(bytes());
    });
  const files = new CloseUpFiles((n) => `${n}.glb`, () => letGo++, fetch, retries);
  /** Seconds of frames, `user` near the car all along. */
  const seconds = async (n: number, user: object) => {
    files.get(NAME, user);
    await settle();
    for (let s = 0; s < n; s++) {
      retries.update(1);
      for (let f = 0; f < 3; f++) files.get(NAME, user);
      await settle();
    }
  };
  return { files, asks, retries, seconds, letGo: () => letGo };
};

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("a look's close-up file lost to the connection (G-2130)", () => {
  it.each([
    [1, 5],
    [3, 35],
  ])("lost %i times: it is in after %i s", async (times, after) => {
    const s = stage(...Array<"lost">(times).fill("lost"), "ok");
    const car = {};
    await s.seconds(after - 1, car);
    expect(s.files.get(NAME, car)).toBeNull();
    expect(s.asks).toHaveLength(times);
    await s.seconds(1, car);
    expect(s.files.get(NAME, car)).not.toBeNull();
    await s.seconds(200, car);
    expect(s.asks).toHaveLength(times + 1);
  });

  it("is asked for once a minute at most while the connection never comes back, whoever needs it and lets go", async () => {
    const s = stage("lost");
    await s.seconds(75, {});
    expect(s.asks).toHaveLength(5);
    for (let i = 0; i < 6; i++) {
      const passer = {};
      await s.seconds(10, passer);
      s.files.release(NAME, passer);
    }
    expect(s.asks).toHaveLength(6);
  });

  it.each(["gone", "broken"] as const)("%s, it is asked for once", async (answer) => {
    const s = stage(answer);
    await s.seconds(300, {});
    expect(s.asks).toHaveLength(1);
  });

  it("let go while it loads, its failure holds back the next ask", async () => {
    const s = stage();
    const car = {};
    s.files.get(NAME, car);
    s.files.release(NAME, car);
    s.asks[0]!.fail(new Error("cut off"));
    await settle();
    s.files.get(NAME, car);
    expect(s.asks).toHaveLength(1);
    s.retries.update(5);
    s.files.get(NAME, car);
    expect(s.asks).toHaveLength(2);
    expect(s.letGo()).toBe(0);
  });

  it("a file that came starts from the short wait when it is let go and lost again", async () => {
    const s = stage("lost", "lost", "ok", "lost");
    const car = {};
    await s.seconds(15, car);
    expect(s.files.get(NAME, car)).not.toBeNull();
    s.files.release(NAME, car);
    await s.seconds(4, car);
    expect(s.asks).toHaveLength(4);
    await s.seconds(1, car);
    expect(s.asks).toHaveLength(5);
  });

  it("a load let go that fails late neither holds back nor drops the newer one's file (PR #1347)", async () => {
    const s = stage();
    const car = {};
    s.files.get(NAME, car);
    s.files.release(NAME, car);
    s.files.get(NAME, car);
    s.asks[1]!.ok(bytes());
    await settle();
    s.asks[0]!.fail(new Error("cut off"));
    await settle();
    expect(s.files.get(NAME, car)).not.toBeNull();
    expect(s.retries.waits(`${NAME}.glb`)).toBe(false);
  });

  it("the street's vehicles go by the engine's clock", async () => {
    const scene = new Scene(new NullEngine());
    const fetch = vi.fn(() => Promise.reject<ArrayBuffer>(new Error("offline")));
    const views = new VehicleViews({ scene, kit: () => null, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps: { url: (n) => n, fetch } });
    const files = views.closeUpFiles!;
    files.get(NAME, {});
    await settle();
    fileRetriesOf(scene.getEngine()).update(4.9);
    files.get(NAME, {});
    expect(fetch).toHaveBeenCalledTimes(1);
    fileRetriesOf(scene.getEngine()).update(0.2);
    files.get(NAME, {});
    expect(fetch).toHaveBeenCalledTimes(2);
    scene.dispose();
  });
});
