import { describe, expect, it } from "vitest";
import { HEAT_SEARCH_RADIUS, type HeatState, NO_HEAT } from "@seki/core";
import { SIM_HZ } from "@seki/sim";
import { setup, steps } from "./story-helpers";

/*
 * The search circle on the minimap (ADR-0116 stage 6d): while Tessen searches for her it marks
 * 150 m round `lastKnown`, as Watch Dogs does; contact and the end of the chase take it away. It
 * reads the heat of the game's state, so a game loaded mid-search shows it before any HeatChanged.
 */

const searching: HeatState = { level: 2, faction: "tessen", searching: true, lastKnown: { x: 40.2, y: 0, z: -12.3 }, searchLeft: 25, cooldown: 0 };

/** A new game reloaded from its own snapshot with this heat, the HUD synced without a step. */
const withHeat = (heat: HeatState) => {
  const t = setup();
  t.session.newGame();
  steps(t.session, 1);
  const snap = t.session.saves.snapshot();
  t.session.restore({ ...snap, domain: { ...snap.domain, heat } }, false);
  t.session.syncHud();
  return t;
};

describe("search circle on the minimap (ADR-0116 stage 6d)", () => {
  it("marks 150 m round the last known position while Tessen searches, from a loaded game", () => {
    const { ui } = withHeat(searching);
    expect(HEAT_SEARCH_RADIUS).toBe(150);
    expect(ui.getState().searchArea).toEqual({ x: 40, z: -12.5, radius: HEAT_SEARCH_RADIUS });
  });

  it("shows none at contact, after the chase, or while another faction hunts her", () => {
    expect(withHeat({ ...searching, searching: false }).ui.getState().searchArea).toBeNull();
    expect(withHeat(NO_HEAT).ui.getState().searchArea).toBeNull();
    expect(withHeat({ ...searching, faction: "hebi" }).ui.getState().searchArea).toBeNull();
    expect(withHeat({ ...searching, lastKnown: null }).ui.getState().searchArea).toBeNull();
  });

  it("goes when the search runs out, and on a new game", () => {
    const { session, ui } = withHeat({ ...searching, level: 1, searchLeft: 0.5 });
    expect(ui.getState().searchArea).not.toBeNull();
    steps(session, SIM_HZ);
    expect(session.sim.domain.heat.level).toBe(0);
    expect(ui.getState().searchArea).toBeNull();
    session.restore({ ...session.saves.snapshot(), domain: { ...session.sim.domain, heat: searching } }, false);
    session.syncHud();
    expect(ui.getState().searchArea).not.toBeNull();
    session.newGame();
    session.syncHud();
    expect(ui.getState().searchArea).toBeNull();
  });
});
