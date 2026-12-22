import { beforeAll, describe, expect, it } from "vitest";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-1951: the RAM on the HUD comes from RamChanged, which a new game and a load do not send (the
 * simulation takes the RAM it starts with as known). The HUD takes the domain's at the reset; with
 * a full pool nothing would ever correct it, and the touch hack list stays off above it.
 */

/** A new game reloaded from its own snapshot with this RAM and Net, the last game's RAM (`before`) on the HUD. */
const loaded = (ram: number, before: number, net?: number) => {
  const t = setup();
  t.session.newGame();
  const snap = t.session.saves.snapshot();
  t.session.bus.emit("RamChanged", { current: before, max: 8 });
  const { domain } = snap;
  const progression = net === undefined ? domain.progression : { ...domain.progression, attributes: { ...domain.progression.attributes, net } };
  t.session.restore({ ...snap, domain: { ...domain, progression, netrun: { ...domain.netrun, ram } } }, false);
  return t;
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("RAM on the HUD after a load and a new game (G-1951)", () => {
  it("a new game starts on its full pool, not on what the last game had left", () => {
    const { session, ui } = setup();
    session.newGame();
    session.bus.emit("RamChanged", { current: 1, max: 20 });
    expect(ui.getState().ram).toMatchObject({ current: 1, max: 20 });
    session.newGame();
    expect(ui.getState().ram).toMatchObject({ current: 8, max: 8 });
    steps(session, 30);
    expect(ui.getState().ram.current).toBe(Math.floor(session.sim.domain.netrun.ram));
  });

  it("a load shows the saved RAM in whole units, whatever was on the HUD", () => {
    expect(loaded(1.7, 8).ui.getState().ram).toMatchObject({ current: 1, max: 8 });
    expect(loaded(8, 1).ui.getState().ram).toMatchObject({ current: 8, max: 8 });
    expect(loaded(0, 8).ui.getState().ram).toMatchObject({ current: 0, max: 8 });
  });

  it("a load shows the saved character's pool, grown by Net", () => {
    const { session, ui } = loaded(3, 8, 9);
    const { max } = ui.getState().ram;
    expect(max).toBeGreaterThan(8);
    // The same pool the simulation fills to.
    session.sim["holder"].domain = { ...session.sim.domain, netrun: { ...session.sim.domain.netrun, ram: max - 0.05 } };
    steps(session, 600);
    expect(session.sim.domain.netrun.ram).toBe(max);
    expect(ui.getState().ram).toMatchObject({ current: max, max });
  });
});
