import { describe, expect, it } from "vitest";
import { Simulation, gangerEntity } from "../src";
import { input, teleportPlayer } from "./helpers";
import { besideHer, corpse, plac, withSmg } from "./corpse-scenes";

/*
 * ADR-0119 E3 and the user's decision of 13.12: the weapon a dead enemy lets fall lies beside its
 * body as an item of the simulation ("weapon:<key>"), picked up on the spot; the renderer only
 * draws it. One weapon: the bag no longer holds a second copy of the one in its hand.
 */

const FIRE = input({ fire: true, lookPitch: 0 });

/** Kills an enemy of `type` 5 m north of her with her SMG; returns the sim and its key and id. */
const killed = (type: "hebi_ganger" | "hebi_enforcer" = "hebi_ganger") => {
  const sim = plac(withSmg);
  sim.step();
  const at = besideHer(sim, 0, 5);
  const g = sim.world.add(gangerEntity(4300, { key: "fallen-4300", position: at, yaw: Math.PI }, null, 1, sim.streamer.chunkIdAt(at), undefined, type));
  for (let i = 0; i < 60 && !corpse(sim, g.id)?.downed.dead; i++) sim.step(FIRE);
  sim.step();
  return { sim, key: g.key!, id: g.id };
};

const containerOf = (sim: Simulation, key: string) => sim.domain.loot.containers.find((c) => c.key === key);
const itemsOf = (lines: readonly { kind: string; item?: string }[]): (string | undefined)[] => lines.filter((l) => l.kind === "item").map((l) => l.item);

describe("the weapon a dead enemy lets fall (ADR-0119 E3, decision of 13.12)", () => {
  it("lies beside the body as a container of its own, drawn as the weapon from the dead hand", () => {
    const { sim, key, id } = killed();
    const weapon = containerOf(sim, `weapon:${key}`);
    expect(weapon?.style).toBe("weapon");
    expect(itemsOf(weapon!.lines)).toEqual(["hebi_smg"]);
    const body = corpse(sim, id)!.position;
    // 0.6 m to its side across the way she saw it die (she stood south of it), not on the bag past it.
    expect(Math.hypot(weapon!.position.x - body.x, weapon!.position.z - body.z)).toBeCloseTo(0.6, 5);
    expect(weapon!.position.z).toBeCloseTo(body.z, 5);
    expect(itemsOf(containerOf(sim, `loot:${key}`)!.lines)).not.toContain("hebi_smg");
    const view = sim.world.with("lootBag").entities.find((e) => e.lootBag.key === `weapon:${key}`)?.view;
    expect(view).toEqual({ kind: "loot", style: "weapon", look: "smg", best: "common", holder: id });
  });

  it("is picked up on the spot: into her bag, gone from the ground", () => {
    const { sim, key } = killed();
    const at = containerOf(sim, `weapon:${key}`)!.position;
    teleportPlayer(sim, { ...at, x: at.x - 1 });
    sim.step();
    expect(sim.session.focusPrompt).toBe("prompt.weapon");
    const smgs = () => sim.domain.inventory.items.filter((i) => i.def === "hebi_smg").length;
    const before = smgs();
    sim.step(input({ interact: true }));
    sim.step();
    expect(smgs()).toBe(before + 1);
    expect(containerOf(sim, `weapon:${key}`)).toBeUndefined();
    expect(sim.world.with("lootBag").entities.some((e) => e.lootBag.key === `weapon:${key}`)).toBe(false);
  });

  it("is the enforcer's shotgun its bag held: one shotgun, on the ground, not in the bag", () => {
    const { sim, key } = killed("hebi_enforcer");
    expect(itemsOf(containerOf(sim, `weapon:${key}`)!.lines)).toEqual(["raijin12"]);
    expect(itemsOf(containerOf(sim, `loot:${key}`)!.lines)).not.toContain("raijin12");
  });

  it("stays through a save and a load, still a weapon on the ground", () => {
    const { sim, key } = killed();
    const loaded = Simulation.fromSnapshot(sim.snapshot(null, "t", ""));
    loaded.step();
    expect(containerOf(loaded, `weapon:${key}`)).toEqual(containerOf(sim, `weapon:${key}`));
    const view = loaded.world.with("lootBag").entities.find((e) => e.lootBag.key === `weapon:${key}`)?.view;
    expect(view).toMatchObject({ kind: "loot", style: "weapon", look: "smg" });
  });
});
