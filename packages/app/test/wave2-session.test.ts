import { describe, expect, it } from "vitest";
import { EMPTY_INPUT } from "@seki/core";
import { METRO_STATIONS } from "@seki/sim";
import { setup, teleport } from "./story-helpers";

/** Wave 2 through the whole session (ADR-0035): the simulation's events are put on the bus by hand. */
describe("wave 2 in the session", () => {
  it("opens the line map from a kiosk interaction and holds the player during the ride", () => {
    const { session, ui } = setup();
    session.newGame();
    session.bus.emit("InteractionStarted", { targetId: 99, dialogueId: "metro", kind: "metro", station: "kanal" });
    expect(ui.getState().metroMap?.from).toBe("kanal");
    expect(ui.getState().dialogue).toBeNull();
    expect(session.inControl).toBe(false);
    // A ticket takes two steps (ADR-0071): without a destination the kiosk stays open, a choice only shows the route.
    session.intents.buyMetroTicket();
    expect(ui.getState().metroMap?.selected).toBeNull();
    session.intents.selectMetroStop("doki");
    expect(ui.getState().metroMap?.preview?.route).toEqual(["kanal", "targ", "doki"]);
    expect(session.inControl).toBe(false);
    session.intents.closeMetro();
    expect(session.inControl).toBe(true);
    session.bus.emit("MetroDeparted", { from: "kanal", to: "doki", seconds: 1 });
    expect(session.inControl).toBe(false);
    for (let i = 0; i < 30; i++) session.step(EMPTY_INPUT);
    expect(ui.getState().metroRide?.progress).toBeCloseTo(0.5, 1);
    session.bus.emit("MetroArrived", { station: "doki" });
    expect(ui.getState().metroRide).toBeNull();
    expect(session.inControl).toBe(true);
  });

  it("rides the real metro: the HUD survives the player being off the street", () => {
    const { session, ui } = setup();
    session.newGame();
    const from = METRO_STATIONS.find((s) => s.id === "shinsekai")!;
    // At the ticket machine on the platform under its entrance A (ADR-0071 stage 4).
    const machine = from.entrances[0];
    teleport(session, machine.ticket.x, machine.ticket.z, machine.ticketYaw, 0, machine.ticket.y);
    session.debug.openMetro("shinsekai");
    session.intents.selectMetroStop("kanal");
    session.intents.buyMetroTicket();
    let rode = false;
    for (let i = 0; i < 60 * 12 && !rode; i++) {
      session.step(EMPTY_INPUT);
      session.render(0);
      if (ui.getState().metroRide) rode = true;
    }
    expect(rode).toBe(true);
    const captions = new Set<string>();
    for (let i = 0; i < 60 * 12 && ui.getState().metroRide; i++) {
      captions.add(ui.getState().metroRide?.caption?.text ?? "");
      session.step(EMPTY_INPUT);
      session.render(0);
    }
    expect(ui.getState().metroRide).toBeNull();
    expect(session.sim.player()).toBeDefined();
    // The loudspeaker calls the one stop of the ride, and no station off it (ADR-0117).
    const text = [...captions].join("\n");
    expect(text).toContain("Tsugi wa Brama Krakowska");
    for (const other of METRO_STATIONS.filter((s) => s.id !== "kanal")) expect(text).not.toContain(other.name);
  });

  it("plays a street encounter through the dialogue panel, once at a time", () => {
    const { session, ui } = setup();
    session.newGame();
    session.bus.emit("EncounterStarted", { encounterId: "kanal_flowers", knot: "enc_kanal_flowers", npcId: null });
    const first = ui.getState().dialogue;
    expect(first?.lines.length).toBeGreaterThan(0);
    session.bus.emit("EncounterStarted", { encounterId: "kanal_fisherman", knot: "enc_kanal_fisherman", npcId: null });
    expect(ui.getState().dialogue).toBe(first);
  });

  it("switches the radio and keeps the station in the settings", () => {
    const { session, ui } = setup();
    session.newGame();
    session.intents.nextRadioStation();
    expect(ui.getState().settings.radioStation).toBe("drift");
    session.intents.setRadioStation(null);
    expect(ui.getState().settings.radioStation).toBeNull();
  });
});
