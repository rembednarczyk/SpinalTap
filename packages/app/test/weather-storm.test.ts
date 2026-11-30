import { describe, expect, it } from "vitest";
import { type AudioPort, type LightningStrike, STRIKE_SLOT, type Weather, stormIntensity, strikesBetween, typicalWeather } from "@seki/core";
import type { Simulation } from "@seki/sim";
import { WeatherController } from "../src/controllers/weather";
import { FakeRender } from "./story-helpers";

/**
 * A storm's lightning in the running game (ADR-0112 §4): each strike goes to the renderer (the flash)
 * and the sound (the thunder) at its moment, none for the time a wait jumped over.
 */
const run = (forced: Weather, seed = 9) => {
  const clock = { seconds: 20 * 3600 };
  const sim = { seed, clock } as unknown as Simulation;
  const render = new FakeRender();
  const heard: LightningStrike[] = [];
  const audio: AudioPort = { play() {}, stopAll() {}, setWeather: (_w, s) => void (s && heard.push(s)) };
  const weather = new WeatherController({ sim: () => sim, render, audio, forced: () => forced });
  return { clock, render, heard, weather };
};

describe("lightning in the running game (ADR-0112)", () => {
  it("flashes and thunders at each strike of a storm, frame by frame", () => {
    const { clock, render, heard, weather } = run(typicalWeather("storm"));
    const from = clock.seconds;
    weather.frame();
    // Ten real minutes at a frame a game second.
    for (let k = 0; k < 600 * 60; k++) {
      clock.seconds += 1;
      weather.frame();
    }
    expect(render.strikes.length).toBeGreaterThan(15);
    expect(render.strikes).toEqual(strikesBetween(9, from, clock.seconds, stormIntensity(typicalWeather("storm"))));
    expect(heard).toEqual(render.strikes);
    expect(render.strikes.map((s) => s.at)).toEqual([...render.strikes.map((s) => s.at)].sort((a, b) => a - b));
    // The sky itself went over once: the strikes do not resend it.
    expect(render.weathers).toHaveLength(1);
  });

  it("strikes nothing out of a storm, nor for the time a wait jumped over", () => {
    const clear = run(typicalWeather("rain"));
    clear.weather.frame();
    for (let k = 0; k < 3600; k++) {
      clear.clock.seconds += 1;
      clear.weather.frame();
    }
    expect(clear.render.strikes).toEqual([]);
    const storm = run(typicalWeather("storm"));
    storm.weather.frame();
    storm.clock.seconds += 5 * 3600;
    storm.weather.frame();
    expect(storm.render.strikes).toEqual([]);
    storm.clock.seconds += STRIKE_SLOT;
    storm.weather.frame();
    expect(storm.render.strikes.length).toBeLessThanOrEqual(2);
  });

  it("still hands on a sky that moved in the frame of a strike", () => {
    let sky: Weather = typicalWeather("storm");
    const clock = { seconds: 20 * 3600 };
    const sim = { seed: 9, clock } as unknown as Simulation;
    const render = new FakeRender();
    const weather = new WeatherController({ sim: () => sim, render, audio: { play() {}, stopAll() {} }, forced: () => sky });
    weather.frame();
    // Step to the frame of the next strike, then move the sky in it.
    const next = strikesBetween(9, clock.seconds, clock.seconds + 20 * STRIKE_SLOT, stormIntensity(sky))[0]!;
    while (clock.seconds + 1 < next.at) {
      clock.seconds += 1;
      weather.frame();
    }
    sky = { ...sky, rain: sky.rain - 0.05 };
    clock.seconds += 1;
    weather.frame();
    expect(render.strikes).toHaveLength(1);
    expect(render.weathers.at(-1)!.rain).toBeCloseTo(sky.rain, 6);
  });
});

