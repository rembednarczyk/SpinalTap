import type { EnemyTypeId, Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, SEARCH_SECONDS, SIM_HZ, type Simulation, gangerEntity } from "../src";
import { NPC_CRIT, fireShot } from "../src/systems/combat-system";
import type { SimContext } from "../src/world/context";
import { chestOf } from "../src/world/hitscan";
import { freshDowned } from "../src/world/bodies";
import { besideHer } from "./corpse-scenes";
import { input, run } from "./helpers";
import { DRY_DUSK, emptySquare } from "./stealth-scenes";
import { walker } from "./strike-helpers";

/*
 * A shot of another side's, heard (the user's decision of 23.12, G-2024): who fired at whom nobody
 * knows, so whoever hears it looks around where it stands and fights once it sees her. Her shot and
 * its own side's fight turn it on her as before.
 */

/** Seed 7's storm (its downpour, `weather-hearing.test.ts`): it halves how far her steps carry. */
const STORM = 236_400;
/** How far a gun with no silencer is heard (m). */
const EARSHOT = 22;

const enemy = (sim: Simulation, id: number, at: Vec3, type: EnemyTypeId = "hebi_ganger", yaw = 0): Entity =>
  sim.world.add(gangerEntity(id, { key: `noise-${id}`, position: at, yaw }, null, 5000, sim.player()!.chunk ?? "", undefined, type));

/** The empty square, a shooter of `type` 4 m west of her. */
const scene = (type: EnemyTypeId = "tessen_guard", seconds = DRY_DUSK) => {
  const sim = emptySquare(false, 1, 7, seconds);
  return { sim, shooter: enemy(sim, 4200, besideHer(sim, -4, 0), type) };
};

/** `shooter` fires into the air: nobody is hit, only the noise is left. */
const fire = (sim: Simulation, shooter: Entity): void => {
  const ctx = (sim as unknown as { context(frame: unknown): SimContext }).context(input());
  fireShot(ctx, { shooter, origin: chestOf(shooter), dir: { x: 0, y: 1, z: 0 }, spread: 0, ...NPC_CRIT }, ctx.rng);
};

const north = (e: Entity, m: number): Vec3 => ({ ...e.position, z: e.position.z + m });
const mind = (g: Entity) => ({ alerted: g.ai!.alerted, lead: g.ai!.lastKnown ?? null, search: g.ai!.search ?? 0 });
const LOOKS = (g: Entity) => ({ alerted: false, lead: { ...g.position }, search: SEARCH_SECONDS });
const DEAF = { alerted: false, lead: null, search: 0 };

describe("another side's shot heard (G-2024)", () => {
  it.each(["tessen_guard", "kagami_cleaner"] as const)("of %s: a Hebi ganger looks around where it stands and goes back to its post", (type) => {
    const { sim, shooter } = scene(type);
    const g = enemy(sim, 4201, north(shooter, 12));
    const at = { ...g.position };
    fire(sim, shooter);
    expect(mind(g)).toEqual({ alerted: false, lead: at, search: SEARCH_SECONDS });
    sim.world.remove(shooter);
    const her = sim.player()!;
    her.position = { ...her.position, x: her.position.x + 300 };
    let looked = 0;
    for (; looked < 30 * SIM_HZ && g.ai!.lastKnown; looked++) {
      sim.step();
      expect(g.ai!.alerted).toBe(false);
    }
    expect(looked / SIM_HZ).toBeCloseTo(SEARCH_SECONDS, 1);
    expect(Math.hypot(g.position.x - at.x, g.position.z - at.z)).toBeLessThan(0.1);
  });

  it("looking around, it fights once it sees her", () => {
    const { sim, shooter } = scene();
    // South of her, facing her; from every side and in a series of shots: `look-on-the-spot.test.ts`.
    const g = enemy(sim, 4201, besideHer(sim, 0, -8));
    fire(sim, shooter);
    sim.world.remove(shooter);
    expect(g.ai!.alerted).toBe(false);
    run(sim, 2 * SEARCH_SECONDS * SIM_HZ);
    expect(g.ai!.alerted).toBe(true);
  });

  it.each([
    ["dry", DRY_DUSK],
    ["in a downpour", STORM],
  ])("is heard as far as the gun carries and no further, %s: the rain does not drown a shot", (_, seconds) => {
    const { sim, shooter } = scene("tessen_guard", seconds);
    const near = enemy(sim, 4201, north(shooter, EARSHOT - 0.1));
    const far = enemy(sim, 4202, north(shooter, EARSHOT + 0.1));
    fire(sim, shooter);
    expect([mind(near), mind(far)]).toEqual([LOOKS(near), DEAF]);
  });

  it("her shot turns it on her as before", () => {
    const { sim, shooter } = scene();
    const g = enemy(sim, 4201, north(shooter, 12));
    // Her finger on the trigger of the same gun, in the same place.
    fire(sim, { ...shooter, player: sim.player()!.player, ai: undefined } as unknown as Entity);
    expect(g.ai!.alerted).toBe(true);
  });

  it.each(["hebi_ganger", "tessen_guard", "kagami_cleaner"] as const)("a fighting mate's turns it on her as before: %s", (type) => {
    const mates = scene(type);
    const m = enemy(mates.sim, 4201, north(mates.shooter, 12), type);
    fire(mates.sim, mates.shooter);
    // One not fighting is about its own business (G-938).
    expect(mind(m)).toEqual(DEAF);
    mates.shooter.ai!.alerted = true;
    fire(mates.sim, mates.shooter);
    expect(m.ai!.alerted).toBe(true);
  });

  it("one fighting her already, or behind cover, fights on; one knocked out hears nothing", () => {
    const { sim, shooter } = scene();
    const lead = { x: 1, y: 2, z: 3 };
    const fighting = enemy(sim, 4201, north(shooter, 10));
    Object.assign(fighting.ai!, { alerted: true, lastKnown: lead });
    const covered = enemy(sim, 4202, north(shooter, 12));
    const cover = { phase: "hide", point: { at: { ...covered.position } } };
    Object.assign(covered.ai!, { alerted: true, lastKnown: lead, tactic: { cover } });
    const out = enemy(sim, 4203, north(shooter, 14));
    sim.world.addComponent(out, "unconscious", true);
    sim.world.addComponent(out, "downed", freshDowned(sim.player()!.position, false));
    fire(sim, shooter);
    for (const g of [fighting, covered]) expect(mind(g)).toEqual({ alerted: true, lead, search: 0 });
    expect(covered.ai!.tactic!.cover).toBe(cover);
    expect(mind(out)).toEqual(DEAF);
  });

  it("one after an NPC keeps after it", () => {
    const { sim, shooter } = scene();
    const victim = walker(sim, besideHer(sim, 30, 12), { key: "noise-victim" });
    const g = enemy(sim, 4201, besideHer(sim, 0, 12));
    g.ai = { ...g.ai!, victim: victim.key! };
    fire(sim, shooter);
    sim.world.remove(shooter);
    const from = g.position.x;
    run(sim, SIM_HZ);
    expect(g.ai!.victim).toBe(victim.key);
    expect(g.position.x - from).toBeGreaterThan(1);
  });
});
