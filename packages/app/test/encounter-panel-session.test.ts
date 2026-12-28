import { SECONDS_PER_HOUR, type SaveSnapshot } from "@seki/core";
import type { GameSession } from "../src/game-session";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { openPanel } from "./open-panel";
import { CITY_BUILD_MS, buildCity, setup, steps, teleport } from "./story-helpers";

/*
 * G-2018: the street goes on under the phone, and a street scene opened its talk over it. It waits now as for the end of
 * a fight (G-2127): not logged as played, so neither the panel nor a save made meanwhile loses it.
 */

const VENDING = "kanal_vending";
let street: SaveSnapshot;
let g: ReturnType<typeof setup>;

/** Noon after the prologue, its day's crimes over, by the machine on the Rynek that talks to whoever comes near. */
beforeAll(() => {
  buildCity();
  const { session } = setup();
  session.newGame();
  const snap = session.saves.snapshot();
  street = { ...snap, domain: { ...snap.domain, flags: ["met_fixer"], clock: { seconds: 12 * SECONDS_PER_HOUR } } };
}, CITY_BUILD_MS);

beforeEach(() => {
  g = setup();
  g.session.restore(street, false);
});
afterEach(() => vi.restoreAllMocks());

const arrive = (session: GameSession): void => teleport(session, 590, -11);
const played = (session: GameSession) => session.sim.domain.encounters.used;
const talk = () => g.ui.getState().dialogue;

describe("a street scene and an open panel (G-2018)", () => {
  it("with nothing up it starts at once", () => {
    arrive(g.session);
    steps(g.session, 2);
    expect(played(g.session)).toEqual([VENDING]);
    expect(talk()).not.toBeNull();
  });

  it.each(["phone", "breach"] as const)("%s: it waits under it and starts once it is gone", (panel) => {
    openPanel(g.session, panel);
    arrive(g.session);
    steps(g.session, 120);
    expect(played(g.session)).toEqual([]);
    expect(talk()).toBeNull();
    g.session["c"][panel === "phone" ? "phone" : "hack"].closeSilently();
    steps(g.session, 1);
    expect(played(g.session)).toEqual([VENDING]);
    expect(talk()).not.toBeNull();
  });

  it("a save made while it waits still has it", () => {
    openPanel(g.session, "phone");
    arrive(g.session);
    steps(g.session, 30);
    const saved = g.session.saves.snapshot();
    g.session.restore(saved, false);
    expect(g.ui.getState().phoneOpen ?? false).toBe(false);
    steps(g.session, 2);
    expect(played(g.session)).toEqual([VENDING]);
  });
});
