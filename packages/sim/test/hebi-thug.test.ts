import { describe, expect, it } from "vitest";
import { type NpcReaction, SCAN_TIME_SCALE, type SaveSnapshot, TAUNT_TIME } from "@seki/core";
import { type Entity, SIM_DT, Simulation, gangerEntity, ground } from "../src";
import { KANAL_PATROL_ACTORS } from "../src/content/kanal-patrols";
import { TERRITORY_ACTORS } from "../src/content/territory-groups";
import { byKey, input, run, streetSim, teleportPlayer } from "./helpers";

/*
 * The Hebi thug in the city (ADR-0125 4b2b2): one in the place of a member in each of three places,
 * and his challenge: once a fight, begun with the player 2-6 m off, 1.5 s long, cut short by a blow.
 */

const ticks = (seconds: number) => Math.round(seconds / SIM_DT);
const NPC = 4000;

describe("the Hebi thug in three places (ADR-0125 4b2b2)", () => {
  const PLACES = [
    ["the yard behind the car wash", ground(405, -14), "hebi-car-wash-yard-", 3],
    ["the Rynek", ground(566, -34), "hebi-rynek", 2],
    ["the stalls by the bus station", ground(801.4, 378), "hebi-bus-station-", 3],
  ] as const;

  it.each(PLACES)("%s: exactly one, whatever the seed, in a group of as many as before", (_place, at, keys, members) => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const sim = streetSim({ seed });
      const h = (sim as unknown as { holder: { domain: Simulation["domain"] } }).holder;
      h.domain = { ...h.domain, flags: [...h.domain.flags, "dead:courier"] };
      teleportPlayer(sim, at);
      run(sim, 3);
      const group = [...sim.world.with("ai", "enemy")].filter((e) => e.key?.startsWith(keys));
      expect(group.length, `seed ${seed}`).toBe(members);
      const thugs = group.filter((e) => e.enemy.type === "hebi_thug");
      expect(thugs.length, `seed ${seed}`).toBe(1);
      expect(thugs[0]!.health!.current, "whole, at his district's level").toBe(thugs[0]!.health!.max);
      expect(thugs[0]!.combatant?.stats?.id).toBe("fists");
    }
  });

  it("nowhere else among the gangs, whose numbers stay", () => {
    const all = [...TERRITORY_ACTORS, ...KANAL_PATROL_ACTORS];
    expect(all.length).toBe(28);
    expect(all.flatMap((a) => (a.kind === "ganger" && a.enemy ? [a.spawn.key] : [])).sort()).toEqual(["hebi-bus-station-2", "hebi-car-wash-yard-2", "hebi-rynek"]);
  });
});

/** The street with nobody else armed on it, and a thug `dz` ahead of her, facing her and unaware of her till the next step. */
const meet = (dz: number, type: "hebi_thug" | "hebi_brawler" | "hebi_ganger" = "hebi_thug") => {
  const sim = streetSim({ seed: 5 });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  run(sim, 1, input({ weaponSlot: 3 }));
  run(sim, ticks(0.8));
  const p = sim.player()!;
  teleportPlayer(sim, p.position, 0);
  p.health = { current: 10_000, max: 10_000 };
  const at = p.position;
  const thug = sim.world.add(gangerEntity(NPC, { key: "thug", position: { ...at, z: at.z + dz }, yaw: Math.PI }, null, 10_000, p.chunk ?? "", undefined, type));
  const taunts: { tick: number; distance: number }[] = [];
  let tick = 0;
  sim.bus.on("NpcReacted", (e: { entityId: number; reaction: NpcReaction }) => {
    if (e.entityId === NPC && e.reaction === "taunt") taunts.push({ tick, distance: Math.hypot(p.position.x - thug.position.x, p.position.z - thug.position.z) });
  });
  const step = (n = 1, held: Parameters<typeof input>[0] = {}): void => {
    for (let i = 0; i < n; i++) {
      tick++;
      sim.step(input(held));
    }
  };
  step();
  /** The fight begins: he goes for her from the next step on. */
  const rouse = (): void => void (thug.ai!.alerted = true);
  /** Puts him `d` ahead of her, facing her. */
  const place = (d: number): void => {
    thug.position = { ...p.position, z: p.position.z + d };
    thug.prevPosition = { ...thug.position };
    thug.yaw = thug.prevYaw = Math.PI;
  };
  return { sim, p, thug, taunts, step, rouse, place, now: () => tick };
};
type Meeting = ReturnType<typeof meet>;
const pace = (e: Entity): number => Math.hypot(e.velocity!.x, e.velocity!.z);
/** Steps till he walks again, at most 3 s. */
const standsFor = (m: Meeting, held: Parameters<typeof input>[0] = {}): number => {
  for (let i = 1; i <= ticks(3); i++) {
    m.step(1, held);
    if (pace(m.thug) > 0.1) return i;
  }
  return Infinity;
};
/** He has begun his challenge from `dz` and is half a second into it. */
const taunting = (dz = 4): Meeting => {
  const m = meet(dz);
  m.rouse();
  m.step(ticks(0.5));
  expect(m.taunts.length).toBe(1);
  expect(pace(m.thug)).toBe(0);
  return m;
};

