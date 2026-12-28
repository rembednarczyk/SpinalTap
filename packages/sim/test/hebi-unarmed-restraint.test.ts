import { describe, expect, it } from "vitest";
import { type ItemInstance, NO_HEAT, QUICKHACKS, changeReputation, createDomainState, newInstance, quickhacksFor } from "@seki/core";
import { EYE_HEIGHT, SIM_HZ, Simulation, ground } from "../src";
import { SPARES_UNARMED_UNTIL, carriesGun } from "../src/systems/ai/ganger-restraint";
import { syncPlayerWeapon } from "../src/world/player-weapon";
import { STREET_OPEN_FLAG } from "../src/world/street-scenes";
import { arm, byKey, collect, input, run, teleportPlayer } from "./helpers";
import { patchDomain } from "./perk-scenes";
import { takeDown } from "./takedown-scenes";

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

describe("G-2154: the men of a street crime that is over", () => {
  it("need no exception: the street has its crimes only from the flag that ends their gang's restraint", () => {
    expect(SPARES_UNARMED_UNTIL).toEqual({ hebi: STREET_OPEN_FLAG });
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

/** Hebi's standing just hostile (ADR-0070): three of them killed, at -4 each. */
const hostileHebi: Prep = (sim) => patchDomain(sim, (d) => ({ ...d, reputation: changeReputation(d.reputation, "hebi", -12) }));

describe("G-1120: a gang that holds her an enemy does not spare her", () => {
  it("with Hebi's standing hostile the courier fights her at 3 m", () => {
    expect(lostOver("courier", hostileHebi)).toBeGreaterThan(10);
  });
});

/** Short Circuit (a person's 4th quickhack) on the keyed ganger in front of her, held until the upload lands. */
const shortCircuit = (sim: Simulation, key: string): void => {
  const me = sim.player()!;
  const g = byKey(sim, key)!;
  me.pitch = Math.atan2(me.position.y + EYE_HEIGHT - (g.position.y + 1.25), Math.hypot(g.position.x - me.position.x, g.position.z - me.position.z));
  expect(quickhacksFor("person")[3]).toBe("short_circuit");
  sim.step(input({ scan: true, quickhack: 4, lookPitch: 0 }));
  run(sim, Math.ceil(QUICKHACKS.short_circuit.upload * SIM_HZ) + 2, input({ scan: true, lookPitch: 0 }));
};

type Dealt = { sourceId: number; targetId: number; amount: number };

/** What each keyed ganger dealt her in five seconds. */
const dealtBy = (sim: Simulation, keys: readonly string[]): number[] => {
  const ids = keys.map((k) => byKey(sim, k)?.id);
  const me = sim.player()!.id;
  const hits = collect<Dealt>(sim, "DamageDealt");
  run(sim, TEN_SECONDS / 2);
  return ids.map((id) => hits.filter((h) => h.sourceId === id && h.targetId === me).reduce((sum, h) => sum + h.amount, 0));
};

/** HP she lost in ten seconds from now. */
const lostNow = (sim: Simulation): number => {
  const start = sim.player()!.health!.current;
  run(sim, TEN_SECONDS);
  return start - sim.player()!.health!.current;
};

/** Whether the keyed one took a blow. */
const hurt = (sim: Simulation, key: string): boolean => {
  const h = byKey(sim, key)!.health!;
  return h.current < h.max;
};

describe("G-1120: striking one of the gang ends the restraint for the whole gang", () => {
  /**
   * A new game with a Short Circuit on the courier from 4 m in front of him. Unseen, the hack sets
   * the street's hunt on her (ADR-0029); she waits it out (the heat dropped here), and meets them again.
   */
  const hackedCourier = (seed: number): Simulation => {
    const sim = Simulation.create({ seed });
    before(sim, "courier", 4);
    shortCircuit(sim, "courier");
    expect(hurt(sim, "courier")).toBe(true);
    patchDomain(sim, (d) => ({ ...d, heat: NO_HEAT }));
    return sim;
  };

  it("a Short Circuit on the courier: once the hunt is over, he and his guard fight her", () => {
    const runs = SEEDS.map((seed) => {
      const sim = hackedCourier(seed);
      before(sim, "courier", 3);
      return dealtBy(sim, ["courier", "guard"]);
    });
    expect(median(runs.map(([courier]) => courier!))).toBeGreaterThan(0);
    expect(median(runs.map(([, guard]) => guard!))).toBeGreaterThan(0);
  });

  it("a Short Circuit on the courier: once the hunt is over, the lookout far away fights her too", () => {
    const lost = SEEDS.map((seed) => {
      const sim = hackedCourier(seed);
      before(sim, "hebi-lookout", 7);
      return lostNow(sim);
    });
    expect(median(lost)).toBeGreaterThan(10);
  });

  it("the courier knocked out from behind: his guard fights her", () => {
    const lost = SEEDS.map((seed) => {
      const sim = Simulation.create({ seed });
      before(sim, "courier", -1.1);
      sim.player()!.yaw = byKey(sim, "courier")!.yaw;
      takeDown(sim);
      expect(byKey(sim, "courier")!.unconscious).toBe(true);
      before(sim, "guard", 3);
      return lostNow(sim);
    });
    expect(median(lost)).toBeGreaterThan(10);
  });

  it("struck before a save, the gang fights her after the load: the lookout far from the blow too", () => {
    const lost = SEEDS.map((seed) => {
      const sim = Simulation.create({ seed });
      withBaton(sim);
      before(sim, "courier", 1.5);
      run(sim, 30, input({ fire: true }));
      expect(hurt(sim, "courier")).toBe(true);
      const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))));
      // 7 m: the loaded game's clock turned him a little, and 6 m in front of him would be the hatch's edge.
      before(loaded, "hebi-lookout", 7);
      return lostNow(loaded);
    });
    expect(median(lost)).toBeGreaterThan(10);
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
