import type { AbilityState, EffectDescriptor } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { CITY_BUILD_MS, buildCity, setup, steps } from "./story-helpers";

/*
 * G-1898: the overdrive's look (the drained colours, the speed lines, the slowed rain) follows `AbilityActivated` and
 * `AbilityEnded`. A clear of the renderer turns it off, so a game loaded in the overdrive has it turned on again.
 */

/** A new game loaded from its own snapshot with this ability; what the renderer heard of the overdrive since the load began. */
const loaded = (ability: AbilityState) => {
  const t = setup();
  t.session.newGame();
  steps(t.session, 1);
  const snap = t.session.saves.snapshot();
  const heard: ("clear" | "on" | "off")[] = [];
  const { render } = t;
  const played = render.playEffect.bind(render);
  render.clear = () => void heard.push("clear");
  render.playEffect = (e: EffectDescriptor) => {
    if (e.kind === "overdrive") heard.push(e.active ? "on" : "off");
    played(e);
  };
  t.session.restore({ ...snap, domain: { ...snap.domain, ability } }, false);
  t.session.render(0);
  return { ...t, heard };
};

describe("the overdrive's look after a load (G-1898)", () => {
  beforeAll(buildCity, CITY_BUILD_MS);

  it("comes back after the clear for a save made in the overdrive, once, and goes when it ends", () => {
    const { session, heard } = loaded({ activeTime: 0.1, cooldown: 12 });
    expect(heard).toEqual(["clear", "on"]);
    steps(session, 30);
    expect(session.sim.domain.ability.activeTime).toBe(0);
    expect(heard).toEqual(["clear", "on", "off"]);
  });

  it("stays off for a save made out of the overdrive, the ability cooling down or ready, and for a new game", () => {
    expect(loaded({ activeTime: 0, cooldown: 5 }).heard).toEqual(["clear"]);
    const { session, heard } = loaded({ activeTime: 2, cooldown: 12 });
    session.newGame();
    session.render(0);
    expect(heard).toEqual(["clear", "on", "clear"]);
  });
});
