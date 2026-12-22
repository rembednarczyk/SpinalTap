import { beforeAll, describe, expect, it } from "vitest";
import { type AudioCue, type EngineSound, vehicleSpec } from "@seki/core";
import { CarAudio } from "../src/presenters/car-audio";
import { CITY_BUILD_MS, buildCity, setup } from "./story-helpers";

/*
 * The car she drives heard over the running game's screens (G-1876): with the clock standing neither the
 * engine's loop nor the parking sensor goes on, as `main.tsx` asks it every frame, the menu's included.
 */

/** High over the city, so only the test's own wall is behind the car. */
const UP = 400;
const CAR = 990_001;

/** At the wheel of a sedan in reverse, a wall half a metre behind its bumper; nobody steps the game. */
const reversing = () => {
  const { session, ui } = setup();
  session.newGame();
  const wheel = () => ({ load: 3000, slipRatio: 0, slipAngle: 0 });
  const zero = { x: 0, y: 0, z: 0 };
  const car = { model: "sedan", gear: -1, damage: 0, rpm: 3000, controls: { throttle: 0.4, brake: 0, steer: 0, handbrake: false }, q: { w: 1, ...zero }, pos: { x: 0, y: UP, z: 0 }, vel: zero, wheels: [wheel(), wheel(), wheel(), wheel()] };
  const { world } = session.sim;
  const place = { position: zero, prevPosition: zero, yaw: 0, prevYaw: 0, pitch: 0 };
  world.add({ ...place, id: CAR, car } as never);
  const back = -vehicleSpec("sedan").half.z - 0.5;
  world.add({ ...place, id: CAR + 1, solid: { min: { x: -2, y: UP - 3, z: back - 1 }, max: { x: 2, y: UP + 3, z: back } } } as never);
  session.sim.session.driving = CAR;
  const cues: AudioCue[] = [];
  let engine: EngineSound | null = null;
  const audio = new CarAudio({ play: (c) => cues.push(c), engine: { set: (e) => (engine = e) } });
  /** What is heard over a second of frames, as the loop in `main.tsx` calls it. */
  const heard = () => {
    cues.length = 0;
    for (let i = 0; i < 60; i++) audio.frame(session.sim, 1 / 60, session.running);
    return { engine: engine !== null, sensor: cues.includes("car-sensor") };
  };
  return { session, ui, heard };
};

const ON = { engine: true, sensor: true };
const OFF = { engine: false, sensor: false };

beforeAll(buildCity, CITY_BUILD_MS);

describe("the car's sound over the screens (G-1876)", () => {
  it("is silent in the pause and under the menu, back after them, and silent on the title screen", () => {
    const { session, heard } = reversing();
    expect(heard()).toEqual(ON);
    session.pause();
    expect(session.screen).toBe("paused");
    expect(heard()).toEqual(OFF);
    session.resume();
    expect(heard()).toEqual(ON);
    session.intents.openCharacterScreen("inventory");
    expect(session.characterScreenOpen).toBe(true);
    expect(heard()).toEqual(OFF);
    session.intents.closeCharacterScreen();
    expect(heard()).toEqual(ON);
    session.pause();
    session.quitToTitle();
    expect(session.screen).toBe("title");
    expect(heard()).toEqual(OFF);
  });

  it("goes on under the phone, where the world does", () => {
    const { session, ui, heard } = reversing();
    session.intents.openPhone();
    expect(ui.getState().phoneOpen).toBe(true);
    expect(heard()).toEqual(ON);
  });
});
