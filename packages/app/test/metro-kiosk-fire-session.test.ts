import { beforeAll, describe, expect, it } from "vitest";
import { METRO_STATIONS, gangerEntity } from "@seki/sim";
import { CITY_BUILD_MS, buildCity, frame, setup, steps, teleport } from "./story-helpers";

/*
 * G-1952: the ticket kiosk is a conversation to the simulation (`dialogueActive`), so fire ends it
 * (ADR-0016). The line map goes with it and she has the controls back, as from a talk or a shop.
 */

/** At the kiosk of Shinsekai with its line map up, opened with the interact key. */
const atKiosk = () => {
  const t = setup();
  const { session, ui } = t;
  session.newGame();
  const { ticket, ticketYaw } = METRO_STATIONS.find((s) => s.id === "shinsekai")!.entrances[0]!;
  teleport(session, ticket.x, ticket.z, ticketYaw, 0, ticket.y);
  steps(session, 5);
  steps(session, 1, frame({ interact: true }));
  expect(ui.getState().metroMap).not.toBeNull();
  expect(session.sim.session.dialogueActive).toBe(true);
  expect(session.inControl).toBe(false);
  return t;
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("the metro's kiosk under fire (G-1952)", () => {
  it("closes when a guard shoots at her, and gives the controls back", () => {
    const { session, ui } = atKiosk();
    const reasons: string[] = [];
    session.bus.on("DialogueInterrupted", (e) => reasons.push(e.reason));
    const at = session.sim.player()!.position;
    const guard = gangerEntity(90010, { key: "test-guard", position: { ...at, z: at.z + 6 }, yaw: Math.PI }, null, 1e6, "test", undefined, "tessen_guard");
    guard.ai!.alerted = true;
    session.sim.world.add(guard);
    for (let i = 0; i < 480 && reasons.length === 0; i++) steps(session, 1);
    expect(reasons).toHaveLength(1);
    expect(session.sim.session.dialogueActive).toBe(false);
    expect(ui.getState().metroMap).toBeNull();
    expect(session.inControl).toBe(true);
  });

  it("stays up while nobody shoots", () => {
    const { session, ui } = atKiosk();
    steps(session, 120);
    expect(ui.getState().metroMap).not.toBeNull();
    expect(session.sim.session.dialogueActive).toBe(true);
  });
});
