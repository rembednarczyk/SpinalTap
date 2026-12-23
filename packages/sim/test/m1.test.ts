import { describe, expect, it } from "vitest";
import { ABILITY_CATALOG, CONTRACT_SITE_SPAWNS_COUNT_GUARD, contractTag, type Contract } from "./m1-helpers";
import { CONTRACT_SITE_SPAWNS, GANGER_SPEED, GANGER_MAX_HP, Simulation, ground, groundY, stateHash } from "../src";
import { byKey, collect, input, run, teleportPlayer, debriefExtras, armedSim } from "./helpers";

/** A copy of the simulation with a patched domain, built the way a load would build it. */
const withDomain = (sim: Simulation, patch: (d: Simulation["domain"]) => Simulation["domain"]): Simulation => {
  const snap = sim.snapshot(null, "test", "");
  return Simulation.fromSnapshot({ ...snap, domain: patch(snap.domain) });
};

const contractTargets = (sim: Simulation, c: Contract) => [...sim.world].filter((e) => e.tag === contractTag(c.id));

/**
 * Takes Kaito's job and goes to its site: his sites lie along the deptak and on Plac Litewski
 * (ADR-0045), so the site's chunk streams in with the player.
 */
const acceptContract = (sim: Simulation): Contract => {
  sim.enqueue({ type: "accept-contract" });
  sim.step();
  const c = sim.domain.contracts.active;
  if (!c) throw new Error("no contract");
  const site = CONTRACT_SITE_SPAWNS[c.siteId][0]!;
  teleportPlayer(sim, { x: site.x, y: site.y, z: site.z - 6 });
  sim.step();
  return c;
};

const killAll = (sim: Simulation, c: Contract) => {
  // By her hand (G-1969): a death of nobody's doing costs her nothing.
  for (const e of contractTargets(sim, c)) Object.assign(e, { health: { current: 0, max: e.health!.max }, lastHitBy: sim.player()!.id });
  sim.step();
};

describe("fixer contracts", () => {
  it("accepting spawns tagged targets at the contract site", () => {
    const sim = armedSim({ seed: 9 });
    const accepted = collect(sim, "ContractAccepted");
    const c = acceptContract(sim);
    expect(accepted).toHaveLength(1);
    expect(c.status).toBe("active");
    expect(contractTargets(sim, c)).toHaveLength(c.targets);
    expect(contractTargets(sim, c)[0]?.health?.max).toBe(GANGER_MAX_HP);
    expect(CONTRACT_SITE_SPAWNS_COUNT_GUARD).toBe(true);
  });

  it("ignores a second accept while a contract is running", () => {
    const sim = armedSim({ seed: 9 });
    const c = acceptContract(sim);
    sim.enqueue({ type: "accept-contract" });
    sim.step();
    expect(sim.domain.contracts.active).toEqual(c);
  });

  it("clears when every target is down, then pays out once on completion", () => {
    const sim = armedSim({ seed: 9 });
    const cleared = collect(sim, "ContractCleared");
    const completed = collect<{ reward: number }>(sim, "ContractCompleted");
    const c = acceptContract(sim);
    sim.enqueue({ type: "complete-contract" });
    sim.step();
    expect(completed).toHaveLength(0);
    killAll(sim, c);
    expect(cleared).toHaveLength(1);
    expect(sim.domain.contracts.active?.status).toBe("cleared");
    const before = sim.domain.wallet.eddies;
    // The card adds the bonus condition and the fixer's style (ADR-0029).
    const extra = debriefExtras(sim);
    sim.enqueue({ type: "complete-contract" });
    sim.enqueue({ type: "complete-contract" });
    sim.step();
    expect(completed).toEqual([expect.objectContaining({ reward: c.reward })]);
    expect(sim.domain.wallet.eddies).toBe(before + c.reward + extra());
    expect(sim.domain.contracts).toEqual({ active: null, completed: 1 });
    // -4 per target killed, -5 for completing the contract. The street judges the job, not its
    // targets: +2, and +2 more for a clean one (no alarm, no other kills, ADR-0070).
    expect(sim.domain.reputation).toEqual({ fixers: 3, hebi: -4 * c.targets - 5, civilians: 4, clinic: 0, kagami: 0, tessen: 0 });
  });

  it("a load in the middle of a contract restores only the surviving targets", () => {
    const sim = armedSim({ seed: 9 });
    const c = acceptContract(sim);
    const [first] = contractTargets(sim, c);
    first!.health = { current: 0, max: 80 };
    sim.step();
    const restored = Simulation.fromSnapshot(sim.snapshot(null, "x", ""));
    expect(contractTargets(restored, c).map((e) => e.key).sort()).toEqual(contractTargets(sim, c).map((e) => e.key).sort());
    expect(contractTargets(restored, c)).toHaveLength(c.targets - 1);
  });

  it("save/load with deaths and spawns continues exactly like the original", () => {
    const sim = armedSim({ seed: 77 });
    const c = acceptContract(sim);
    // Kill the M0 guard and one contract target so miniplex reorders its buckets.
    byKey(sim, "guard")!.health = { current: 0, max: 80 };
    contractTargets(sim, c)[0]!.health = { current: 0, max: 80 };
    sim.step();
    teleportPlayer(sim, ground(300, -84));
    const restored = Simulation.fromSnapshot(sim.snapshot(null, "x", ""));
    const frames = [input({ moveZ: 1, fire: true }), input({ moveX: 1, lookYaw: 0.02, fire: true }), input({ moveZ: -1 })];
    for (let i = 0; i < 600; i++) {
      const f = frames[i % frames.length]!;
      sim.step(f);
      restored.step(f);
    }
    expect(stateHash(restored.snapshot(null, "x", ""))).toBe(stateHash(sim.snapshot(null, "x", "")));
  });
});

