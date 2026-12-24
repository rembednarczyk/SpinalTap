import type { EnemyTypeId, Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, GIVE_UP, SEARCH_SECONDS, SIM_HZ, type Simulation, gangerEntity } from "../src";
import { giveLead } from "../src/systems/ai/ganger-perception";
import { hearNoise } from "../src/systems/ai/ganger-hearing";
import { NPC_CRIT, fireShot } from "../src/systems/combat-system";
import { freshDowned } from "../src/world/bodies";
import type { SimContext } from "../src/world/context";
import { dealDamage } from "../src/world/deal-damage";
import { chestOf } from "../src/world/hitscan";
import { input, teleportPlayer } from "./helpers";
import { walker } from "./strike-helpers";
import { offset, quietStreet } from "./takedown-scenes";

/*
 * On its way to where Seki was heard or seen, one that hears another side's shot, or is hit by
 * another, goes on there and looks around only there (the night's decision of 24.12, G-2068).
 * It used to stop and look around where the shot caught it.
 */

const LEAD = 12;
const flat = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.z - b.z);
const mind = (g: Entity) => ({ lead: g.ai!.lastKnown ?? null, search: g.ai!.search ?? 0 });

/** A street with her 90 m off, one of `type` 6 m north of where she was, and another side's shooter, out of the world: only its shots are heard. */
const scene = (type: EnemyTypeId = "hebi_ganger") => {
  const sim = quietStreet(7);
  const chunk = sim.player()!.chunk ?? "";
  const add = (id: number, at: Vec3, of: EnemyTypeId): Entity => sim.world.add(gangerEntity(id, { key: `lead-${id}`, position: at, yaw: 0 }, null, 5000, chunk, undefined, of));
  const lead = offset(sim, 0, 6 + LEAD);
  const g = add(4201, offset(sim, 0, 6), type);
  const shooter = add(4200, offset(sim, -3, 12), type === "tessen_guard" ? "hebi_ganger" : "tessen_guard");
  sim.world.remove(shooter);
  teleportPlayer(sim, offset(sim, 0, -90));
  return { sim, g, shooter, lead };
};
type Scene = ReturnType<typeof scene>;

const contextOf = (sim: Simulation): SimContext => (sim as unknown as { context(frame: unknown): SimContext }).context(input());
const shoot = ({ sim, shooter }: Scene): void => {
  const ctx = contextOf(sim);
  fireShot(ctx, { shooter, origin: chestOf(shooter), dir: { x: 0, y: 1, z: 0 }, spread: 0, ...NPC_CRIT }, ctx.rng);
};
const hit = ({ sim, g, shooter }: Scene): void => {
  dealDamage(contextOf(sim), g, { amount: 1, critical: false, by: shooter.id, cause: "shot", style: null, zone: "torso", at: g.position, noteAssault: false, alert: "search" });
};

/** Steps it until it looks around, `trouble` every `every` steps on the way: the seconds and the place. */
const walks = (s: Scene, trouble: (s: Scene) => void = () => {}, every = Infinity) => {
  for (let i = 0; i < 30 * SIM_HZ; i++) {
    if (i === 0 || i % every === 0) trouble(s);
    if ((s.g.ai!.search ?? 0) <= 0) expect(s.g.ai!.lastKnown).toEqual(s.lead);
    s.sim.step();
    expect(s.g.ai!.alerted).toBe(false);
    if ((s.g.ai!.search ?? 0) > 0) return { seconds: (i + 1) / SIM_HZ, at: { ...s.g.position } };
  }
  throw new Error("never looked around");
};

