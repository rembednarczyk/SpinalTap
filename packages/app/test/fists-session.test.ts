import { beforeAll, describe, expect, it } from "vitest";
import type { EffectDescriptor } from "@seki/core";
import { FIST_COMBAT_TIME, SIM_DT } from "@seki/sim";
import { CITY_BUILD_MS, buildCity, frame, giveKaitoPistol, setup, steps, teleport } from "./story-helpers";

/**
 * Fists in the game (the user's report of 17.12, ADR-0125 p. 3a): the session, its presenters and
 * the render port as the game runs them, without a renderer (ADR-0046). Slot 3 brings the fists
 * neutral (lowered, the weapon put away for the rig); a blow raises them at once into the fight,
 * which lasts FIST_COMBAT_TIME after the last blow; the guard raises them while it is held.
 */
beforeAll(buildCity, CITY_BUILD_MS);

const ticks = (seconds: number) => Math.ceil(seconds / SIM_DT - 1e-9);

const start = () => {
  const { session, render } = setup();
  session.newGame();
  giveKaitoPistol(session);
  const drawn: { drawn: boolean; instant: boolean }[] = [];
  const play = render.playEffect.bind(render);
  render.playEffect = (e: EffectDescriptor) => {
    play(e);
    if (e.kind === "weapon" && e.entityId === session.sim.player()!.id) drawn.push({ drawn: e.drawn, instant: e.instant === true });
  };
  // Out of the capsule room onto Plac Litewski.
  teleport(session, 70, -50, 0);
  steps(session, 30);
  return { session, last: () => drawn.at(-1) };
};

describe("bare fists in a session (the user's report of 17.12)", () => {
  it("come up neutral, rise into the fight at a blow and drop FIST_COMBAT_TIME after the last one", () => {
    const { session: s, last } = start();
    steps(s, 1, frame({ weaponSlot: 3 }));
    expect(s.sim.player()!.combatant!.weapon).toBe("fists");
    // The switch drew them (`WeaponSwitched`); neutral, they are put down again in the same frame.
    expect(last()).toEqual({ drawn: false, instant: false });
    steps(s, ticks(0.5));
    steps(s, 1, frame({ fire: true }));
    expect(s.sim.player()!.melee!.phase).toBe("windup");
    expect(last()).toEqual({ drawn: true, instant: true });
    steps(s, ticks(FIST_COMBAT_TIME - 0.1));
    expect(last()!.drawn).toBe(true);
    steps(s, ticks(0.2));
    expect(last()!.drawn).toBe(false);
  });

  it("rise with the guard while it is held", () => {
    const { session: s, last } = start();
    steps(s, 1, frame({ weaponSlot: 3 }));
    steps(s, ticks(0.5));
    steps(s, ticks(0.3), frame({ aim: true }));
    expect(s.sim.player()!.melee!.guard).toBe(true);
    expect(last()).toEqual({ drawn: true, instant: false });
    steps(s, ticks(0.3));
    expect(last()).toEqual({ drawn: false, instant: false });
  });
});
