import { describe, expect, it } from "vitest";
import { type ItemInstance, createDomainState, newInstance } from "@seki/core";
import { Simulation, ground } from "../src";
import { carriesGun } from "../src/systems/ai/ganger-restraint";
import { syncPlayerWeapon } from "../src/world/player-weapon";
import { arm, byKey, input, run, teleportPlayer } from "./helpers";
import { patchDomain } from "./perk-scenes";

/**
 * G-1120 (decision of 5.12, „Reguła w AI”): a new game starts unarmed, and Hebi off their own
 * ground (the M0 courier and his guard behind the car wash, the lookout by Alchemia's hatch) do
 * not start a fight with her before she has met Kaito (`met_fixer`); they only watch. After
 * `met_fixer`, with a gun on her or once she strikes first, they fight as before.
 */

const SEEDS = [7, 11, 77];
/** Ten seconds of the simulation. */
const TEN_SECONDS = 600;

const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

type Prep = (sim: Simulation) => void;

/** Stands her `metres` in front of the keyed ganger, facing it, in a new game; the chunk loaded first. */
const before = (sim: Simulation, key: string, metres: number): void => {
  const probe = byKey(sim, key);
  if (!probe) {
    // Alchemia's chunk streams in once she is near (ADR-0045).
    const at = key === "hebi-lookout" ? ground(443.4, 95) : ground(400, -60);
    teleportPlayer(sim, at);
    sim.step();
  }
  const g = byKey(sim, key)!;
  const at = ground(g.position.x + Math.sin(g.yaw) * metres, g.position.z + Math.cos(g.yaw) * metres);
  teleportPlayer(sim, at, g.yaw + Math.PI);
};

/** HP she lost in ten seconds `metres` in front of the keyed ganger (`prep` before she goes there). */
const hpLost = (seed: number, key: string, prep: Prep = () => {}, metres = 3): number => {
  const sim = Simulation.create({ seed });
  prep(sim);
  before(sim, key, metres);
  const start = sim.player()!.health!.current;
  run(sim, TEN_SECONDS);
  return start - sim.player()!.health!.current;
};

const lostOver = (key: string, prep?: Prep, metres?: number): number => median(SEEDS.map((s) => hpLost(s, key, prep, metres)));

const metFixer: Prep = (sim) => {
  sim.enqueue({ type: "set-flag", flag: "met_fixer" });
  sim.step();
};

describe("G-1120: Hebi off their ground spare the unarmed Seki before she meets Kaito", () => {
  it("the M0 courier and his guard only watch her at 3 m for ten seconds", () => {
    expect(lostOver("courier")).toBe(0);
  });

  // At 6 m, as measured in G-1120: 3 m in front of him is the hatch, and she would drop into the shelter.
  it("the lookout by Alchemia's hatch only watches her at 6 m for ten seconds", () => {
    expect(lostOver("hebi-lookout", undefined, 6)).toBe(0);
  });

  it("after met_fixer the courier fights her as before", () => {
    expect(lostOver("courier", metFixer)).toBeGreaterThan(10);
  });

  it("after met_fixer the lookout fights her as before", () => {
    expect(lostOver("hebi-lookout", metFixer, 6)).toBeGreaterThan(10);
  });

  it("with a gun on her the courier fights her as before, even holstered", () => {
    expect(
      lostOver("courier", (sim) => {
        arm(sim);
        sim.player()!.combatant!.holstered = true;
      }),
    ).toBeGreaterThan(10);
  });
});

/** A baton in her hand, drawn: no gun, so still unarmed to them, but she can strike. */
const withBaton: Prep = (sim) => {
  const baton: ItemInstance = { uid: "i9", def: "baton", rarity: "common" };
  patchDomain(sim, (d) => ({
    ...d,
    inventory: { ...d.inventory, items: [...d.inventory.items, baton], nextUid: d.inventory.nextUid + 1 },
    equipment: { ...d.equipment, melee: "i9", active: "melee" },
  }));
  const c = sim.player()!.combatant!;
  c.uid = undefined;
  c.holstered = false;
  syncPlayerWeapon(sim.domain, c);
};

describe("G-1120: striking first ends the restraint", () => {
  it("with a baton she is spared until she strikes the courier, then he fights her", () => {
    const runs = SEEDS.map((seed) => {
      const sim = Simulation.create({ seed });
      withBaton(sim);
      before(sim, "courier", 1.5);
      const start = sim.player()!.health!.current;
      run(sim, TEN_SECONDS / 2);
      const spared = start - sim.player()!.health!.current;
      run(sim, 30, input({ fire: true }));
      run(sim, TEN_SECONDS);
      return { spared, fought: start - sim.player()!.health!.current - spared };
    });
    expect(median(runs.map((r) => r.spared))).toBe(0);
    expect(median(runs.map((r) => r.fought))).toBeGreaterThan(10);
  });
});

describe("G-1120: unarmed is no gun on her", () => {
  it("a gun in the bag counts, a baton does not", () => {
    const d = createDomainState();
    const bag = (def: "unity9" | "baton") => ({ ...d, inventory: { ...d.inventory, items: [...d.inventory.items, newInstance("i9", def, "common")] } });
    expect(carriesGun(d)).toBe(false);
    expect(carriesGun(bag("unity9"))).toBe(true);
    expect(carriesGun(bag("baton"))).toBe(false);
  });
});