describe("another's shot or hit on the way to where she was (G-2068)", () => {
  it.each(["hebi_ganger", "tessen_guard", "kagami_cleaner"] as const)("%s goes on there, as soon as with none, and looks around there", (type) => {
    const led = (): Scene => {
      const s = scene(type);
      giveLead(s.g, s.lead);
      return s;
    };
    const quiet = walks(led());
    expect(quiet.seconds).toBeGreaterThan(1);
    for (const [trouble, every] of [[shoot, Infinity], [shoot, SIM_HZ], [shoot, SIM_HZ / 4], [hit, SIM_HZ]] as const) {
      const s = led();
      expect(walks(s, trouble, every)).toEqual(quiet);
      expect(flat(s.g.position, s.lead)).toBeLessThan(1.5);
      expect(mind(s.g)).toEqual({ lead: s.lead, search: SEARCH_SECONDS });
    }
  });

  it("her steps heard, then a shot: it comes to where they were", () => {
    const s = scene();
    s.lead = { ...s.g.position, x: s.g.position.x + 6 };
    hearNoise(contextOf(s.sim), s.lead, 9);
    expect(mind(s.g)).toEqual({ lead: s.lead, search: 0 });
    for (let i = 0; i < SIM_HZ / 2; i++) s.sim.step();
    const kept = JSON.parse(JSON.stringify(s.g.ai)) as Entity["ai"];
    shoot(s);
    expect(s.g.ai).toEqual(kept);
    walks(s, shoot, SIM_HZ);
    expect(flat(s.g.position, s.lead)).toBeLessThan(1.5);
  });

  it("the seconds it got nowhere on the way are not forgotten: it gives up as with no shot (G-1890)", () => {
    const stuck = (): Scene => {
      const s = scene();
      s.g.hackFx = { pinged: 0, blind: 0, crippled: 100 };
      giveLead(s.g, s.lead);
      for (let i = 0; i < SIM_HZ; i++) s.sim.step();
      s.g.ai!.search = 3 - GIVE_UP;
      return s;
    };
    const quiet = walks(stuck());
    // The three seconds left, and one or so until it notices that it is stuck.
    expect(quiet.seconds).toBeGreaterThan(3);
    expect(quiet.seconds).toBeLessThan(5);
    const s = stuck();
    expect(walks(s, shoot, SIM_HZ / 2)).toEqual(quiet);
    expect(mind(s.g).lead).toEqual(s.lead);
  });

  it("one that keeps to its floor looks towards a lead off it, not about where it faced (G-929)", () => {
    const s = scene();
    Object.assign(s.g.ai!, { keepsFloor: true });
    // East of it and a floor down; it faces north.
    const from = { ...s.g.position };
    s.lead = { ...from, x: from.x + 8, y: from.y - 4 };
    giveLead(s.g, s.lead);
    shoot(s);
    walks(s);
    expect(mind(s.g)).toEqual({ lead: s.lead, search: SEARCH_SECONDS });
    expect(flat(s.g.position, from)).toBeLessThan(0.1);
    expect(Math.abs(s.g.yaw - Math.PI / 2)).toBeLessThan(1.41);
  });

  it("looking around already, or with no lead, it looks around where it stands, as before", () => {
    for (const [lead, search] of [[true, SEARCH_SECONDS], [true, 0.01], [false, 0]] as const) {
      const s = scene();
      Object.assign(s.g.ai!, { lastKnown: lead ? { ...s.g.position, x: s.g.position.x + 1 } : null, search });
      shoot(s);
      expect(mind(s.g)).toEqual({ lead: { ...s.g.position }, search: SEARCH_SECONDS });
    }
    // Not looking yet: arrived, or a hundredth of a second into getting nowhere.
    for (const search of [0, -0.01]) {
      const s = scene();
      const lead = { ...s.g.position, x: s.g.position.x + 1 };
      Object.assign(s.g.ai!, { lastKnown: lead, search });
      shoot(s);
      expect(mind(s.g)).toEqual({ lead, search });
    }
  });

  it("one after an NPC keeps after it and keeps the lead; one knocked out is told nothing", () => {
    const s = scene();
    const prey = walker(s.sim, { ...s.g.position, x: s.g.position.x + 30 }, { key: "lead-victim" });
    s.g.ai = { ...s.g.ai!, victim: prey.key! };
    giveLead(s.g, s.lead);
    const from = s.g.position.x;
    shoot(s);
    for (let i = 0; i < SIM_HZ; i++) s.sim.step();
    expect(s.g.position.x - from).toBeGreaterThan(0.5);
    expect(mind(s.g)).toEqual({ lead: s.lead, search: 0 });

    const out = scene();
    out.sim.world.addComponent(out.g, "unconscious", true);
    out.sim.world.addComponent(out.g, "downed", freshDowned(out.sim.player()!.position, false));
    shoot(out);
    expect(mind(out.g)).toEqual({ lead: null, search: 0 });
  });
});
