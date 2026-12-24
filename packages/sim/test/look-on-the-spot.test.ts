import type { EnemyTypeId, SaveSnapshot, Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, SEARCH_SECONDS, SIM_DT, SIM_HZ, Simulation, gangerEntity } from "../src";
import { NPC_CRIT, fireShot } from "../src/systems/combat-system";
import type { SimContext } from "../src/world/context";
import { chestOf } from "../src/world/hitscan";
import { SEARCH_PERIOD, lookAround } from "../src/world/look-around";
import { besideHer } from "./corpse-scenes";
import { input, run, streetSim } from "./helpers";
import { DRY_DUSK, emptySquare } from "./stealth-scenes";

/*
 * Told of trouble but not where (another side's shot or hit), one looks around about the way it
 * faced, and keeps its eyes on her once it half sees her (G-2066, G-2024). It used to look about
 * north at its post, whatever it faced: turned to her, it turned away and never saw her.
 */

/** How far either side the sweep goes (rad), 80 degrees, and a step's share of it at the fastest. */
const SWEEP = 1.4;
const STEP = 0.06;
/** A lead nearer than this (m) is the spot itself. */
const SPOT = 0.3;
/** An alarm this much later (s) is as soon: a step or two of the sight, not a turn of the head. */
const AS_SOON = 0.1;
const SIDES = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] } as const;
type Side = keyof typeof SIDES;

const enemy = (sim: Simulation, id: number, at: Vec3, type: EnemyTypeId, yaw: number): Entity =>
  sim.world.add(gangerEntity(id, { key: `spot-${id}`, position: at, yaw }, null, 5000, sim.player()!.chunk ?? "", undefined, type));

/** The angle from `from` to `to`, -pi..pi. */
const turn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** The empty square and one of `type` `metres` to the `side` of her, turned `away` rad from her. */
const watched = (type: EnemyTypeId, side: Side, metres: number, away = 0) => {
  const sim = emptySquare(false, 1, 7, DRY_DUSK);
  const [x, z] = SIDES[side];
  const g = enemy(sim, 4201, besideHer(sim, x * metres, z * metres), type, Math.atan2(-x, -z) + away);
  // Out of the world: only its shots are heard.
  const shooter = enemy(sim, 4200, besideHer(sim, -4, 3), "tessen_guard", 0);
  sim.world.remove(shooter);
  return { sim, g, shooter };
};

/** A shot of `shooter`'s into the air. */
const fire = (sim: Simulation, shooter: Entity): void => {
  const ctx = (sim as unknown as { context(frame: unknown): SimContext }).context(input());
  fireShot(ctx, { shooter, origin: chestOf(shooter), dir: { x: 0, y: 1, z: 0 }, spread: 0, ...NPC_CRIT }, ctx.rng);
};

/** Seconds until `g` is after her, a shot heard every `every` steps (0: none; Infinity: the first only); null if not in `seconds`. */
const alarm = ({ sim, g, shooter }: ReturnType<typeof watched>, every: number, seconds: number, each = (): void => {}): number | null => {
  for (let i = 0; i < seconds * SIM_HZ; i++) {
    if (every > 0 && (i === 0 || i % every === 0)) fire(sim, shooter);
    sim.step();
    each();
    if (g.ai!.alerted) return (i + 1) / SIM_HZ;
  }
  return null;
};

describe("another side's shots, heard by one facing her (G-2024, G-2066)", () => {
  it.each(Object.keys(SIDES) as Side[])("from the %s: it fights her as soon as with no shot, after one and in a series", (side) => {
    for (const type of ["hebi_ganger", "kagami_cleaner"] as const) {
      const quiet = alarm(watched(type, side, 8), 0, 5)!;
      expect(quiet).toBeGreaterThan(1);
      for (const every of [Infinity, SIM_HZ, SIM_HZ / 4]) {
        const heard = alarm(watched(type, side, 8), every, 5);
        expect(heard, `${type}, a shot every ${every} steps`).not.toBeNull();
        expect(Math.abs(heard! - quiet)).toBeLessThanOrEqual(AS_SOON);
      }
    }
  });

  it.each(Object.keys(SIDES) as Side[])("from the %s: in Tessen's fight with her it joins as soon as with none", (side) => {
    const quiet = alarm(watched("hebi_ganger", side, 8), 0, 5)!;
    const { sim, g } = watched("hebi_ganger", side, 8);
    // Aside of the line between them, after her and firing.
    const [x, z] = SIDES[side];
    const guard = enemy(sim, 4202, besideHer(sim, x * 4 - z * 5, z * 4 + x * 5), "tessen_guard", 0);
    guard.ai!.alerted = true;
    let shots = 0;
    let searched = false;
    sim.bus.on("ShotFired", (s) => {
      if (s.shooterId === guard.id) shots++;
    });
    let at = 0;
    while (!g.ai!.alerted && at < 5 * SIM_HZ) {
      sim.player()!.health = { current: 1000, max: 1000 };
      sim.step();
      at++;
      searched ||= !g.ai!.alerted && (g.ai!.search ?? 0) > 0;
    }
    expect(shots).toBeGreaterThan(0);
    expect(searched).toBe(true);
    expect(at / SIM_HZ).toBeLessThanOrEqual(quiet + AS_SOON);
  });

  it("with its side to her, looking around it finds her; with its back to her it does not, however many shots it hears", () => {
    expect(alarm(watched("hebi_ganger", "east", 8, Math.PI / 2), 0, 8)).toBeNull();
    expect(alarm(watched("hebi_ganger", "east", 8, Math.PI / 2), Infinity, 8)).not.toBeNull();
    for (const every of [Infinity, SIM_HZ, SIM_HZ / 4 + 1]) {
      const scene = watched("hebi_ganger", "north", 8, Math.PI);
      const faced = scene.g.yaw;
      let [least, most] = [0, 0];
      expect(alarm(scene, every, 10, () => {
        least = Math.min(least, scene.g.yaw - faced);
        most = Math.max(most, scene.g.yaw - faced);
      })).toBeNull();
      // The whole sweep either side, about where it faced, and never round.
      for (const [reach, side] of [[most, 1], [least, -1]] as const) expect(Math.abs(reach - side * SWEEP), `every ${every}`).toBeLessThan(STEP);
    }
  });
});

