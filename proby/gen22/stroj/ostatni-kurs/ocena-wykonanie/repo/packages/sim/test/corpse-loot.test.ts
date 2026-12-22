import { describe, expect, it } from "vitest";
import { LOOT_LIFETIME_SECONDS, type DomainEvents, type SaveSnapshot } from "@seki/core";
import { CARRY_HOLD_SECONDS, CARRY_PROMPT, DROP_PROMPT, SEARCH_PROMPT, SIM_HZ, Simulation, type Entity } from "../src";
import { alleySim, byKey, input, run, teleportPlayer } from "./helpers";
import { besideHer, corpse, gangerAt, plac } from "./corpse-scenes";

/*
 * ADR-0119 E3, part 2: a dead enemy's loot lies in its body (`body`), with no bag on the ground and
 * no expiry while the body lies. The key on the body searches it (the bag's panel), and once it is
 * emptied picks it up; the panel's "Pick up the body" picks it up with the rest still in it. A body
 * cleared away (E2) leaves its loot as a bag of 300 s where it lay; a searched one leaves nothing.
 */

/** Steps to one look of the corpse system at least (E2 looks every 15). */
const LOOK = 16;

const INTERACT = input({ interact: true });
/** The key going down and staying down, then only held (ADR-0119 E3, part 3). */
const PRESS = input({ interact: true, interactHeld: true });
const HELD = input({ interactHeld: true });
/** Steps the key is held, from its edge, before a hold picks the body up. */
const HOLD_STEPS = Math.round(CARRY_HOLD_SECONDS * SIM_HZ);

/** Kills `gs` in one step, by her hand. */
const fell = (sim: Simulation, ...gs: Entity[]): void => {
  for (const g of gs) {
    g.health = { ...g.health!, current: 0 };
    g.lastHitBy = sim.player()!.id;
  }
  sim.step();
};

const lootOf = (sim: Simulation, key: string) => sim.domain.loot.containers.find((c) => c.key === `loot:${key}`);
const bagOf = (sim: Simulation, key: string) => sim.world.with("lootBag").entities.find((b) => b.lootBag.key === `loot:${key}`);

/** A ganger shot dead 2 m north of her on Plac Litewski, and she 1 m south of its body (the weapon it let fall lies 0.6 m to its side). */
const shotBeside = (): { sim: Simulation; g: Entity } => {
  const sim = plac();
  sim.step();
  const g = gangerAt(sim, 4300, besideHer(sim, 0, 2), 80);
  fell(sim, g);
  const body = corpse(sim, g.id)!.position;
  teleportPlayer(sim, { ...body, z: body.z - 1 });
  sim.step();
  return { sim, g };
};

