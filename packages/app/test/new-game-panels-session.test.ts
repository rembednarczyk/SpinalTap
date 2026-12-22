import { beforeAll, describe, expect, it } from "vitest";
import { PANEL_TRAITS, type PanelId } from "../src/panels";
import { openPanel } from "./open-panel";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-1987: a new game from the death screen starts with no panel of the game she died in. Death closes only what a
 * change of screen closes (`closesOnScreenChange`), so the phone and the breach stayed up into the new game and held
 * the controls. Every panel of the registry is gone through: a new one joins by itself.
 */

const PANELS = Object.keys(PANEL_TRAITS) as PanelId[];

/** The panels up, by the registry's own word. */
const up = (session: ReturnType<typeof setup>["session"]): PanelId[] => PANELS.filter((id) => session["c"].panels["handles"][id].isOpen());

beforeAll(buildCity, CITY_BUILD_MS);

describe("a new game from the death screen (G-1987)", () => {
  it.each(PANELS)("ends with the old game: %s", (panel) => {
    const { session, ui } = setup();
    session.newGame();
    steps(session, 1);
    openPanel(session, panel);
    expect(up(session)).toEqual([panel]);
    session["view"].set("dead");

    session.intents.newGame();
    expect(up(session)).toEqual([]);
    expect(ui.getState()).toMatchObject({ screen: "playing", phoneOpen: false, breach: null, dialogue: null, shopOpen: false, loot: null, characterTab: null, metroMap: null, metroRide: null, wait: null, endScreen: null });
    // She has the controls at once.
    expect(session.inControl).toBe(true);
  });
});
