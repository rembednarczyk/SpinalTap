import { afterEach, describe, expect, it, vi } from "vitest";
import { type AudioSampleManifest, SampleBank } from "../src/audio/samples";
import { SynthAudio } from "../src/audio/synth-audio";
import { FILE_RETRY_S, FileGone, FileRetries } from "../src/file-retry";
import { FakeAudioContext, ManualTimer } from "./fixtures/fake-audio-context";

/**
 * A recording lost to the connection (G-2130) is fetched again when it is wanted after its file's
 * clock (5, 10, 20, 40, then 60 s of the context's time), one ask at a time; one the server has not
 * or the browser cannot decode stays the synthesis for good, asked for once.
 */

type Answer = "lost" | "gone" | "held" | "ok";
/** Each file's answers in order, the last one for every ask after it. */
const setup = (answers: Record<string, Answer[]>, samples: AudioSampleManifest = {}) => {
  const ctx = new FakeAudioContext();
  const timer = new ManualTimer();
  const asked: string[] = [];
  const held: ((ok: boolean) => void)[] = [];
  const bytes = (): ArrayBuffer => new ArrayBuffer(8000);
  const fetchBytes = (url: string): Promise<ArrayBuffer> => {
    asked.push(url);
    const list = answers[url]!;
    const a = list.length > 1 ? list.shift()! : list[0]!;
    if (a === "lost") return Promise.reject(new TypeError("Failed to fetch"));
    if (a === "gone") return Promise.reject(new FileGone(`${url}: 404`));
    if (a === "held") return new Promise((ok, no) => held.push((came) => (came ? ok(bytes()) : no(new TypeError("cut off")))));
    return Promise.resolve(bytes());
  };
  const audio = new SynthAudio({ createContext: () => ctx.asContext(), setInterval: timer.setInterval, clearInterval: timer.clearInterval, samples, fetchBytes, voiceUrl: (k) => `${k}.ogg` });
  const settle = async () => {
    for (let i = 0; i < 20; i++) await Promise.resolve();
  };
  /** Seconds of the soundscape's steps, one a second, while its timer runs. */
  const seconds = async (n: number, each: () => void = () => undefined) => {
    await settle();
    for (let s = 0; s < n; s++) {
      ctx.currentTime += 1;
      timer.fn?.();
      each();
      await settle();
    }
  };
  return { ctx, timer, audio, held, settle, seconds, times: (url: string) => asked.filter((u) => u === url).length };
};

const RAIN: AudioSampleManifest = { rain: { url: "rain.ogg" } };

// The first soundscape reads the city's rooms, some 2 s: here, not on the first test's clock.
setup({}).audio.unlock();

afterEach(() => vi.unstubAllGlobals());

