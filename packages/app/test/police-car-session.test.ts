import { describe, expect, it } from "vitest";
import { type AudioPort, type DomainState, EMPTY_INPUT, type InputFrame, NO_HEAT, POLICE_LOCATOR_SECONDS, reportCrime } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { POLICE_CAR_PLACE, POLICE_CAR_TAKEN_FLAG, TAKE_POLICE_PROMPT, ground } from "@seki/sim";
import { GameSession } from "../src/game-session";
import { engineOf } from "../src/presenters/car-audio";
import { FakeRender, teleport } from "./story-helpers";

/**
 * Tessen's patrol car taken and driven (ADR-0116 stage 3), headless (ADR-0046): beside the empty
 * patrol car on Turystyczna the prompt offers it; the key costs her 5 with Tessen at once, she gets
 * in by the clips of a car, and its locator keeps Tessen hunting her in contact with it for 30 s,
 * then the search starts. She drives it off: the dashboard shows its speed and "H" for its gear. A
 * save made on the way loads the same game: the same steps after it drive it the same, to the bit.
 */

const audio: AudioPort = { play() {}, stopAll() {} };
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
const step = (session: GameSession, input: InputFrame = EMPTY_INPUT) => {
  session.step(input);
  session.render(1);
};
const start = () => {
  const ui = createUiStore();
  const session = new GameSession({ render: new FakeRender(), audio, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 3, now: () => new Date(2026, 11, 6), traffic: "off" });
  session.newGame();
  return { session, ui };
};
/** Beside its driver's door (its left), on the carriageway. */
const besideIt = (session: GameSession) => {
  const { x, z, yaw } = POLICE_CAR_PLACE;
  const at = { x: x - Math.cos(yaw) * 2.2, z: z + Math.sin(yaw) * 2.2 };
  teleport(session, at.x, at.z, yaw - Math.PI / 2, 0, ground(at.x, at.z).y);
};
type Holder = { holder: { domain: DomainState } };
const patchDomain = (session: GameSession, patch: (d: DomainState) => DomainState): void => {
  const holder = (session.sim as unknown as Holder).holder;
  holder.domain = patch(holder.domain);
};
const carOf = (session: GameSession) => [...session.sim.world].find((e) => e.id === session.sim.session.driving)!;
/** The drive after the take: full thrust, a little to the left, then easing off. */
const drive = (i: number): InputFrame => press({ moveZ: i < 120 ? 1 : 0.4, moveX: i % 90 < 30 ? -0.3 : 0 });

describe("Tessen's patrol car taken and driven (ADR-0116 stage 3)", () => {
  it("offers it, takes it at -5 with Tessen, keeps Tessen in contact by its locator for 30 s, drives with an H on the dash", () => {
    const { session, ui } = start();
    besideIt(session);
    for (let i = 0; i < 120 && session.sim.session.focusPrompt !== TAKE_POLICE_PROMPT; i++) step(session);
    expect(session.sim.session.focusPrompt).toBe(TAKE_POLICE_PROMPT);
    expect(ui.getState().prompt ?? "").toContain("Take the patrol car");
    const tessen = session.sim.domain.reputation.tessen;
    step(session, press({ interact: true }));
    expect(session.sim.domain.reputation.tessen).toBe(tessen - 5);
    expect(session.sim.domain.flags).toContain(POLICE_CAR_TAKEN_FLAG);
    expect(session.sim.session.carAct?.kind).toBe("enter");
    // Someone phoned the theft in: Tessen hunts her (heat 1), nobody of it in sight.
    patchDomain(session, (d) => ({ ...d, heat: reportCrime(NO_HEAT, "theft", "tessen", carOf(session).position) }));
    // Its locator: Tessen knows where the car is while it runs (steps since the take), and it follows the car.
    const RUNS = 60 * POLICE_LOCATOR_SECONDS;
    let since = 1;
    let driven = 0;
    for (; since < RUNS - 2; since++) {
      if (session.sim.session.carAct) step(session);
      else step(session, drive(driven++));
      expect(session.sim.domain.heat.searching).toBe(false);
    }
    expect(driven).toBeGreaterThan(RUNS - 300);
    const car = carOf(session);
    expect(Math.hypot(session.sim.domain.heat.lastKnown!.x - car.position.x, session.sim.domain.heat.lastKnown!.z - car.position.z)).toBeLessThan(1);
    expect(Math.hypot(car.position.x - POLICE_CAR_PLACE.x, car.position.z - POLICE_CAR_PLACE.z)).toBeGreaterThan(40);
    expect(ui.getState().vehicle?.gear).toBe("H");
    expect(ui.getState().vehicle?.kmh).toBeGreaterThan(40);
    // No engine to hear: its drive is its repulsors' hum.
    expect(engineOf(session.sim)).toBeNull();
    // Past its 30 s the locator is off: nobody of Tessen sees her, the search begins.
    for (; since < RUNS + 30 && !session.sim.domain.heat.searching; since++) step(session, drive(driven++));
    expect(session.sim.domain.heat.searching).toBe(true);
    expect(since).toBeGreaterThanOrEqual(RUNS - 2);
  }, 20_000);

  it("saved on the way, loads the same drive: the same steps after it leave the car where they left it", async () => {
    const { session } = start();
    besideIt(session);
    for (let i = 0; i < 120 && session.sim.session.focusPrompt !== TAKE_POLICE_PROMPT; i++) step(session);
    step(session, press({ interact: true }));
    for (let i = 0; i < 600 && session.sim.session.carAct; i++) step(session);
    for (let i = 0; i < 90; i++) step(session, drive(i));
    expect(await session.saves.saveAsync("road")).toBe(true);
    const run = () => {
      for (let i = 90; i < 210; i++) step(session, drive(i));
      return JSON.stringify(session.sim.snapshot(null, "t", "").cars);
    };
    const first = run();
    expect(await session.saves.loadAsync("road")).toBe(true);
    const cars = session.sim.snapshot(null, "t", "").cars!;
    expect(cars.map((c) => [c.model, c.driving, c.repulsors?.length, c.locator !== undefined])).toEqual([["tessen-hover", true, 4, true]]);
    expect(run()).toBe(first);
    // The place stays empty: no patrol car stands there again.
    expect([...session.sim.world].filter((e) => e.view?.kind === "vehicle" && e.view.model === "tessen-hover")).toHaveLength(1);
  }, 20_000);
});