describe("ripperdoc", () => {
  it("installs cyberware for eddies and reports failures", () => {
    const sim = armedSim({ seed: 1 });
    const failed = collect<{ reason: string }>(sim, "PurchaseFailed");
    const installed = collect(sim, "CyberwareInstalled");
    sim.enqueue({ type: "buy-cyberware", cyberwareId: "kairos_overclock" });
    sim.step();
    expect(failed).toEqual([{ reason: "insufficient-funds", shopId: "clinic" }]);
    const rich = withDomain(sim, (d) => ({ ...d, wallet: { eddies: 2000 } }));
    const richInstalled = collect(rich, "CyberwareInstalled");
    rich.enqueue({ type: "buy-cyberware", cyberwareId: "kairos_overclock" });
    rich.enqueue({ type: "buy-item", itemId: "medkit" });
    rich.step();
    expect(installed).toHaveLength(0);
    expect(richInstalled).toHaveLength(1);
    expect(rich.domain.character.cyberware.nervous).toBe("kairos_overclock");
    expect(rich.domain.wallet.eddies).toBe(2000 - 1100 - 90);
    expect(rich.domain.inventory.stacks.medkit).toBe(2);
  });

  it("opens as a shop interaction", () => {
    const sim = armedSim({ seed: 1 });
    const started = collect<{ kind: string; dialogueId: string }>(sim, "InteractionStarted");
    const mori = byKey(sim, "mori")!;
    teleportPlayer(sim, { x: mori.position.x + 1.5, y: mori.position.y, z: mori.position.z });
    sim.step(input({ interact: true }));
    expect(started).toEqual([expect.objectContaining({ kind: "shop", dialogueId: "mori" })]);
  });
});

describe("medkits", () => {
  it("heal a hurt player and are consumed; a healthy player keeps them", () => {
    const sim = armedSim({ seed: 1 });
    const used = collect<{ healed: number }>(sim, "ItemUsed");
    sim.step(input({ useItem: true }));
    expect(sim.domain.inventory.stacks.medkit).toBe(1);
    sim.player()!.health = { current: 30, max: 100 };
    sim.step(input({ useItem: true }));
    expect(used).toEqual([expect.objectContaining({ healed: 40 })]);
    expect(sim.player()!.health!.current).toBe(70);
    expect(sim.domain.inventory.stacks.medkit ?? 0).toBe(0);
    sim.player()!.health = { current: 30, max: 100 };
    sim.step(input({ useItem: true }));
    expect(sim.player()!.health!.current).toBe(30);
  });
});

describe("reflex overdrive", () => {
  const withKairos = (sim: Simulation) =>
    withDomain(sim, (d) => ({ ...d, character: { ...d.character, cyberware: { ...d.character.cyberware, nervous: "kairos_overclock" } } }));

  it("does nothing without the implant", () => {
    const sim = armedSim({ seed: 1 });
    const on = collect(sim, "AbilityActivated");
    sim.step(input({ ability: true }));
    expect(on).toHaveLength(0);
  });

  it("slows gangers while active, ends on time and respects the cooldown", () => {
    const sim = withKairos(armedSim({ seed: 1 }));
    const on = collect(sim, "AbilityActivated");
    const off = collect(sim, "AbilityEnded");
    const guard = byKey(sim, "guard")!;
    guard.ai!.alerted = true;
    // Out on Plac Łokietka, 19.5 m north of the guard in the yard behind the car wash.
    teleportPlayer(sim, { x: guard.position.x, y: groundY(guard.position.x, guard.position.z + 19.5), z: guard.position.z + 19.5 });
    sim.step(input({ ability: true }));
    expect(on).toHaveLength(1);
    const z0 = guard.position.z;
    run(sim, 30);
    const slowed = guard.position.z - z0;
    expect(slowed).toBeCloseTo(GANGER_SPEED * 0.5 * ABILITY_CATALOG.reflex_overdrive.enemyTimeScale, 1);
    run(sim, 60 * 4);
    expect(off).toHaveLength(1);
    sim.step(input({ ability: true }));
    expect(on).toHaveLength(1);
    run(sim, 60 * 12);
    sim.step(input({ ability: true }));
    expect(on).toHaveLength(2);
  });
});

describe("headshots", () => {
  it("deal more damage than body shots", () => {
    const damage = (pitch: number) => {
      const sim = armedSim({ seed: 5 });
      const all = collect<{ amount: number; zone: string; critical: boolean; sourceId: number }>(sim, "DamageDealt");
      const hits = () => all.filter((h) => h.sourceId === sim.player()!.id);
      const guard = byKey(sim, "guard")!;
      teleportPlayer(sim, { x: guard.position.x, y: guard.position.y, z: guard.position.z - 4 }, 0, pitch);
      for (let i = 0; i < 40 && hits().length === 0; i++) sim.step(input({ fire: true }));
      return hits()[0]!;
    };
    // Eye at 1.50 m (EYE_HEIGHT): aim up for the head (>1.58 m at 4 m), down for the chest.
    const head = damage(-0.05);
    const body = damage(0.1);
    expect(head.zone).toBe("head");
    expect(body.zone).toBe("torso");
    expect(head.amount).toBeGreaterThan(body.amount);
  });
});