describe("a dead enemy's loot in its body (ADR-0119 E3, part 2)", () => {
  it("lies in the body, no bag: the key searches it, and once emptied picks it up", () => {
    const { sim, g } = shotBeside();
    const loot = lootOf(sim, g.key!)!;
    expect(loot.body).toBe(g.key);
    expect(loot.lines.length).toBeGreaterThan(0);
    expect(bagOf(sim, g.key!)).toBeUndefined();
    expect(sim.session.focusPrompt).toBe(SEARCH_PROMPT);

    const started: DomainEvents["InteractionStarted"][] = [];
    sim.bus.on("InteractionStarted", (e) => started.push(e));
    sim.step(INTERACT);
    expect(started).toEqual([{ targetId: g.id, dialogueId: `loot:${g.key}`, kind: "loot" }]);
    expect(sim.session.carrying).toBeNull();

    sim.enqueue({ type: "take-loot", containerKey: `loot:${g.key}`, line: "all" });
    sim.enqueue({ type: "end-dialogue" });
    sim.step();
    expect(lootOf(sim, g.key!)).toBeUndefined();
    sim.step();
    expect(sim.session.focusPrompt).toBe(CARRY_PROMPT);
  });

  it("goes along with the body on her shoulder", () => {
    const { sim, g } = shotBeside();
    sim.step(INTERACT);
    // The panel's "Pick up the body": the panel closes and the body goes onto her shoulder.
    sim.enqueue({ type: "end-dialogue" });
    sim.enqueue({ type: "carry-body" });
    sim.step();
    expect(sim.session.carrying).toBe(g.id);
    const at = { ...sim.player()!.position, x: sim.player()!.position.x + 4 };
    teleportPlayer(sim, at);
    run(sim, 2);
    const loot = lootOf(sim, g.key!)!;
    expect(loot.body).toBe(g.key);
    expect(Math.hypot(loot.position.x - at.x, loot.position.z - at.z)).toBeLessThan(0.6);
  });

  it("a body cleared away leaves its loot as a bag of 300 s where it lay; a searched one nothing", () => {
    const sim = plac();
    sim.step();
    // She faces east down the open square: 50 m east of her in sight, so the bodies stay (E2).
    teleportPlayer(sim, { ...sim.player()!.position }, Math.PI / 2);
    const full = gangerAt(sim, 4310, besideHer(sim, 50, 0), 80);
    const searched = gangerAt(sim, 4311, besideHer(sim, 50, 1), 80);
    fell(sim, full, searched);
    sim.enqueue({ type: "take-loot", containerKey: `loot:${searched.key}`, line: "all" });
    run(sim, LOOK);
    const lay = corpse(sim, full.id)!.position;
    expect(lootOf(sim, full.key!)?.body).toBe(full.key);
    expect(lootOf(sim, searched.key!)).toBeUndefined();
    // She turns away: out of sight 50 m off, both go.
    teleportPlayer(sim, { ...sim.player()!.position }, -Math.PI / 2);
    run(sim, LOOK);
    expect(corpse(sim, full.id)).toBeUndefined();
    const bag = lootOf(sim, full.key!)!;
    expect(bag.body).toBeUndefined();
    expect(bag.position).toEqual(lay);
    const life = LOOT_LIFETIME_SECONDS * SIM_HZ;
    expect(bag.expiresAtTick - sim.tick).toBeGreaterThan(life - LOOK - 2);
    expect(bag.expiresAtTick - sim.tick).toBeLessThanOrEqual(life);
    // The takeaway bag of the user's rule 3 (6.12, E3 part 4), kept as one through a save and a load.
    expect(bag.style).toBe("takeaway");
    expect(bagOf(sim, full.key!)?.view).toMatchObject({ kind: "loot", style: "takeaway" });
    expect(bagOf(sim, full.key!)?.interactable).toMatchObject({ kind: "loot", prompt: "prompt.loot" });
    expect(lootOf(sim, searched.key!)).toBeUndefined();
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot);
    run(loaded, 2);
    expect(lootOf(loaded, full.key!)).toEqual(bag);
    expect(bagOf(loaded, full.key!)?.view).toMatchObject({ kind: "loot", style: "takeaway" });
  });

  it("a body hidden away lets its loot fall as a bag by the hiding place, the same lines, kept through a save and a load", () => {
    const sim = alleySim({ seed: 21 });
    sim.step();
    const guard = byKey(sim, "guard")!;
    teleportPlayer(sim, { ...guard.position, z: guard.position.z - 1.5 }, 0);
    fell(sim, guard);
    const lines = lootOf(sim, "guard")!.lines;
    // The panel's "Pick up the body", then into a dumpster (ADR-0065) 2 m east of her.
    sim.step(INTERACT);
    sim.enqueue({ type: "end-dialogue" });
    sim.enqueue({ type: "carry-body" });
    sim.step();
    expect(sim.session.carrying).toBe(guard.id);
    const her = sim.player()!.position;
    const at = { x: her.x + 2, y: her.y, z: her.z };
    sim.world.add({
      id: 4500,
      position: { ...at, y: at.y + 0.7 },
      prevPosition: { ...at, y: at.y + 0.7 },
      yaw: 0,
      prevYaw: 0,
      pitch: 0,
      chunk: sim.player()!.chunk ?? "",
      solid: { min: { x: at.x - 1.2, y: at.y, z: at.z - 0.7 }, max: { x: at.x + 1.2, y: at.y + 1.4, z: at.z + 0.7 } },
      hide: "dumpster",
    });
    sim.step();
    sim.enqueue({ type: "drop-body" });
    sim.step();
    // Out of the world for good (ADR-0119 E4).
    expect(sim.session.carrying).toBeNull();
    expect(corpse(sim, guard.id)).toBeUndefined();
    const bag = lootOf(sim, "guard")!;
    expect(bag.body).toBeUndefined();
    expect(bag.lines).toEqual(lines);
    expect(Math.hypot(bag.position.x - her.x, bag.position.z - her.z)).toBeLessThan(1e-9);
    expect(bag.expiresAtTick - sim.tick).toBe(LOOT_LIFETIME_SECONDS * SIM_HZ - 1);
    // An ordinary bag by the hiding place (the user 13.12), not a takeaway one.
    expect(bag.style).toBeUndefined();
    sim.step();
    expect(bagOf(sim, "guard")?.view).toMatchObject({ kind: "loot", style: "bag" });
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot);
    run(loaded, 2);
    expect(lootOf(loaded, "guard")).toEqual(bag);
    expect(bagOf(loaded, "guard")).toBeDefined();
  });

  it("stays in the body past its 300 s, through a save and a load", () => {
    const sim = alleySim({ seed: 21 });
    sim.step();
    const guard = byKey(sim, "guard")!;
    teleportPlayer(sim, { ...guard.position, z: guard.position.z - 1.5 }, 0);
    fell(sim, guard);
    const snap = JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot;
    // Its 300 s long past: the loot in a body waits for the body.
    const loot = snap.domain.loot.containers.map((c) => (c.key === "loot:guard" ? { ...c, expiresAtTick: 0 } : c));
    const loaded = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, loot: { ...snap.domain.loot, containers: loot } } });
    run(loaded, 2);
    expect(lootOf(loaded, "guard")?.body).toBe("guard");
    expect(bagOf(loaded, "guard")).toBeUndefined();
    expect(loaded.session.focusPrompt).toBe(SEARCH_PROMPT);
  });
});

