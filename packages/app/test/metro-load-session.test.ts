import { describe, expect, it } from "vitest";
import { type AudioPort, EMPTY_INPUT, type MetroRideView, metroRideSeconds } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { METRO_STATIONS, SIM_HZ, metroStation } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { METRO_STATION_NAMES } from "../src/metro";
import { FakeRender, teleport } from "./story-helpers";

/** A renderer that keeps the metro rides handed to it; `clear` drops the ride, as `BabylonRenderer.clear` does. */
class RideRender extends FakeRender {
  rides: (MetroRideView | null)[] = [];
  setMetroRide(ride: MetroRideView | null) {
    this.rides.push(ride);
  }
  override clear() {
    this.rides.push(null);
  }
}

const RIDE = metroRideSeconds("shinsekai", "kanal");

/**
 * A save made in the metro car (ADR-0034) loads in the car: the renderer gets the ride back, the same way as on
 * `MetroDeparted`, with the seconds left, so the cells and the platform signs stream round the destination
 * platform rather than round the camera (ADR-0115, commit 5), and the street's rain stays above (G-1048).
 */
describe("a game loaded in the metro car", () => {
  it("puts the ride back on screen and in the renderer with the seconds left, until the arrival", async () => {
    const sounds: boolean[] = [];
    const audio: AudioPort = { play() {}, stopAll() {}, setMetroRide: (r) => void sounds.push(r) };
    const render = new RideRender();
    const ui = createUiStore();
    const persistence = new SavePersistence(new MemorySaveStore());
    const session = new GameSession({ render, audio, persistence, ui, story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27) });
    session.newGame();
    const machine = METRO_STATIONS.find((s) => s.id === "shinsekai")!.entrances[0]!;
    teleport(session, machine.ticket.x, machine.ticket.z, machine.ticketYaw, 0, machine.ticket.y);
    session.debug.openMetro("shinsekai");
    session.intents.selectMetroStop("kanal");
    session.intents.buyMetroTicket();
    session.step(EMPTY_INPUT);
    // The departure hands the ride to the renderer.
    expect(session.sim.domain.metro.ride).toMatchObject({ from: "shinsekai", to: "kanal" });
    expect(render.rides.at(-1)).toMatchObject({ from: "shinsekai", to: "kanal", seconds: RIDE });
    // With the riders of the car (ADR-0117 §6). The first ride of a game: a load in the car seats the same ones (same seed, empty memory).
    const cast = render.rides.at(-1)!.cast;
    expect(cast).toBeDefined();

    // Two seconds into the ride, saved and loaded.
    for (let i = 0; i < 2 * SIM_HZ; i++) session.step(EMPTY_INPUT);
    await persistence.save("car", session.sim.snapshot(null, "car", ""));
    sounds.length = 0;
    render.rides = [];
    expect(await session.saves.loadAsync("car")).toBe(true);

    // The renderer's `clear` dropped the ride; the load hands it back with what is left of it.
    expect(render.rides[0]).toBeNull();
    const back = render.rides.at(-1);
    expect(back).toMatchObject({ from: "shinsekai", to: "kanal" });
    expect(back!.seconds).toBeCloseTo(RIDE - 2, 1);
    expect(back!.cast).toEqual(cast);
    // The ride screen and the car's sound, as after a departure; no save in the car.
    expect(ui.getState().metroRide).toMatchObject({ fromName: METRO_STATION_NAMES.shinsekai, toName: METRO_STATION_NAMES.kanal });
    expect(ui.getState().metroRide!.progress).toBeCloseTo(2 / RIDE, 1);
    expect(sounds.at(-1)).toBe(true);
    expect(session.saves.canSave()).toBe(false);

    // Until the arrival on the destination platform: then the city, the street's sound and the player back.
    for (let i = 0; i < (RIDE + 1) * SIM_HZ && session.sim.domain.metro.ride; i++) session.step(EMPTY_INPUT);
    expect(session.sim.domain.metro.ride).toBeNull();
    expect(render.rides.at(-1)).toBeNull();
    expect(ui.getState().metroRide).toBeNull();
    expect(sounds.at(-1)).toBe(false);
    const p = session.sim.player()!.position;
    const off = metroStation("kanal").arrival;
    expect({ x: p.x, z: p.z }).toEqual({ x: off.x, z: off.z });
  });
});
