import { describe, expect, it } from "vitest";
import { type DomainEvents, EventBus, type Weather, createDomainState, typicalWeather } from "@seki/core";
import { createUiStore, patchUi } from "@seki/ui";
import { HackingHud } from "../src/presenters/hacking-hud";
import { hudPartContext } from "../src/presenters/hud-part";

/*
 * ADR-0112, the fourth effect of the weather: the HUD learns when a storm jams the uplink, so the
 * quickhack list shows the RAM more the simulation takes; RAM updates keep it.
 */

const presenter = () => {
  let sky: Weather = typicalWeather("clear");
  const bus = new EventBus<DomainEvents>();
  const ui = createUiStore({ screen: "playing" });
  const domain = createDomainState();
  const hooks = { playerId: () => null, domain: () => domain, clock: () => "", tick: () => 0, ticksPerSecond: 30, damageMode: () => "off" as const, renderKnot: () => [], weather: () => sky };
  const hud = new HackingHud(hudPartContext(bus, ui, hooks));
  const frame = () => patchUi(ui, hud.frame({ tick: 0, found: new Map(), player: undefined, busy: false, calm: true }));
  const under = (w: Weather) => {
    sky = w;
  };
  return { bus, ui, frame, under };
};

describe("the storm on the HUD (ADR-0112)", () => {
  it("turns on in a storm, stays through RAM changes, off when the storm passes into rain", () => {
    const { bus, ui, frame, under } = presenter();
    frame();
    expect(ui.getState().ram.storm ?? false).toBe(false);
    under(typicalWeather("storm"));
    frame();
    expect(ui.getState().ram.storm).toBe(true);
    bus.emit("RamChanged", { current: 3, max: 8 });
    expect(ui.getState().ram).toEqual({ current: 3, max: 8, icepick: false, storm: true });
    under(typicalWeather("rain"));
    frame();
    expect(ui.getState().ram.storm).toBe(false);
  });
});
