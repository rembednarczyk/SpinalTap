import { expect } from "vitest";
import type { CorpseCause, DomainEvents, DomainState, EntityId, ItemInstance, Vec3 } from "@seki/core";
import { Simulation, gangerEntity, type Entity } from "../src";
import { streetSim } from "./helpers";

/** Scenes of the corpse tests of ADR-0119, stage E1: every death leaves a body. */

/** Plac Litewski, nobody armed about, with `patch` on the domain (as a load would bring it). */
export const plac = (patch: (d: DomainState) => DomainState = (d) => d, seed = 5): Simulation => {
  const base = streetSim({ seed });
  const snap = base.snapshot(null, "t", "");
  const sim = Simulation.fromSnapshot({ ...snap, domain: patch(snap.domain) });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  return sim;
};

/** Hebi's SMG in her hands. */
export const withSmg = (d: DomainState): DomainState => ({
  ...d,
  inventory: { ...d.inventory, items: [...d.inventory.items, { uid: "i9", def: "hebi_smg", rarity: "common", level: 1, loaded: 30, mods: {} }], nextUid: d.inventory.nextUid + 1 },
  equipment: { ...d.equipment, primary: "i9", active: "primary" },
});

/** The baton in her melee slot, drawn. */
export const withBaton = (d: DomainState): DomainState => {
  const baton: ItemInstance = { uid: "i9", def: "baton", rarity: "common" };
  return { ...d, inventory: { ...d.inventory, items: [...d.inventory.items, baton], nextUid: d.inventory.nextUid + 1 }, equipment: { ...d.equipment, melee: "i9", active: "melee" } };
};

/** `dx` metres east and `dz` north of the player, on her level. */
export const besideHer = (sim: Simulation, dx: number, dz: number): Vec3 => {
  const p = sim.player()!.position;
  return { x: p.x + dx, y: p.y, z: p.z + dz };
};

/** A Hebi ganger keyed `corpse-<id>` at `at`, facing south, with `hp` health. */
export const gangerAt = (sim: Simulation, id: number, at: Vec3, hp = 1, type: "hebi_ganger" | "tessen_guard" = "hebi_ganger"): Entity =>
  sim.world.add(gangerEntity(id, { key: `corpse-${id}`, position: at, yaw: Math.PI }, null, hp, sim.streamer.chunkIdAt(at), undefined, type));

/** The body lying under `id`, if any. */
export const corpse = (sim: Simulation, id: EntityId) => sim.world.with("downed").entities.find((e) => e.id === id);

/**
 * Where she stands to search an enemy's loot (`loot:<key>`): 1 m off it, away from the body lying by
 * a bag (one knocked out, G-918), else away from the weapon a dead one let fall (ADR-0119 E3): in
 * its body, the body the nearest; its body gone, the bag where it lay.
 */
export const pastBag = (sim: Simulation, key: string): Vec3 => {
  const loot = sim.domain.loot.containers.find((c) => c.key === `loot:${key}`)!;
  const at = loot.position;
  const body = loot.body === undefined ? sim.world.with("downed").entities.find((e) => e.key === key)?.position : undefined;
  const from = body ?? sim.domain.loot.containers.find((c) => c.key === `weapon:${key}`)?.position ?? { ...at, z: at.z - 1 };
  const d = Math.hypot(at.x - from.x, at.z - from.z) || 1;
  return { x: at.x + (at.x - from.x) / d, y: at.y, z: at.z + (at.z - from.z) / d };
};

/** Every corpse in the world (dead bodies, carried and hidden too). */
export const corpses = (sim: Simulation) => sim.world.with("downed").entities.filter((e) => e.downed.dead);

/** Records the kills of the run. */
export const kills = (sim: Simulation): DomainEvents["EntityKilled"][] => {
  const out: DomainEvents["EntityKilled"][] = [];
  sim.bus.on("EntityKilled", (e) => out.push(e));
  return out;
};

/**
 * What each death leaves (ADR-0119 E1): under the same id a corpse, dead and lying unconscious, of
 * `cause`, with nothing alive about it (no health, no mind), killed once; an enemy's loot in it (E3).
 */
export const expectCorpse = (sim: Simulation, g: Entity, cause: CorpseCause, killed: readonly DomainEvents["EntityKilled"][]): NonNullable<ReturnType<typeof corpse>> => {
  const c = corpse(sim, g.id);
  expect(c, `a corpse of ${cause}`).toBeDefined();
  expect(c!.key).toBe(g.key);
  expect(c!.downed.dead).toBe(true);
  expect(c!.downed.death?.cause).toBe(cause);
  expect(c!.downed.death?.tick).toBe(sim.tick - 1);
  expect(c!.unconscious).toBe(true);
  expect(c!.health).toBeUndefined();
  expect(c!.ai).toBeUndefined();
  expect(killed.filter((k) => k.entityId === g.id)).toHaveLength(1);
  expect(sim.domain.loot.containers.map((l) => l.key)).toContain(`loot:${g.key}`);
  return c!;
};
