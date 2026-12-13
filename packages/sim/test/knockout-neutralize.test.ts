import { describe, expect, it } from "vitest";
import { type Contract, M0_TARGET_KEY, SECONDS_PER_HOUR, QUEST_FIRST_CONTRACT, badgeHolds, contractTag, currentStep, downFlag } from "@seki/core";
import { CONTRACT_SITE_SPAWNS, SIM_DT, Simulation, ground, TAKEDOWN_TIME, WAKE_TIME, type Entity, type SimContext } from "../src";
import { neutralizedByKnockout } from "../src/world/neutralize";
import { byKey, input, run, streetSim, teleportPlayer } from "./helpers";

/** Decision of 13.12: knocking out a job's mark (or M0's courier) neutralizes it, and it stays down. */

const STAND = input();
const ticks = (seconds: number) => Math.ceil(seconds / SIM_DT - 1e-9);
const reload = (sim: Simulation): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))));

/** Nobody sees her: every AI blinded by a hack, so a takedown is open from any side. */
const blindAll = (sim: Simulation): void => {
  for (const g of sim.world.with("ai")) g.hackFx = { pinged: 0, blind: 100, crippled: 0 };
};

const knockOut = (sim: Simulation, target: Entity): void => {
  blindAll(sim);
  teleportPlayer(sim, { ...target.position, z: target.position.z - 1.2 });
  sim.step(STAND);
  sim.enqueue({ type: "takedown", lethal: false });
  run(sim, ticks(TAKEDOWN_TIME), STAND);
  expect(target.unconscious).toBe(true);
};

/** `finder`, its sight back, put right by the body with her far off: it walks over and stays at its side. */
const tendBy = (sim: Simulation, finder: Entity, body: Entity): void => {
  const p = sim.player()!.position;
  teleportPlayer(sim, { ...p, x: p.x + 30 });
  finder.hackFx = { pinged: 0, blind: 0, crippled: 0 };
  finder.position = { ...body.position, x: body.position.x + 1 };
  finder.yaw = -Math.PI / 2;
  run(sim, ticks(WAKE_TIME + 3), STAND);
};

/** M0's yard with the courier knocked out by the player. */
const courierDown = (): { sim: Simulation; courier: Entity } => {
  const sim = streetSim({ seed: 7 });
  sim.enqueue({ type: "set-flag", flag: "met_fixer" });
  const courier = byKey(sim, M0_TARGET_KEY)!;
  knockOut(sim, courier);
  return { sim, courier };
};

describe("a knock-out neutralizes the target (decision of 13.12)", () => {
  it("M0: the courier knocked out completes the step, and his guard does not wake him", () => {
    const { sim, courier } = courierDown();
    expect(sim.domain.flags).toContain(downFlag(M0_TARGET_KEY));
    expect(sim.domain.flags).not.toContain("dead:courier");
    expect(currentStep(sim.domain.quests, QUEST_FIRST_CONTRACT)?.id).toBe("report_back");
    tendBy(sim, byKey(sim, "guard")!, courier);
    expect(courier.unconscious).toBe(true);
    expect(courier.downed?.lookedBy).toContain(byKey(sim, "guard")!.id);
  });

  it("an ordinary guard still comes round at his finder's side", () => {
    const sim = streetSim({ seed: 7 });
    const guard = byKey(sim, "guard")!;
    knockOut(sim, guard);
    expect(sim.domain.flags).not.toContain(downFlag("guard"));
    tendBy(sim, byKey(sim, M0_TARGET_KEY)!, guard);
    expect(guard.unconscious).toBeUndefined();
  });

  it("held down through a load and a chunk put to sleep, still nobody wakes him", () => {
    const loaded = reload(courierDown().sim);
    expect(loaded.domain.flags).toContain(downFlag(M0_TARGET_KEY));
    expect(currentStep(loaded.domain.quests, QUEST_FIRST_CONTRACT)?.id).toBe("report_back");
    const at = { ...byKey(loaded, M0_TARGET_KEY)!.position };
    const chunk = byKey(loaded, M0_TARGET_KEY)!.chunk!;
    teleportPlayer(loaded, { x: at.x + 600, y: at.y, z: at.z });
    run(loaded, 3, STAND);
    expect(loaded.streamer.loadedChunks).not.toContain(chunk);
    teleportPlayer(loaded, { ...at, z: at.z - 1.2 });
    run(loaded, 3, STAND);
    const back = byKey(loaded, M0_TARGET_KEY)!;
    expect(back.unconscious).toBe(true);
    tendBy(loaded, byKey(loaded, "guard")!, back);
    expect(back.unconscious).toBe(true);
  });

  it("an elimination is won by knocking its marks out, clean; one then killed is still one target", () => {
    const sim = streetSim({ seed: 31 });
    sim.enqueue({ type: "accept-contract", kind: "eliminate" });
    sim.step();
    const c = sim.domain.contracts.active!;
    teleportPlayer(sim, CONTRACT_SITE_SPAWNS[c.siteId][0]!);
    run(sim, 2);
    const marks = [...sim.world].filter((e) => e.tag === contractTag(c.id) && e.health);
    expect(marks.length).toBe(c.targets);
    const [first, ...rest] = marks;
    knockOut(sim, first!);
    // Knocked out, then killed: its `dead:` stands for it alone, and the job still waits for the rest.
    first!.health = { current: 0, max: first!.health!.max };
    sim.step(STAND);
    expect(sim.domain.flags).toContain(`dead:${first!.key}`);
    expect(sim.domain.flags).not.toContain(downFlag(first!.key!));
    for (const m of rest) {
      expect(sim.domain.contracts.active?.status).toBe("active");
      knockOut(sim, m);
    }
    expect(sim.domain.contracts.active?.status).toBe("cleared");
    expect(rest.map((m) => sim.domain.flags.includes(downFlag(m.key!)))).toEqual(rest.map(() => true));
    expect(badgeHolds("clean", sim.domain.contracts.tally!, 0, "eliminate")).toBe(true);
  });

  it("a shard's carrier knocked out leaves the shard in his bag, as killed", () => {
    const snap = Simulation.create({ seed: 9 }).snapshot(null, "t", "");
    const job: Contract = { id: "c5", kind: "eliminate", siteId: "east_lot", targets: 3, reward: 600, status: "active" };
    const clock = { seconds: 21 * SECONDS_PER_HOUR };
    const sim = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, clock, contracts: { active: job, completed: 2 } } });
    // On Plac Litewski, by the east lot (ADR-0045).
    teleportPlayer(sim, ground(90, -40));
    run(sim, 2);
    knockOut(sim, byKey(sim, "c5-g1")!);
    run(sim, 1);
    const bag = sim.domain.loot.containers.find((c) => c.key === "loot:c5-g1")!;
    expect(bag.lines).toContainEqual({ kind: "stack", item: "datachip", qty: 1 });
  });

  it("a protection wave knocked out is not neutralized: it is beaten only dead", () => {
    const sim = streetSim({ seed: 31 });
    sim.enqueue({ type: "accept-contract", kind: "protect" });
    sim.step();
    const c = sim.domain.contracts.active!;
    const ctx = { state: { domain: sim.domain } } as unknown as SimContext;
    const attacker = { id: 1, key: `${c.id}-g0`, tag: contractTag(c.id) } as Entity;
    expect(neutralizedByKnockout(ctx, attacker)).toBe(false);
  });
});
