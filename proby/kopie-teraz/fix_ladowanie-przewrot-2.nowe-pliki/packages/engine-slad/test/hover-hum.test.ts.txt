import { describe, expect, it } from "vitest";
import { HOVER_RATE, hoverHumVoice } from "../src/audio/hover-hum";
import { SynthAudio } from "../src/audio/synth-audio";
import { FakeAudioContext, type FakeNode, ManualTimer } from "./fixtures/fake-audio-context";

type Source = FakeNode & { buffer: { length: number } | null; loop: boolean; started: number | null; stopped: number | null };

/** The listener at the origin looking along +z (her right +x... as `emitterMix` reads the yaw). */
const pose = { position: { x: 0, y: 0, z: 0 }, yaw: 0, speed: 0 };
const at = (x: number, z: number, thrust = 0, load = 0) => ({ position: { x, y: 0, z }, thrust, load });

const setup = (files: Record<string, number>) => {
  const ctx = new FakeAudioContext();
  const timer = new ManualTimer();
  const audio = new SynthAudio({
    createContext: () => ctx.asContext(),
    setInterval: timer.setInterval,
    clearInterval: timer.clearInterval,
    autoStart: false,
    samples: { hoverHum: { url: "hum.ogg", gain: 0.5 } },
    fetchBytes: (url) => (files[url] ? Promise.resolve(new ArrayBuffer(files[url])) : Promise.reject(new Error(`404 ${url}`))),
  });
  const loops = () => ctx.created.filter((n) => n.kind === "buffer-source" && (n as Source).loop && (n as Source).buffer?.length !== ctx.sampleRate * 2) as Source[];
  return { ctx, audio, loops };
};

describe("the repulsors' hum (ADR-0116 stage 2)", () => {
  it("pitches with the thrust, swells with the pods' load and fades with the distance", () => {
    const idle = hoverHumVoice(pose, [at(0, 3)]);
    expect(idle.rate).toBe(HOVER_RATE.idle);
    expect(hoverHumVoice(pose, [at(0, 3, 1)]).rate).toBe(HOVER_RATE.full);
    expect(hoverHumVoice(pose, [at(0, 3, -1)]).rate).toBe(HOVER_RATE.full);
    expect(hoverHumVoice(pose, [at(0, 3, 0, 1)]).level).toBeGreaterThan(idle.level);
    expect(hoverHumVoice(pose, [at(0, 20)]).level).toBeLessThan(idle.level);
    expect(hoverHumVoice(pose, [at(0, 60)]).level).toBe(0);
    expect(hoverHumVoice(pose, []).level).toBe(0);
  });

  it("comes from where the car is: one side of her or the other", () => {
    const right = hoverHumVoice(pose, [at(5, 0)]).pan;
    const left = hoverHumVoice(pose, [at(-5, 0)]).pan;
    expect(right).toBeCloseTo(-left, 6);
    expect(Math.abs(right)).toBeGreaterThan(0.9);
  });

  it("plays its loop with a hover in earshot, follows its thrust, and is silent without the recording", async () => {
    const { ctx, audio, loops } = setup({ "hum.ogg": 30_000 });
    audio.unlock();
    await audio.sampleBank.settled();
    audio.hover.set(pose, []);
    expect(audio.hover.playing).toBe(false);
    audio.hover.set(pose, [at(0, 4)]);
    expect(audio.hover.playing).toBe(true);
    expect(loops()).toHaveLength(1);
    ctx.currentTime += 0.1;
    audio.hover.set(pose, [at(0, 4, 1)]);
    expect(loops()[0]!.params.playbackRate!.target).toBe(HOVER_RATE.full);
    audio.hover.set(pose, []);
    expect(audio.hover.playing).toBe(false);
    const none = setup({});
    none.audio.unlock();
    await none.audio.sampleBank.settled();
    none.audio.hover.set(pose, [at(0, 4)]);
    expect(none.audio.hover.playing).toBe(false);
  });
});
