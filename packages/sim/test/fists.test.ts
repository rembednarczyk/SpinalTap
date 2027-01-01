import { describe, expect, it } from "vitest";
import { type CyberwareLoadout, type DomainState, type ItemInstance, WEAPON_CATALOG } from "@seki/core";
import { FIST_COMBAT_TIME, SIM_DT, Simulation, gangerEntity, idleMelee, playerStatsOf, type Entity } from "../src";
import { weaponShown } from "../src/world/player-weapon";
import { STREET_START, collect, input, run, streetSim, teleportPlayer } from "./helpers";
import { offset, quietStreet, stallholder, takeDown, victim } from "./takedown-scenes";

/*
 * Fists on the melee slot (ADR-0125 stage 1): slot 3 holds them while no melee weapon is equipped
 * there, a baton put in takes their place and taken off gives them back. Two light jabs, a heavy
 * cross to finish the combo, a hit staggers, the aim button guards.
 */

const ticks = (seconds: number) => Math.ceil(seconds / SIM_DT - 1e-9);
const FISTS = WEAPON_CATALOG.fists.melee;

/** A new game (the pistol on slot 2, slot 3 empty) with `patch` applied, other gangers removed. */
const simWith = (patch: (d: DomainState) => DomainState = (d) => d, seed = 5): Simulation => {
  const base = streetSim({ seed });
  const sim = Simulation.fromSnapshot({ ...base.snapshot(null, "t", ""), domain: patch(base.snapshot(null, "t", "").domain) });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  return sim;
};

/** The player with her fists up: slot 3 chosen, drawn. */
const fistsUp = (patch?: (d: DomainState) => DomainState): Simulation => {
  const sim = simWith(patch);
  sim.step(input({ weaponSlot: 3 }));
  run(sim, ticks(0.8));
  return sim;
};

/** A baton in the bag, put on slot 3. */
const withBaton = (d: DomainState): DomainState => {
  const baton: ItemInstance = { uid: "b1", def: "baton", rarity: "common" };
  return { ...d, inventory: { ...d.inventory, items: [...d.inventory.items, baton], nextUid: d.inventory.nextUid + 1 }, equipment: { ...d.equipment, melee: "b1" } };
};

const target = (id: number, x: number, z: number): Entity => ({
  id,
  position: { x, y: STREET_START.y, z },
  prevPosition: { x, y: STREET_START.y, z },
  yaw: Math.PI,
  prevYaw: Math.PI,
  pitch: 0,
  body: { radius: 0.38, height: 1.8 },
  health: { current: 10_000, max: 10_000 },
  // Only a body that fights can be staggered.
  melee: idleMelee(),
});

type Hit = { sourceId: number; targetId: number; amount: number; critical: boolean };

