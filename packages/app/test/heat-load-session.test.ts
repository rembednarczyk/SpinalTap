import { describe, expect, it } from "vitest";
import { type HeatState, NO_HEAT } from "@seki/core";
import { setup, steps } from "./story-helpers";

/*
 * G-1515: the stars and the last-known silhouette come from HeatChanged, which a loaded game does
 * not send again. The HUD takes the saved heat at the load, so a game loaded mid-chase shows it
 * at once, not at the next change of the heat.
 */

const chase: HeatState = { level: 2, faction: "tessen", searching: false, lastKnown: { x: 40.2, y: 0, z: -12.3 }, searchLeft: 30, cooldown: 0 };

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

describe("heat on the HUD after a load (G-1515)", () => {
  it("shows the saved chase at once and keeps it while the game runs", () => {
    const { session, ui } = withHeat(chase);
    expect(ui.getState().heat).toEqual({ level: 2, searching: false, ending: false });
    steps(session, 30);
    expect(session.sim.domain.heat.level).toBe(2);
    expect(ui.getState().heat.level).toBe(2);
  });

  it("shows a saved search dimmed, blinking near its end, with the silhouette at the last known position", () => {
    const { ui } = withHeat({ ...chase, searching: true, searchLeft: 3 });
    expect(ui.getState().heat).toEqual({ level: 2, searching: true, ending: true });
    expect(ui.getState().lastKnown).toEqual({ x: 40, z: -12.5 });
    expect(withHeat({ ...chase, searching: true, searchLeft: 25 }).ui.getState().heat.ending).toBe(false);
  });

  it("shows no heat for a calm save or a new game, and the next change of the heat still counts", () => {
    const calm = withHeat(NO_HEAT);
    expect(calm.ui.getState().heat.level).toBe(0);
    expect(calm.ui.getState().lastKnown).toBeNull();
    const { session, ui } = withHeat(chase);
    session.restore({ ...session.saves.snapshot(), domain: { ...session.sim.domain, heat: NO_HEAT } }, false);
    session.syncHud();
    expect(ui.getState().heat.level).toBe(0);
    session.restore({ ...session.saves.snapshot(), domain: { ...session.sim.domain, heat: chase } }, false);
    session.newGame();
    session.syncHud();
    expect(ui.getState().heat.level).toBe(0);
    session.bus.emit("HeatChanged", { level: 1, previous: 0, searching: false, lastKnown: null, searchLeft: 20 });
    session.syncHud();
    expect(ui.getState().heat).toEqual({ level: 1, searching: false, ending: false });
  });
});
