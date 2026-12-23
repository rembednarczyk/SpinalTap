import { type EffectDescriptor, type HeatState, NO_HEAT } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-1520: the red-blue glow at the frame's edges follows `HeatChanged`, which a load does not send again, and a clear of
 * the renderer turns it off. A game loaded mid-chase has it turned on again, the same as in the game that was saved.
 */

type Glow = Extract<EffectDescriptor, { kind: "heat" }>;
const chase: HeatState = { level: 2, faction: "tessen", searching: false, lastKnown: { x: 40, y: 0, z: -12 }, searchLeft: 30, cooldown: 0 };

/** A game in progress; what its renderer hears of the glow from now on. */
const playing = () => {
  const t = setup();
  t.session.newGame();
  steps(t.session, 1);
  const heard: ("clear" | Glow)[] = [];
  const { render } = t;
  const played = render.playEffect.bind(render);
  render.clear = () => void heard.push("clear");
  render.playEffect = (e: EffectDescriptor) => {
    if (e.kind === "heat") heard.push(e);
    played(e);
  };
  const load = (heat: HeatState): void => {
    const snap = t.session.saves.snapshot();
    t.session.restore({ ...snap, domain: { ...snap.domain, heat } }, false);
    t.session.render(0);
  };
  return { ...t, heard, load };
};

describe("the glow of a pursuit after a load (G-1520)", () => {
  beforeAll(buildCity, CITY_BUILD_MS);

  it("follows the heat of the running game, down to none", () => {
    const { session, heard } = playing();
    session.bus.emit("HeatChanged", { level: 2, previous: 0, searching: true, lastKnown: null, searchLeft: 9 });
    session.bus.emit("HeatChanged", { level: 0, previous: 2, searching: false, lastKnown: null, searchLeft: 0 });
    expect(heard).toEqual([{ kind: "heat", level: 2, searching: true }, { kind: "heat", level: 0, searching: false }]);
  });

  it.each([
    ["a chase", chase],
    ["a search", { ...chase, searching: true }],
    ["the lowest heat", { ...chase, level: 1 }],
  ] as const)("comes back after the clear for %s, once, as the game that was saved had it", (_, heat) => {
    const { session, heard, load } = playing();
    session.bus.emit("HeatChanged", { ...heat, previous: 0 } as Parameters<typeof session.bus.emit<"HeatChanged">>[1]);
    const inPlay = heard.splice(0);
    load(heat);
    expect(inPlay).toEqual([{ kind: "heat", level: heat.level, searching: heat.searching }]);
    session.render(0);
    expect(heard).toEqual(["clear", ...inPlay]);
  });

  it("stays off for a calm save and for a new game out of a chase", () => {
    const { session, heard, load } = playing();
    load(NO_HEAT);
    expect(heard).toEqual(["clear"]);
    load(chase);
    heard.length = 0;
    session.newGame();
    session.render(0);
    expect(heard).toEqual(["clear"]);
  });
});