describe("his challenge (ADR-0125 4b2b2)", () => {
  it("once on his way to her from afar, begun as he comes within 6 m; then he closes in and hits", () => {
    const m = meet(9);
    const blows: number[] = [];
    m.sim.bus.on("MeleeSwing", (e) => void (e.entityId === NPC && blows.push(m.now())));
    m.rouse();
    m.step(ticks(10));
    expect(m.taunts.length).toBe(1);
    expect(m.taunts[0]!.distance).toBeGreaterThan(5.8);
    expect(m.taunts[0]!.distance).toBeLessThanOrEqual(6);
    expect(blows.length).toBeGreaterThan(2);
    expect(blows[0]! - m.taunts[0]!.tick).toBeGreaterThan(ticks(TAUNT_TIME));
  });

  it("stands for 1.5 s, facing her as she walks round him", () => {
    expect(TAUNT_TIME).toBe(1.5);
    const m = meet(4);
    m.rouse();
    m.step();
    expect(m.taunts.length).toBe(1);
    teleportPlayer(m.sim, { ...m.p.position, x: m.p.position.x + 3 }, 0);
    const stood = standsFor(m);
    expect(stood).toBe(ticks(1.5));
    const to = Math.atan2(m.p.position.x - m.thug.position.x, m.p.position.z - m.thug.position.z);
    expect(Math.cos(to - m.thug.yaw)).toBeGreaterThan(0.99);
  });

  it("lasts as long in the slowed world under her scanner: 1.5 s of his own time", () => {
    const m = meet(4);
    m.step(ticks(1), { scan: true });
    m.rouse();
    m.step(1, { scan: true });
    expect(m.taunts.length).toBe(1);
    expect(standsFor(m, { scan: true }) * SIM_DT).toBeCloseTo(1.5 / SCAN_TIME_SCALE, 1);
  });

  it.each([[1.95, 0], [2.05, 1], [5.95, 1], [6.05, 0]] as const)("begun %s m from her: %s", (dz, n) => {
    const m = meet(dz);
    m.rouse();
    m.step();
    expect(m.taunts.length).toBe(n);
  });

  it("not from another level, nor by one unseen or a fighter with a weapon of his own", () => {
    const over = (dy: number): number => {
      const m = meet(4);
      m.thug.position = { ...m.thug.position, y: m.thug.position.y + dy };
      m.rouse();
      m.step();
      return m.taunts.length;
    };
    expect([over(1.1), over(1.3)]).toEqual([1, 0]);
    for (const type of ["hebi_brawler", "hebi_ganger"] as const) {
      const m = meet(4, type);
      m.rouse();
      m.step(ticks(1));
      expect(m.taunts.length, type).toBe(0);
    }
    // Behind a wall 1 m thick half way to her: he walks round it first.
    const hidden = meet(4);
    const { x, y, z } = hidden.p.position;
    hidden.sim.world.add({ id: 4001, position: { x, y, z: z + 2 }, prevPosition: { x, y, z: z + 2 }, yaw: 0, prevYaw: 0, solid: { min: { x: x - 4, y: y - 1, z: z + 1.5 }, max: { x: x + 4, y: y + 5, z: z + 2.5 } } } as unknown as Entity);
    hidden.rouse();
    hidden.step(10);
    expect(hidden.taunts.length).toBe(0);
  });

  it("a blow that lands ends it: he goes for her as soon as he is steady, and taunts no more in this fight", () => {
    const m = taunting();
    m.place(1.6);
    m.thug.melee!.stagger = 0.3;
    m.step(ticks(0.3) + 2);
    m.place(4);
    expect(standsFor(m)).toBeLessThanOrEqual(2);
    m.step(ticks(3));
    m.place(4);
    m.step(ticks(1));
    expect(m.taunts.length).toBe(1);
  });

  it("a shot that hurts him ends it, though it knocks nobody off balance", () => {
    const m = taunting();
    m.thug.health = { ...m.thug.health!, current: m.thug.health!.current - 1 };
    expect(standsFor(m)).toBe(1);
  });

  it("her punch from within its reach ends it, blocked or landed", () => {
    const m = taunting();
    m.place(1.7);
    m.step(1, { fire: true });
    let stood = 0;
    while (pace(m.thug) < 0.1 && m.thug.melee!.stagger === 0 && stood < 90) {
      m.step();
      stood++;
    }
    expect(stood).toBeLessThan(ticks(0.4));
    expect(m.taunts.length).toBe(1);
  });

  it("his guard gone up against her punch ends it before the punch is there", () => {
    const m = taunting();
    m.place(1.7);
    m.step(1, { fire: true });
    for (let i = 0; i < 6 && !m.thug.melee!.guard; i++) m.step();
    expect(m.thug.melee!.guard).toBe(true);
    m.step();
    expect(m.p.melee!.phase).toBe("windup");
    expect(pace(m.thug)).toBeGreaterThan(0.1);
  });

  it("she comes into his reach: he hits instead of talking on, and does not take it up again", () => {
    const m = taunting();
    m.place(1.1);
    m.step(3);
    expect(m.thug.melee!.phase).toBe("windup");
    m.place(4);
    m.thug.melee!.phase = "idle";
    expect(standsFor(m)).toBeLessThanOrEqual(2);
  });

  it("the next fight has one of its own", () => {
    const m = taunting();
    m.step(ticks(2));
    // He gave up the chase, out of sight of her.
    m.place(60);
    m.thug.ai!.alerted = false;
    m.step();
    expect(m.thug.ai!.alerted).toBe(false);
    m.place(4);
    m.rouse();
    m.step(ticks(1));
    expect(m.taunts.length).toBe(2);
  });

  it("loaded in the middle of it or after it, the fight goes on without another", () => {
    // The Rynek's thug: a game saved keeps the city's own characters.
    const sim = streetSim({ seed: 2 });
    teleportPlayer(sim, ground(566, -34));
    run(sim, 3);
    const thug = byKey(sim, "hebi-rynek")!;
    for (const g of [...sim.world.with("ai")]) if (g !== thug) sim.world.remove(g);
    teleportPlayer(sim, { ...thug.position, x: thug.position.x + 4 }, -Math.PI / 2);
    thug.yaw = Math.PI / 2;
    sim.player()!.health = { current: 10_000, max: 10_000 };
    const count = (s: Simulation): (() => number) => {
      let n = 0;
      s.bus.on("NpcReacted", (e) => void (e.reaction === "taunt" && n++));
      return () => n;
    };
    const first = count(sim);
    thug.ai!.alerted = true;
    run(sim, ticks(0.5));
    expect(first()).toBe(1);
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot);
    const again = count(loaded);
    const twin = byKey(loaded, "hebi-rynek")!;
    expect([twin.enemy?.type, twin.ai?.alerted]).toEqual(["hebi_thug", true]);
    for (const g of [...loaded.world.with("ai")]) if (g !== twin) loaded.world.remove(g);
    run(loaded, ticks(4));
    expect(again()).toBe(0);
    expect(twin.melee!.strike >= 0 && Math.hypot(twin.position.x - loaded.player()!.position.x, twin.position.z - loaded.player()!.position.z)).toBeLessThan(2);
  });
});
