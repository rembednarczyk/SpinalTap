import { beforeAll, describe, expect, it } from "vitest";
import { type AudioPort, EMPTY_INPUT, type EntityId, SAVE_SCHEMA_VERSION, type Transform, type ViewDescriptor } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence, checksum, decodeSave, encodeSave } from "@seki/persistence";
import { type Entity, PARKED_CARS, Simulation, stateHash } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { CITY_BUILD_MS, FakeRender, buildCity, teleport } from "./story-helpers";

/**
 * A save of 21.11-26.11 names the parked car she took by its index (G-978): loaded since v58, the car
 * is named by its place (ADR-0115 "Wykonanie (v58)"), so its bay on Plac Zamkowy stays empty in the
 * street and in the scenery, and the bay beside it keeps its car. Index 0 is the car park's first car
 * in every list of those days; an index the frozen table does not know is dropped.
 */

const audio: AudioPort = { play() {}, stopAll() {} };
const placeOf = (c: { readonly x: number; readonly z: number }) => `${c.x.toFixed(1)},${c.z.toFixed(1)}`;
/** Index 0 and 1 of the saves of 21.11-26.11: the car park's first two bays, both still with a car today. */
const TAKEN = "733.0,217.0";
const BESIDE = "733.0,222.4";

/** The parked cars' views on screen, by their place. */
class ParkedRender extends FakeRender {
  readonly parked = new Map<EntityId, string>();
  override spawn(id: EntityId, view: unknown, t: Transform) {
    super.spawn(id, view, t);
    const v = view as ViewDescriptor;
    if (v.kind === "vehicle" && v.parked) this.parked.set(id, placeOf(t.position));
  }
  override despawn(id: EntityId, reason: Parameters<FakeRender["despawn"]>[1]) {
    super.despawn(id, reason);
    this.parked.delete(id);
  }
  override clear() {
    this.parked.clear();
  }
  shows(place: string): boolean {
    return [...this.parked.values()].includes(place);
  }
}

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const frames = (session: GameSession, n: number) => {
  for (let i = 0; i < n; i++) {
    session.step(EMPTY_INPUT);
    session.render(1);
  }
};

describe("a save of 21.11-26.11 with a taken parked car's index (v57 to v58, G-978)", () => {
  beforeAll(buildCity, CITY_BUILD_MS);

  it("loads with the car named by its place: its bay empty in the street and the scenery, the next bay's car there", async () => {
    expect(PARKED_CARS.map(placeOf)).toEqual(expect.arrayContaining([TAKEN, BESIDE]));
    const render = new ParkedRender();
    const store = new MemorySaveStore();
    const session = new GameSession({ render, audio, persistence: new SavePersistence(store), ui: createUiStore(), story: STORY_SOURCE, seed: () => 3, now: () => new Date(2026, 10, 24), traffic: "off" });
    session.newGame();
    teleport(session, 742, 230);
    frames(session, 3);
    // Before: both cars stand, solid and drawn.
    const solid = (place: string) => [...session.sim.world].some((e: Entity) => e.parkedCar?.place === place);
    expect([solid(TAKEN), solid(BESIDE), render.shows(TAKEN), render.shows(BESIDE)]).toEqual([true, true, true, true]);

    // The same game as v57 wrote it after she took the car park's first car, with an index no list agreed on too.
    const now = session.sim.snapshot(null, "v57", "");
    const flags = [...now.domain.flags, "parked-taken:0", "parked-taken:40"].sort();
    store.data.set("v57", wrap({ ...now, version: 57, domain: { ...now.domain, flags } }));
    expect(await session.saves.loadAsync("v57")).toBe(true);
    frames(session, 3);

    expect(session.sim.domain.flags.filter((f) => f.startsWith("parked-taken:"))).toEqual([`parked-taken:${TAKEN}`]);
    expect([solid(TAKEN), solid(BESIDE), render.shows(TAKEN), render.shows(BESIDE)]).toEqual([false, true, false, true]);
  });

  it("goes on after a save and load of the migrated game (v58) as the game it was saved from", () => {
    const hash = (sim: Simulation) => stateHash(sim.snapshot(null, "t", ""));
    const fresh = Simulation.create({ seed: 3 });
    const p = fresh.player()!;
    p.position = { x: 742, y: p.position.y, z: 230 };
    p.prevPosition = p.position;
    for (let i = 0; i < 3; i++) fresh.step();
    const now = fresh.snapshot(null, "v57", "");
    const v57 = wrap({ ...now, version: 57, domain: { ...now.domain, flags: [...now.domain.flags, "parked-taken:0"].sort() } });
    const game = Simulation.fromSnapshot(decodeSave("v57", v57));
    for (let i = 0; i < 30; i++) game.step();
    const loaded = Simulation.fromSnapshot(decodeSave("v58", encodeSave(game.snapshot(null, "v58", ""))));
    expect(loaded.snapshot(null, "t", "").version).toBe(SAVE_SCHEMA_VERSION);
    expect(hash(loaded)).toBe(hash(game));
    for (let i = 0; i < 60; i++) {
      game.step();
      loaded.step();
    }
    expect(hash(loaded)).toBe(hash(game));
    expect([...loaded.world].filter((e: Entity) => e.parkedCar?.place === TAKEN || e.parkedCar?.place === BESIDE).map((e) => e.parkedCar!.place)).toEqual([BESIDE]);
  });
});