describe("looking around on the spot (G-2066)", () => {
  /** One alone (she is 300 m off), looking around with `change` made to it; its facing each step until it is done. */
  const looks = (yaw: number, change: (g: Entity) => void = () => {}) => {
    const { sim, g } = watched("hebi_ganger", "north", 12);
    const her = sim.player()!;
    her.position = { ...her.position, x: her.position.x + 300 };
    g.yaw = g.prevYaw = yaw;
    lookAround(g);
    change(g);
    const yaws: number[] = [];
    while (g.ai!.lastKnown && yaws.length < 20 * SIM_HZ) {
      sim.step();
      if (g.ai!.lastKnown) yaws.push(turn(yaw, g.yaw));
    }
    return { yaws, seconds: yaws.length / SIM_HZ };
  };
  const extent = (yaws: readonly number[]): [number, number] => [Math.min(...yaws), Math.max(...yaws)];

  it("sweeps once each way in `SEARCH_PERIOD` seconds, smoothly, and ends as it faced", () => {
    const { yaws, seconds } = looks(2);
    expect(seconds).toBeCloseTo(6, 1);
    const at = (s: number) => yaws[Math.round(s * SIM_HZ) - 1]!;
    for (const [s, yaw] of [[SEARCH_PERIOD / 4, SWEEP], [SEARCH_PERIOD / 2, 0], [(3 * SEARCH_PERIOD) / 4, -SWEEP], [SEARCH_PERIOD, 0]] as const) expect(Math.abs(at(s) - yaw), `${s} s`).toBeLessThan(STEP);
    yaws.forEach((yaw, i) => expect(Math.abs(yaw - (yaws[i - 1] ?? 0))).toBeLessThan(STEP));
    expect(Math.abs(yaws.at(-1)!)).toBeLessThan(STEP);
  });

  it.each(["its post", "where it stands"] as const)("a lead within 0.3 m of %s tells no way to look; farther off it looks that way", (from) => {
    const lead = (metres: number) =>
      looks(-Math.PI / 2, (g) => {
        // It faces west. Off its post, the lead is east of the post, or of it and so of the post 10 m west.
        const spot = from === "its post" ? { ...g.position, z: g.position.z + 2 } : g.position;
        const home = from === "its post" ? spot : { ...g.position, x: g.position.x - 10 };
        Object.assign(g.ai!, { home, lastKnown: { ...spot, x: spot.x + metres } });
      }).yaws;
    const [least, most] = extent(lead(SPOT - 0.01));
    expect([Math.abs(least + SWEEP) < STEP, Math.abs(most - SWEEP) < STEP]).toEqual([true, true]);
    // Turned about (pi off) at some time: it looks east.
    expect(Math.max(...lead(SPOT + 0.01).map(Math.abs))).toBeGreaterThan(Math.PI - STEP);
  });

  it("losing her as it half sees her, it looks about where she was, for a whole sweep at least", () => {
    const { sim, g, shooter } = watched("hebi_ganger", "east", 8, 1.2);
    fire(sim, shooter);
    const toHer = g.yaw - 1.2;
    const eyed = () => (g.ai!.suspicion ?? 0) > 0.5;
    for (let i = 0; i < SEARCH_SECONDS * SIM_HZ && !eyed(); i++) sim.step();
    expect([eyed(), g.ai!.alerted]).toEqual([true, false]);
    expect(Math.abs(turn(toHer, g.yaw))).toBeLessThan(STEP);
    const her = sim.player()!;
    her.position = { ...her.position, x: her.position.x + 300 };
    const yaws: number[] = [];
    while (g.ai!.lastKnown && yaws.length < 20 * SIM_HZ) {
      sim.step();
      yaws.push(turn(toHer, g.yaw));
    }
    expect(yaws.length * SIM_DT).toBeGreaterThan(SEARCH_PERIOD - 0.1);
    const [least, most] = extent(yaws);
    expect([Math.abs(least + SWEEP) < 2 * STEP, Math.abs(most - SWEEP) < 2 * STEP]).toEqual([true, true]);
  });

  it("saved half way, it looks on as the one that was not", () => {
    const sim = streetSim({ seed: 7 });
    const her = sim.player()!;
    const far = [...sim.world.with("ai")].filter((e) => e.key && !e.ai.route && !e.schedule).sort((a, b) => Math.hypot(b.position.x - her.position.x, b.position.z - her.position.z) - Math.hypot(a.position.x - her.position.x, a.position.z - her.position.z))[0]!;
    lookAround(far);
    run(sim, 1.3 * SIM_HZ);
    expect(far.ai.search).toBeGreaterThan(0);
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot);
    const same = [...loaded.world.with("ai")].find((e) => e.key === far.key)!;
    for (let i = 0; i < 6 * SIM_HZ; i++) {
      sim.step();
      loaded.step();
      expect([same.yaw, same.ai.search, same.ai.lastKnown]).toEqual([far.yaw, far.ai.search, far.ai.lastKnown]);
    }
    expect(far.ai.lastKnown).toBeNull();
  });
});