describe("fists on the melee slot (ADR-0125)", () => {
  it("slot 3 with no melee weapon switches to the fists", () => {
    const sim = simWith();
    expect(sim.domain.equipment.melee).toBeNull();
    const switched = collect<{ slot: string; weapon: string }>(sim, "WeaponSwitched");
    sim.step(input({ weaponSlot: 3 }));
    expect(switched).toEqual([expect.objectContaining({ slot: "melee", weapon: "fists" })]);
    expect(sim.player()!.combatant!.weapon).toBe("fists");
    expect(sim.player()!.combatant!.stats?.melee).toEqual(FISTS);
  });

  it("a baton on slot 3 takes their place; taken off, the fists come back", () => {
    const sim = fistsUp(withBaton);
    expect(sim.player()!.combatant!.weapon).toBe("baton");
    sim.enqueue({ type: "unequip-item", slot: "melee" });
    sim.step(input());
    expect(sim.domain.equipment.melee).toBeNull();
    expect(sim.player()!.combatant!.weapon).toBe("fists");
  });

  it("two light jabs, then a heavy cross that winds up longer, hits harder and staggers longer", () => {
    const sim = fistsUp();
    const p = sim.player()!;
    sim.world.add(target(5001, p.position.x, p.position.z + 1.1));
    const swings = collect<{ strike: number; windup: number }>(sim, "MeleeSwing");
    const hits = collect<Hit>(sim, "DamageDealt");
    const staggered = collect<{ entityId: number; duration: number }>(sim, "Staggered");
    // Presses 0.2 s apart (a button held through the jab brings the heavy blow, ADR-0125 4b1).
    for (let i = 0; i < ticks(1.6); i++) sim.step(input({ fire: i % ticks(0.2) === 0 }));
    expect(swings.map((s) => s.strike).slice(0, 3)).toEqual([0, 1, 2]);
    expect(swings[2]!.windup).toBeGreaterThan(swings[0]!.windup);
    const bonus = playerStatsOf(sim.domain).damageBonus;
    const fists = WEAPON_CATALOG.fists.damage;
    expect(hits.slice(0, 3).map((h) => (h.critical ? "crit" : h.amount))).toEqual([
      Math.round(fists + bonus),
      Math.round(fists * FISTS.combo[1].damage + bonus),
      Math.round(fists * FISTS.combo[2].damage + bonus),
    ]);
    expect(staggered.slice(0, 3).map((s) => s.entityId)).toEqual([5001, 5001, 5001]);
    expect(staggered[2]!.duration).toBeGreaterThan(staggered[0]!.duration);
  });

  it("the aim button raises a guard with bare fists: a brawler's blow is blocked, partly", () => {
    const sim = fistsUp();
    const p = sim.player()!;
    const b = gangerEntity(4000, { key: "brawler", position: { x: p.position.x, y: p.position.y, z: p.position.z + 1.5 }, yaw: Math.PI }, null, 10_000, p.chunk ?? "", undefined, "hebi_brawler");
    b.ai!.alerted = true;
    sim.world.add(b);
    const blocked = collect<{ parried: boolean; kind: string; defenderId: number }>(sim, "AttackBlocked");
    const hits = collect<Hit>(sim, "DamageDealt");
    run(sim, ticks(WEAPON_CATALOG.baton.melee.npcWindup) + 2, input({ aim: true, moveX: 0.0001 }));
    expect(p.melee!.guard).toBe(true);
    // Her fists are bare, his baton is not: nothing rings on them.
    expect(blocked).toEqual([expect.objectContaining({ parried: false, kind: "melee", defenderId: p.id, bare: true })]);
    const hit = hits.find((h) => h.targetId === p.id)!;
    expect(hit.amount).toBeLessThan(WEAPON_CATALOG.baton.npc.damage);
  });

  it.each([
    ["fists", false, "fists"],
    ["fists, in the air a kick", true, "fists"],
  ] as const)("says what her blow was struck with, for its sound: %s", (_, inAir, look) => {
    const sim = fistsUp();
    const blows = collect<{ look: string }>(sim, "MeleeStrike");
    if (inAir) sim.step(input({ jump: true }));
    sim.step(input({ fire: true }));
    run(sim, ticks(FISTS.combo[0].windup) + 30);
    expect(blows.map((b) => b.look)).toEqual([look]);
  });

  it("a baton's blow says so", () => {
    const sim = fistsUp(withBaton);
    sim.enqueue({ type: "equip-item", uid: "b1" });
    sim.step(input());
    const blows = collect<{ look: string }>(sim, "MeleeStrike");
    run(sim, ticks(1), input({ fire: true }));
    expect(blows.length).toBeGreaterThan(0);
    expect(new Set(blows.map((b) => b.look))).toEqual(new Set(["baton"]));
  });

  it("a thug's fists on her baton ring no more than his baton on her fists", () => {
    const sim = fistsUp(withBaton);
    sim.enqueue({ type: "equip-item", uid: "b1" });
    sim.step(input());
    const p = sim.player()!;
    expect(p.combatant!.weapon).toBe("baton");
    const t = gangerEntity(4000, { key: "thug", position: { x: p.position.x, y: p.position.y, z: p.position.z + 1.1 }, yaw: Math.PI }, null, 10_000, p.chunk ?? "", undefined, "hebi_thug");
    t.ai!.alerted = true;
    sim.world.add(t);
    const blocked = collect<{ parried: boolean; bare: boolean }>(sim, "AttackBlocked");
    run(sim, ticks(2.5), input({ aim: true }));
    expect(blocked.length).toBeGreaterThan(0);
    expect(new Set(blocked.map((b) => b.bare))).toEqual(new Set([true]));
  });

  it("a baton put on slot 3 while the fists are up comes straight into the hand", () => {
    // The baton in the bag, not on the slot.
    const sim = fistsUp((d) => ({ ...withBaton(d), equipment: d.equipment }));
    const c = sim.player()!.combatant!;
    expect(c.weapon).toBe("fists");
    expect(c.holstered).toBe(false);
    sim.enqueue({ type: "equip-item", uid: "b1" });
    sim.step(input());
    expect(sim.domain.equipment.melee).toBe("b1");
    expect(c.weapon).toBe("baton");
    expect(c.holstered).toBe(false);
  });

  it("a guard of bare fists stops no bullet: no block, no deflection even with the Tsubame reflex", () => {
    const tsubame: CyberwareLoadout = { optics: "hitomi_optics_mk1", arms: "tsubame_reflex" };
    const sim = fistsUp((d) => ({ ...d, character: { ...d.character, cyberware: tsubame } }));
    const p = sim.player()!;
    p.yaw = 0;
    p.pitch = 0;
    const g = gangerEntity(4000, { key: "shooter", position: { x: p.position.x, y: p.position.y, z: p.position.z + 7 }, yaw: Math.PI }, null, 5000, p.chunk ?? "", undefined, "hebi_ganger");
    g.ai!.alerted = true;
    sim.world.add(g);
    const hits = collect<Hit>(sim, "DamageDealt");
    const back = collect(sim, "ProjectileReflected");
    const blocked = collect(sim, "AttackBlocked");
    run(sim, ticks(2.4), input({ aim: true }));
    expect(p.melee!.guard).toBe(true);
    expect(back).toEqual([]);
    expect(blocked).toEqual([]);
    expect(hits.some((h) => h.targetId === p.id && h.amount > 0)).toBe(true);
  });

  it("the mouse wheel reaches the fists too", () => {
    const sim = simWith();
    sim.step(input({ weaponCycle: 1 }));
    expect(sim.domain.equipment.active).toBe("melee");
    expect(sim.player()!.combatant!.weapon).toBe("fists");
  });
});