describe("the key held on a body with loot in it (ADR-0119 E3, part 3)", () => {
  const panels = (sim: Simulation): DomainEvents["InteractionStarted"][] => {
    const started: DomainEvents["InteractionStarted"][] = [];
    sim.bus.on("InteractionStarted", (e) => started.push(e));
    return started;
  };

  it("held 0.4 s picks the body up with its loot still in it, no panel", () => {
    const { sim, g } = shotBeside();
    const started = panels(sim);
    sim.step(PRESS);
    for (let i = 1; i < HOLD_STEPS; i++) sim.step(HELD);
    expect(sim.session.carrying).toBeNull();
    sim.step(HELD);
    expect(sim.session.carrying).toBe(g.id);
    expect(started).toEqual([]);
    expect(lootOf(sim, g.key!)?.body).toBe(g.key);
    // Still held, then let go: the key does nothing more, the next press drops the body.
    sim.step(HELD);
    sim.step();
    expect(started).toEqual([]);
    expect(sim.session.carrying).toBe(g.id);
    expect(sim.session.focusPrompt).toBe(DROP_PROMPT);
  });

  it("let go sooner searches it then, not on the press", () => {
    const { sim, g } = shotBeside();
    const started = panels(sim);
    sim.step(PRESS);
    for (let i = 2; i < HOLD_STEPS; i++) sim.step(HELD);
    expect(started).toEqual([]);
    sim.step();
    expect(started).toEqual([{ targetId: g.id, dialogueId: `loot:${g.key}`, kind: "loot" }]);
    expect(sim.session.carrying).toBeNull();
  });

  it("walked off the body while held, nothing: let go there, and held on coming back", () => {
    const { sim, g } = shotBeside();
    const started = panels(sim);
    const at = sim.player()!.position;
    sim.step(PRESS);
    teleportPlayer(sim, { ...at, x: at.x + 6 });
    for (let i = 0; i < 3; i++) sim.step(HELD);
    sim.step();
    teleportPlayer(sim, at);
    sim.step();
    for (let i = 0; i < HOLD_STEPS + 2; i++) sim.step(HELD);
    expect(started).toEqual([]);
    expect(sim.session.carrying).toBeNull();
    expect(sim.session.focusPrompt).toBe(SEARCH_PROMPT);
    expect(lootOf(sim, g.key!)?.body).toBe(g.key);
  });
});
