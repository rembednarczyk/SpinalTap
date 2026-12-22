import { describe, expect, it } from "vitest";
import { type DomainState, type ItemInstance, TRAIT_CATALOG } from "@seki/core";
import { playerStatsOf } from "../src";
import { streetSim } from "./helpers";

/*
 * The player's stats follow the worn pieces as the inventory holds them (G-386): a garment's traits
 * are read from `inventory.items` (a lightweight jacket speeds her up), so a new inventory under the
 * same equipment is a new answer, not the memo of the old one.
 */

const JACKET = "g386-jacket";
const jacket = (traits?: ItemInstance["traits"]): ItemInstance => ({ uid: JACKET, def: "seki_jacket", rarity: "epic", condition: 100, ...(traits ? { traits } : {}) });

const wearing = (base: DomainState, item: ItemInstance): DomainState => ({
  ...base,
  inventory: { ...base.inventory, items: [...base.inventory.items.filter((i) => i.uid !== JACKET), item] },
});

describe("the player's stats and the inventory (G-386)", () => {
  it("change when the worn jacket in the inventory changes under the same equipment", () => {
    const base = streetSim({ seed: 3 }).domain;
    const equipment = { ...base.equipment, torso: JACKET };
    const light = { ...wearing(base, jacket(["lightweight"])), equipment };
    const plain = { ...wearing(base, jacket()), equipment };
    const fast = playerStatsOf(light).moveSpeed;
    expect(playerStatsOf(plain).moveSpeed).toBeCloseTo(fast - TRAIT_CATALOG.lightweight.effect.moveSpeed!);
  });
});
