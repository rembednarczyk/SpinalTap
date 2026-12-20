import type { DomainEvents, EnemyTypeId, Vec3 } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { type Entity, SIM_HZ, Simulation, gangerEntity, sniperEntity } from "../src";
import { holdsFire } from "../src/systems/ai/fire-discipline";
import { freshDowned } from "../src/world/bodies";
import { BODY } from "../src/world/factory";
import { FLOOR, floorAt } from "./fixtures/determinism-floor";
import { teleportPlayer } from "./helpers";

/*
 * Fire discipline (G-1531, decision of the user 18.12): "Tessen nie strzela przez swoich i unika cywili; gangi walą po
 * wszystkim". On the open floor (seed 2) she stands; a gunner 16 m before her, alerted, and halfway on the line from
 * its eyes to her chest (kept there each step) a civilian, a guard of Tessen's with no mind of its own, or nobody. Tessen's guard on foot and
 * its sniper hold their fire with somebody on the line and fire once it is clear; a gang's ganger fires through.
 */

const AT = floorAt(0, -45);
const GUNNER = 90_400;
const FIGURE = 90_401;

const still = (id: number, at: Vec3): Entity => ({ id, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: BODY });
const civilian = (id: number, at: Vec3): Entity => ({ ...still(id, at), health: { current: 100, max: 100 }, faction: "civilians", civilian: { home: at } });
/** One of Tessen's with no tree: it neither moves off the line nor takes an attack token. */
const guard = (id: number, at: Vec3): Entity => {
  const { ai: _ai, ...g } = gangerEntity(id, { key: `line-${id}`, position: at, yaw: 0 }, null, 1e6, "", undefined, "tessen_guard");
  return g;
};

type Gunner = EnemyTypeId | "sniper";
type Figure = typeof civilian | null;

/** Its shots at her and the figure's health after `seconds`, her health topped up each step. */
const fight = (gunner: Gunner, figure: Figure, seconds = 5): { shots: number; figure: Entity | null } => {
  const sim = Simulation.create({ seed: 2, chunks: FLOOR });
  teleportPlayer(sim, AT);
  sim.step();
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  const at = { x: AT.x, y: AT.y, z: AT.z + 16 };
  const spawn = { key: `gunner-${gunner}`, position: at, yaw: Math.PI };
  const chunk = sim.streamer.chunkIdAt(at);
  const e = gunner === "sniper" ? sniperEntity(GUNNER, spawn, null, 1e6, chunk, [at]) : gangerEntity(GUNNER, spawn, null, 1e6, chunk, undefined, gunner);
  if (e.ai) e.ai.alerted = true;
  sim.world.add(e);
  // Halfway between them, each step: the guard steps about as it fights.
  const halfway = (): Vec3 => ({ x: (e.position.x + sim.player()!.position.x) / 2, y: AT.y, z: (e.position.z + sim.player()!.position.z) / 2 });
  const f = figure ? sim.world.add(figure(FIGURE, halfway())) : null;
  let shots = 0;
  sim.bus.on("ShotFired", (s: DomainEvents["ShotFired"]) => {
    if (s.shooterId === GUNNER) shots++;
  });
  for (let i = 0; i < seconds * SIM_HZ; i++) {
    const p = sim.player()!;
    p.health = { ...p.health!, current: p.health!.max };
    if (f) {
      f.position = halfway();
      f.prevPosition = f.position;
    }
    sim.step();
  }
  return { shots, figure: f };
};

describe("fire discipline: Tessen holds its fire for its own and civilians, gangs fire through (G-1531)", () => {
  it.each([
    ["Tessen's guard on foot", "tessen_guard" as const],
    ["Tessen's sniper", "sniper" as const],
  ])("%s: no shot with a civilian or one of theirs on the line, shots once it is clear", (_name, gunner: Gunner) => {
    // Before: shots in each, the civilian hit.
    expect(fight(gunner, civilian).shots).toBe(0);
    expect(fight(gunner, guard).shots).toBe(0);
    expect(fight(gunner, null).shots).toBeGreaterThan(0);
  });

  it("a gang's ganger fires with a civilian on the line, and hits it", () => {
    const { shots, figure } = fight("hebi_ganger", civilian);
    expect(shots).toBeGreaterThan(0);
    expect(figure!.health!.current).toBeLessThan(figure!.health!.max);
  });

  it("who stops Tessen's line: a guard of theirs, one who fights nobody (with no health too); not her, a gang's, the downed, the dead, nor one off the line", () => {
    const world = new World<Entity>();
    const from = { x: 0, y: 1.62, z: 0 };
    const to = { x: 0, y: 1.3, z: 20 };
    const tessen = { id: 1, faction: "tessen" as const };
    const holds = (e: Entity, shooter: Pick<Entity, "id" | "faction"> = tessen): boolean => {
      world.add(e);
      const held = holdsFire(world, shooter, 2, from, to);
      world.remove(e);
      return held;
    };
    const mid = { x: 0, y: 0, z: 10 };
    expect(holds(civilian(3, mid))).toBe(true);
    expect(holds(guard(3, mid))).toBe(true);
    expect(holds(still(3, mid))).toBe(true);
    expect(holds(civilian(3, { x: 0.55, y: 0, z: 10 }))).toBe(true);
    expect(holds(civilian(3, { x: 1.5, y: 0, z: 10 }))).toBe(false);
    expect(holds(civilian(3, { x: 0, y: 0, z: 25 }))).toBe(false);
    expect(holds({ ...civilian(3, mid), health: { current: 0, max: 100 } })).toBe(false);
    expect(holds({ ...civilian(3, mid), downed: freshDowned(mid, false) })).toBe(false);
    expect(holds({ ...civilian(3, mid), player: true })).toBe(false);
    expect(holds(gangerEntity(3, { key: "hebi", position: mid, yaw: 0 }, null, 80, ""))).toBe(false);
    // A gang's gunner and one with no faction fire through whoever stands there.
    expect(holds(civilian(3, mid), { id: 1, faction: "hebi" })).toBe(false);
    expect(holds(guard(3, mid), { id: 1 })).toBe(false);
  });
});
