import type { DomainState, ItemInstance, TraitId, WeaponId } from "@seki/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type MeleeGame, closeRenderer, game, openRenderer } from "./melee-stage";

/*
 * A blow starts with the weapon in her hand (ADR-0132 E14j): the figure's hand is on the grip half way through its
 * draw, and the game takes the attack only after that, for the quickest weapon too. Sooner, the blade went from its
 * sheath to the fist in one picture.
 */

beforeAll(openRenderer);
afterAll(closeRenderer);

const give = (g: MeleeGame, def: WeaponId, traits: readonly TraitId[], slot: "melee" | "secondary"): void => {
  const { holder } = g.sim as unknown as { holder: { domain: DomainState } };
  const d = holder.domain;
  const item: ItemInstance = { uid: `t-${slot}`, def, rarity: "common", traits };
  holder.domain = { ...d, inventory: { ...d.inventory, items: [...d.inventory.items, item] }, equipment: { ...d.equipment, [slot]: item.uid } };
};

/** The attack held from the picture after `slot` was asked for: how far the draw was as the blow started. */
const drawnAtBlow = (g: MeleeGame, slot: number): number => {
  g.step(1, { weaponSlot: slot });
  for (let i = 0; i < 90; i++) {
    g.step(1, { fire: true });
    if (g.p.melee!.phase !== "idle") return g.rig().drawn;
  }
  throw new Error("no blow");
};

describe.each(["shirasaya", "baton"] as const)("a %s drawn with the attack held", (def) => {
  it("strikes from the hand, out of its place and after the pistol", () => {
    const g = game();
    give(g, def, ["balanced"], "melee");
    give(g, "unity9", ["quick_draw"], "secondary");
    g.step(1, { toggleWeapon: true });
    g.step(60);
    expect(g.p.combatant!.holstered).toBe(true);
    expect(g.rig().drawn).toBe(0);
    const out = drawnAtBlow(g, 3);
    g.step(90);
    g.step(1, { weaponSlot: 2 });
    g.step(90);
    expect(g.rig().drawn).toBe(1);
    const after = drawnAtBlow(g, 3);
    g.end();
    expect(out).toBeGreaterThanOrEqual(0.5);
    expect(after).toBeGreaterThanOrEqual(0.5);
  });
});
