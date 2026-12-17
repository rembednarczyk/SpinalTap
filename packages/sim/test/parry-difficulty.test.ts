import { describe, expect, it } from "vitest";
import { DIFFICULTY_PRESETS, type DifficultyProfile, type DomainState, type ItemInstance, WEAPON_CATALOG } from "@seki/core";
import { SIM_DT, Simulation, gangerEntity } from "../src";
import { collect, input, run, streetSim } from "./helpers";

const ticks = (seconds: number) => Math.ceil(seconds / SIM_DT - 1e-9);
const BATON = WEAPON_CATALOG.baton.melee!;

/** The street with no gangers, the player holding the baton drawn, on the difficulty `profile`. */
const simOn = (profile: DifficultyProfile): Simulation => {
  const base = streetSim({ seed: 5 });
  const d: DomainState = base.snapshot(null, "t", "").domain;
  const baton: ItemInstance = { uid: "i9", def: "baton", rarity: "common" };
  const domain: DomainState = {
    ...d,
    difficulty: profile,
    inventory: { ...d.inventory, items: [...d.inventory.items, baton], nextUid: d.inventory.nextUid + 1 },
    equipment: { ...d.equipment, melee: "i9", active: "melee" },
  };
  const sim = Simulation.fromSnapshot({ ...base.snapshot(null, "t", ""), domain });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  return sim;
};

/**
 * One and the same blow (ADR-0066 stage 3): an alerted Hebi brawler 1.5 m away swings, and the
 * player raises her guard `lead` seconds before it lands. Whether the guard parried it.
 */
const parried = (profile: DifficultyProfile, lead: number): boolean => {
  const sim = simOn(profile);
  run(sim, ticks(0.4));
  const p = sim.player()!;
  const e = gangerEntity(4000, { key: "brawler", position: { x: p.position.x, y: p.position.y, z: p.position.z + 1.5 }, yaw: Math.PI }, null, 10_000, p.chunk ?? "", undefined, "hebi_brawler");
  e.ai!.alerted = true;
  sim.world.add(e);
  const swing = collect(sim, "MeleeSwing");
  const blocked = collect<{ parried: boolean }>(sim, "AttackBlocked");
  while (swing.length === 0) sim.step();
  run(sim, ticks(BATON.npcWindup) - ticks(lead));
  run(sim, ticks(lead) + 4, input({ aim: true }));
  expect(blocked).toHaveLength(1);
  return blocked[0]!.parried;
};

describe("the difficulty's parry window (ADR-0066 stage 3)", () => {
  // Between the baton's own window (0.18 s) and Story's (x1.5, 0.27 s).
  const LEAD = 0.22;

  it("the same blow, guarded as early, is parried on Story and only blocked on Normal and Hard", () => {
    expect(BATON.block.parryWindow * DIFFICULTY_PRESETS.story.parryWindow).toBeGreaterThan(LEAD);
    expect(parried(DIFFICULTY_PRESETS.story, LEAD)).toBe(true);
    expect(parried(DIFFICULTY_PRESETS.normal, LEAD)).toBe(false);
    expect(parried(DIFFICULTY_PRESETS.hard, LEAD)).toBe(false);
  });

  it("a guard raised just before the blow parries it on Hard's shorter window too", () => {
    expect(parried(DIFFICULTY_PRESETS.hard, 0.08)).toBe(true);
  });
});