describe("a recording lost to the connection (G-2130)", () => {
  it.each([
    [1, 5],
    [3, 35],
  ])("lost %i times: the rain's loop comes in after %i s, the synthesis till then", async (times, after) => {
    const s = setup({ "rain.ogg": [...Array<Answer>(times).fill("lost"), "ok"] }, RAIN);
    s.audio.unlock();
    await s.seconds(after - 1);
    expect(s.times("rain.ogg")).toBe(times);
    expect(s.audio.ambient.recordedRain).toBe(false);
    await s.seconds(2);
    expect(s.audio.ambient.recordedRain).toBe(true);
    await s.seconds(65);
    expect(s.times("rain.ogg")).toBe(times + 1);
  });

  it("is asked for once a minute at most while the connection never comes back", async () => {
    const s = setup({ "rain.ogg": ["lost"] }, RAIN);
    s.audio.unlock();
    await s.seconds(75);
    expect(s.times("rain.ogg")).toBe(5);
    await s.seconds(120);
    expect(s.times("rain.ogg")).toBe(7);
  });

  it("is one ask at a time, however often it is wanted", async () => {
    const s = setup({ "shot.ogg": ["lost", "held"] }, { cues: { shot: { urls: ["shot.ogg"] } } });
    s.audio.unlock();
    // Nobody shoots: nobody asks.
    await s.seconds(30);
    expect(s.times("shot.ogg")).toBe(1);
    await s.seconds(30, () => s.audio.play("shot"));
    expect(s.times("shot.ogg")).toBe(2);
    s.held[0]!(true);
    await s.settle();
    expect(s.audio.sampleBank.status("shot.ogg")).toBe("ready");
  });

  it.each([["gone", 0], ["ok", 1]] as const)("answered with %s and undecodable or not there: asked for once", async (answer, decodes) => {
    const s = setup({ "rain.ogg": [answer] }, RAIN);
    const decode = vi.spyOn(s.ctx, "decodeAudioData").mockImplementation(() => Promise.reject(new Error("no such codec")));
    s.audio.unlock();
    await s.seconds(70);
    expect(s.times("rain.ogg")).toBe(1);
    expect(decode).toHaveBeenCalledTimes(decodes);
    expect(s.audio.sampleBank.status("rain.ogg")).toBe("failed");
  });

  it("a voiced line is a subtitle alone while its clock runs, and speaks when played after it", async () => {
    const s = setup({ "greet.ogg": ["lost", "ok"], "none.ogg": ["gone"] });
    s.audio.unlock();
    await expect(s.audio.playLine("greet")).resolves.toBe(false);
    await s.seconds(4);
    await expect(s.audio.playLine("greet")).resolves.toBe(false);
    expect(s.times("greet.ogg")).toBe(1);
    await s.seconds(1);
    await expect(s.audio.playLine("greet")).resolves.toBe(true);
    await expect(s.audio.playLine("none")).resolves.toBe(false);
    await s.seconds(100);
    await expect(s.audio.playLine("none")).resolves.toBe(false);
    expect(s.times("none.ogg")).toBe(1);
  });

  it("asks for nothing once the sound is stopped, and keeps an answer that comes after it", async () => {
    const s = setup({ "rain.ogg": ["lost", "held"] }, RAIN);
    s.audio.unlock();
    await s.seconds(6);
    expect(s.times("rain.ogg")).toBe(2);
    s.audio.stopAll();
    s.held[0]!(false);
    await s.seconds(70);
    expect(s.times("rain.ogg")).toBe(2);
    expect(s.audio.ambient.recordedRain).toBe(false);
  });

  it.each([
    [404, 1],
    [403, 1],
    [503, 2],
    [429, 2],
  ])("the server's %i: %i asks", async (status, asks) => {
    const fetch = vi.fn(async (_: string) => ({ ok: false, status }));
    vi.stubGlobal("fetch", fetch);
    const ctx = new FakeAudioContext();
    const timer = new ManualTimer();
    const audio = new SynthAudio({ createContext: () => ctx.asContext(), setInterval: timer.setInterval, clearInterval: timer.clearInterval, samples: RAIN });
    audio.unlock();
    await audio.sampleBank.settled();
    ctx.currentTime = 5;
    audio.tick();
    await audio.sampleBank.settled();
    expect(fetch).toHaveBeenCalledTimes(asks);
  });

  it("a recording that came leaves its clock as if it had never failed", async () => {
    const retries = new FileRetries();
    const fetch = vi.fn(async () => new ArrayBuffer(8)).mockImplementationOnce(() => Promise.reject(new Error("offline")));
    const bank = new SampleBank(fetch, retries);
    const ctx = new FakeAudioContext().asContext();
    await bank.request(ctx, "a.ogg");
    retries.update(FILE_RETRY_S);
    expect(await bank.request(ctx, "a.ogg")).not.toBeNull();
    expect(retries.failed("a.ogg")).toBe(FILE_RETRY_S);
  });

  it("never asks again without a clock moving", async () => {
    const fetch = vi.fn(() => Promise.reject<ArrayBuffer>(new Error("offline")));
    const bank = new SampleBank(fetch);
    const ctx = new FakeAudioContext().asContext();
    for (let i = 0; i < 5; i++) await bank.request(ctx, "a.ogg");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
