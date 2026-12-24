import type { AudioPort, EffectDescriptor, RenderPort } from "@seki/core";
import { SIM_DT, gangerEntity } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CharacterRig } from "../../engine/src/renderer/character-rig";
import { taunting } from "../../engine/src/renderer/clips/taunt-clip";
import { furthest, joints } from "../../engine/test/stance-rig";
import { presenterContext } from "../src/presenters/context";
import { presentWorld } from "../src/presenters/world";
import { closeRenderer, game, openRenderer, playEffect, ticks } from "./melee-stage";

/*
 * The thug's challenge as the game shows it (ADR-0125 4b2b2): the simulation's event, the presenter's line and effect,
 * the renderer's figure. He runs at her from 9 m, stops to taunt her and comes on to hit.
 */

beforeAll(openRenderer);
afterAll(closeRenderer);

const NPC = 4000;
/** Her with her fists up and a thug `dz` ahead of her who goes for her from the first step on. */
const meet = (dz: number, locale: "en" | "pl" = "pl") => {
  const g = game();
  const ui = createUiStore();
  ui.setState({ settings: { ...ui.getState().settings, locale } });
  const effects: EffectDescriptor[] = [];
  const render = { playEffect: (e: EffectDescriptor) => (effects.push(e), playEffect(e)) } as unknown as RenderPort;
  const hooks = { playerId: () => g.p.id } as unknown as Parameters<typeof presenterContext>[4];
  const offs = presentWorld(presenterContext(g.sim.bus, render, { play: () => {} } as unknown as AudioPort, ui, hooks));
  const at = { ...g.p.position, z: g.p.position.z + dz };
  const thug = g.sim.world.add(gangerEntity(NPC, { key: "thug", position: at, yaw: Math.PI }, null, 10_000, g.p.chunk ?? "", undefined, "hebi_thug"));
  g.step(ticks(0.3));
  const fists = [g.rig(NPC).drawn];
  thug.ai!.alerted = true;
  const toasts = (): unknown[] => ui.getState().toasts.map((t) => t.text);
  return { ...g, thug, fists, effects, toasts, end: () => (offs.forEach((off) => off()), g.end()) };
};
type Meeting = ReturnType<typeof meet>;
const until = (m: Meeting, seen: (r: CharacterRig) => boolean, seconds: number): number => {
  for (let i = 1; i <= ticks(seconds); i++) {
    m.step(1);
    if (seen(m.rig(NPC))) return i * SIM_DT;
  }
  return Infinity;
};

describe("the thug's challenge in the game (ADR-0125 4b2b2)", () => {
  it.each([["pl", "„No chodź. Bez zabawek.”"], ["en", "“Come on then. No toys.”"]] as const)("one line and one gesture a fight, in the player's language (%s)", (locale, line) => {
    const m = meet(9, locale);
    m.step(ticks(6));
    expect(m.toasts()).toEqual([line]);
    expect(m.effects.filter((e) => e.kind === "talk")).toEqual([{ kind: "talk", entityId: NPC, seconds: 1.5 }]);
    m.end();
  });

  it("runs up, taunts and comes on without a joint jumping, for as long as the simulation stands him", () => {
    const m = meet(9);
    expect(until(m, taunting, 3)).toBeLessThan(2);
    let last = joints(m.rig(NPC));
    // The most the lead fist drops from where the stance has it: the gesture is seen.
    const lead = (): number => m.rig(NPC).wristL.getAbsolutePosition().y;
    let [stood, low] = [0, Infinity];
    // On past its end by the time it takes to give way, still on his way to her.
    for (let i = 0; i < ticks(1.9); i++) {
      const from = m.rig(NPC).root.position.clone();
      m.step(1);
      const by = m.rig(NPC).root.position.subtract(from);
      const now = joints(m.rig(NPC));
      expect(furthest(now, last.map((p) => p.add(by))), `frame ${i}`).toBeLessThan(0.15);
      last = now;
      if (m.thug.velocity!.z === 0) stood += SIM_DT;
      low = Math.min(low, lead());
    }
    expect(stood).toBeGreaterThan(1.45);
    expect(stood).toBeLessThan(1.55);
    expect(taunting(m.rig(NPC))).toBe(false);
    expect(lead() - low).toBeGreaterThan(0.1);
    m.end();
  });

  it("keeps his fists down till he fights, and has them up for the challenge", () => {
    const m = meet(4);
    expect(m.fists).toEqual([0]);
    until(m, taunting, 1);
    let last = joints(m.rig(NPC));
    for (let i = 0; i < ticks(0.5); i++) {
      m.step(1);
      const now = joints(m.rig(NPC));
      expect(furthest(now, last), `frame ${i}`).toBeLessThan(0.15);
      last = now;
    }
    expect(m.rig(NPC).drawn).toBe(1);
    m.thug.ai!.alerted = false;
    m.thug.position = { ...m.thug.position, z: m.thug.position.z + 60 };
    m.step(ticks(0.5));
    expect(m.thug.ai!.alerted).toBe(false);
    m.thug.position = { ...m.thug.position, z: m.thug.position.z - 45 };
    m.thug.yaw = 0;
    m.step(ticks(0.5));
    expect(m.rig(NPC).drawn).toBe(0);
    m.end();
  });

  it("knocked out in it, he is out of it at once", () => {
    const m = meet(4);
    until(m, taunting, 1);
    m.step(ticks(0.5));
    expect(taunting(m.rig(NPC))).toBe(true);
    m.thug.unconscious = true;
    m.step(1);
    expect(taunting(m.rig(NPC))).toBe(false);
    m.end();
  });
});