describe("raised fists are neutral until the first blow (ADR-0125, decision of 16.12)", () => {
  it("in a Tessen uniform the guard sees nothing amiss with the fists up; the first blow gives her away", () => {
    const sim = fistsUp((d) => {
      const uniform: ItemInstance = { uid: "u1", def: "tessen_uniform", rarity: "common", condition: 100 };
      return { ...d, inventory: { ...d.inventory, items: [...d.inventory.items, uniform], nextUid: d.inventory.nextUid + 1 }, equipment: { ...d.equipment, torso: "u1" } };
    });
    for (const c of [...sim.world.with("device")]) sim.world.remove(c);
    const p = sim.player()!;
    expect(p.combatant!.weapon).toBe("fists");
    expect(p.combatant!.holstered).toBe(false);
    const g = gangerEntity(4100, { key: "c9-g1", position: { x: p.position.x, y: 0, z: p.position.z + 6 }, yaw: Math.PI }, null, 500, p.chunk ?? "", undefined, "tessen_guard");
    sim.world.add(g);
    run(sim, ticks(3));
    expect(sim.domain.disguise.blown).toBe(false);
    expect(g.ai!.alerted).toBe(false);
    sim.step(input({ fire: true }));
    run(sim, ticks(3));
    expect(sim.domain.disguise.blown).toBe(true);
  });

  it("a witness on the phone keeps calling in front of raised fists, and drops the phone at the first blow", () => {
    const sim = quietStreet();
    victim(sim);
    const w = stallholder(sim, 4300, offset(sim, -2, 0));
    const calls = collect(sim, "WitnessCalling");
    takeDown(sim);
    expect(calls).toHaveLength(1);
    sim.step(input({ weaponSlot: 3 }));
    // Facing the witness from close by (west of her, she stands east), the fists up.
    teleportPlayer(sim, { ...w.position, x: w.position.x + 1.4 }, -Math.PI / 2);
    run(sim, ticks(0.6));
    expect(sim.player()!.combatant!.weapon).toBe("fists");
    expect(w.civilian!.crowd?.call).toBeTruthy();
    sim.step(input({ fire: true }));
    run(sim, ticks(0.3));
    expect(w.civilian!.crowd?.call ?? null).toBeNull();
  });
});

describe("the fight after a blow lasts FIST_COMBAT_TIME (the user's proposal of 17.12, ADR-0125 p. 3a)", () => {
  it("shows the fists as a weapon 14.9 s after the last blow and neutral at 15.1 s; each blow starts it over", () => {
    const sim = fistsUp();
    const c = sim.player()!.combatant!;
    expect(FIST_COMBAT_TIME).toBe(15);
    expect(weaponShown(c)).toBe(false);
    sim.step(input({ fire: true }));
    run(sim, ticks(14.9));
    expect(weaponShown(c)).toBe(true);
    run(sim, ticks(0.2));
    // Neutral again with the fists still up: a blow brings the fight back at once.
    expect([weaponShown(c), c.weapon, c.holstered]).toEqual([false, "fists", false]);
    sim.step(input({ fire: true }));
    expect(weaponShown(c)).toBe(true);
    run(sim, ticks(10));
    sim.step(input({ fire: true }));
    run(sim, ticks(14.9));
    expect(weaponShown(c)).toBe(true);
    run(sim, ticks(0.2));
    expect(weaponShown(c)).toBe(false);
  });

  it("ends with the fists lowered or swapped", () => {
    const sim = fistsUp();
    const c = sim.player()!.combatant!;
    sim.step(input({ fire: true }));
    run(sim, ticks(1));
    sim.step(input({ weaponSlot: 2 }));
    sim.step(input({ weaponSlot: 3 }));
    run(sim, ticks(1));
    expect([c.weapon, c.holstered, weaponShown(c)]).toEqual(["fists", false, false]);
  });
});
