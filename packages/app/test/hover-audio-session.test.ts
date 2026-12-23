import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { hearHovers } from "../src/presenters/hover-audio";
import { openPanel } from "./open-panel";
import { CITY_BUILD_MS, buildCity, setup } from "./story-helpers";

/*
 * The repulsors' hum over the running game's screens (G-1985): with the clock standing the cars on
 * repulsors are silent, as `main.tsx` asks it every frame, the menu's included; back as the game goes on.
 */

const CAR = 990_002;

/** A new game with one of Tessen's cars idling 3 m from her; nobody steps it. */
const byHover = () => {
  const { session, ui } = setup();
  session.newGame();
  const her = () => session.sim.player() ?? null;
  const park = () => {
    const at = her()!.position;
    const pos = { x: at.x + 3, y: at.y + 1, z: at.z };
    const car = { model: "tessen-hover", pos, controls: { throttle: 0, brake: 0, steer: 0, handbrake: false }, hover: { repulsors: [0, 0, 0, 0], airBrake: 0, water: false, hard: 0, manned: false } };
    session.sim.world.add({ id: CAR, position: pos, prevPosition: pos, yaw: 0, prevYaw: 0, pitch: 0, car } as never);
  };
  park();
  /** How many cars the hum has after a frame, as the loop in `main.tsx` calls it; null when it was not told. */
  const heard = (): number | null => {
    let cars: number | null = null;
    const p = her();
    hearHovers({ set: (_, sources) => (cars = sources.length) }, session.sim, p && { position: p.position, yaw: p.yaw, speed: 0 }, session.running);
    return cars;
  };
  return { session, ui, park, heard };
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("the repulsors' hum over the screens (G-1985)", () => {
  it("is silent in the pause, the menu and the wait window, back after each, and silent on the title screen", () => {
    const { session, ui, heard } = byHover();
    expect(heard()).toBe(1);
    session.pause();
    expect(session.screen).toBe("paused");
    expect(heard()).toBe(0);
    session.resume();
    expect(heard()).toBe(1);
    session.intents.openCharacterScreen("inventory");
    expect(session.characterScreenOpen).toBe(true);
    expect(heard()).toBe(0);
    session.intents.closeCharacterScreen();
    expect(heard()).toBe(1);
    session.intents.openWait();
    expect(ui.getState().wait).not.toBeNull();
    expect(heard()).toBe(0);
    session.intents.closeWait();
    expect(heard()).toBe(1);
    session.pause();
    session.quitToTitle();
    expect(session.screen).toBe("title");
    expect(heard()).toBe(0);
  });

  it("goes on under the phone and a conversation, where the world does", () => {
    const { session, heard } = byHover();
    for (const panel of ["phone", "dialogue"] as const) {
      openPanel(session, panel);
      expect(session.inControl).toBe(false);
      expect(heard(), panel).toBe(1);
      session["view"].closePanels();
    }
  });

  it("is back after a load made from the pause, with the loaded game's cars", async () => {
    const { session, park, heard } = byHover();
    session.sim.world.remove(session.sim.world.entities.find((e) => e.id === CAR)!);
    expect(await session.saves.saveAsync("quick")).toBe(true);
    park();
    session.pause();
    expect(heard()).toBe(0);
    await session.saves.loadAsync("quick");
    expect(session.running).toBe(true);
    // The old game's car went with it; one in the new game is heard.
    expect(heard()).toBe(0);
    park();
    expect(heard()).toBe(1);
  });

  it("is silent with nobody to hear it", () => {
    const { session } = byHover();
    const told: number[] = [];
    hearHovers({ set: (_, sources) => void told.push(sources.length) }, session.sim, null, true);
    expect(told).toEqual([0]);
  });

  it("is asked by the page's loop every frame, before the menu and the loading screen leave it", () => {
    const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
    const loop = main.slice(main.indexOf("render: (alpha) => {"));
    const asked = loop.indexOf("hearHovers(audio.hover, session.sim, renderer.cameraTargetTransform, session.running);");
    expect(asked).toBeGreaterThan(0);
    expect(asked).toBeLessThan(loop.indexOf("return;"));
    expect(main).not.toContain("hover.set(");
  });
});
