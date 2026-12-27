import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { Simulation } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { ArenaRun, arenaSimulation } from "../src/arena/arena-run";
import { SITUATIONS, SITUATION_IDS, type SituationId, inputsOf } from "../src/arena/situations";
import { GameSession } from "../src/game-session";
import { arenaCalls, renderCalls } from "./fixtures/render-calls";
import { CITY_BUILD_MS, buildCity } from "./story-helpers";

/*
 * The arena hands the renderer what the game does (ADR-0144): the game's own session plays the situation's world with
 * the same input, and every call of the two is held together, arguments and order, step by step. What the arena may
 * leave out is on `LEFT_OUT` with its reason; a difference not on it is mended by moving the call to a shared part.
 */

const HOUR = 13;

const LEFT_OUT: readonly { readonly call: RegExp; readonly why: string }[] = [
  { call: /^playEffect \[\{"kind":"(alarm-light|line-screens|line-wrecks)"/, why: "Tessen's W-3 hall by its job: a room of the city, which the arena has none of" },
  { call: /^playEffect \[\{"kind":"fara-holo"/, why: "the hologram on the parish church's ruins: a place of the city" },
];

/** The game on the situation's world: a new game whose simulation is the arena's. */
const gameOn = (id: SituationId) => {
  const render = renderCalls();
  const session = new GameSession({
    render,
    audio: { play() {}, stopAll() {} },
    persistence: new SavePersistence(new MemorySaveStore()),
    ui: createUiStore(),
    story: STORY_SOURCE,
    seed: () => SITUATIONS[id].seed,
    now: () => new Date(2026, 11, 26),
    weather: "clear",
  });
  render.take();
  const create = Simulation.create;
  vi.spyOn(Simulation, "create").mockImplementationOnce(() => {
    vi.spyOn(Simulation, "create").mockImplementation(create);
    return arenaSimulation(SITUATIONS[id], { hour: HOUR }, session.bus);
  });
  session.newGame();
  return { session, render };
};

describe("the arena's calls to the renderer (ADR-0144)", () => {
  beforeAll(buildCity, CITY_BUILD_MS);
  afterEach(() => vi.restoreAllMocks());

  it.each(SITUATION_IDS)("%s: the game's, call by call", (id) => {
    const { session, render: game } = gameOn(id);
    const render = arenaCalls();
    const run = new ArenaRun(render, SITUATIONS[id], { hour: HOUR });
    const used = new Set<RegExp>();
    const same = (step: number): string[] => {
      const wanted = game.take().filter((c) => !LEFT_OUT.some(({ call }) => call.test(c) && used.add(call)));
      const calls = render.take();
      const at = Array.from({ length: Math.max(calls.length, wanted.length) }).findIndex((_, i) => calls[i] !== wanted[i]);
      expect({ step, at, arena: calls[at], game: wanted[at] }).toEqual({ step, at: -1, arena: undefined, game: undefined });
      return calls;
    };
    const all = same(0);
    inputsOf(SITUATIONS[id]).forEach((input, i) => {
      // A picture between the last two steps, as the panel's slower speeds draw it, then one at a step's end.
      const alpha = i % 2 === 0 ? 0.25 : 1;
      session.step(input);
      session.render(alpha);
      run.advance();
      run.draw(alpha);
      all.push(...same(i + 1));
    });
    // Two simulations were compared, she moved in them, and nothing on the list is there for nothing.
    expect(run.sim).not.toBe(session.sim);
    const her = run.sim.player()!.id;
    expect(all.filter((c) => c.startsWith(`updateTransform [${her},`))).toHaveLength(inputsOf(SITUATIONS[id]).length);
    expect(used.size).toBe(LEFT_OUT.length);
  });

  // No situation has a taunt or a change of camera yet: said on both buses, they reach the renderer alike.
  it("what only a situation to come would show: a man's taunt, the camera's mode", () => {
    const { session, render: game } = gameOn("cios");
    const render = arenaCalls();
    const run = new ArenaRun(render, SITUATIONS.cios, { hour: HOUR });
    game.take();
    render.take();
    const said = [session, run].map(({ bus, sim }) => {
      const him = [...sim.world].find((e) => e.enemy)!;
      bus.emit("NpcReacted", { entityId: him.id, reaction: "taunt", faction: "hebi" });
      bus.emit("CameraModeChanged", { mode: "FPP" });
      return him.id;
    });
    const calls = render.take();
    expect(calls).toEqual(game.take());
    expect(calls).toEqual([expect.stringContaining(`"kind":"talk","entityId":${said[1]}`), 'setCameraMode ["FPP"]']);
  });
});
