import type { EnemyTypeId, SaveSnapshot, Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, SEARCH_SECONDS, SIM_DT, SIM_HZ, Simulation, gangerEntity } from "../src";
import { NPC_CRIT, fireShot } from "../src/systems/combat-system";
import type { SimContext } from "../src/world/context";
import { chestOf } from "../src/world/hitscan";
import { SEARCH_PERIOD, keepFacing, lookAround, sweepAnew } from "../src/world/look-around";
import { createGangerAiSystem } from "../src/systems/ai/ganger-ai-system";
import { giveLead } from "../src/systems/ai/ganger-perception";
import { stagger } from "../src/world/stagger";
import { besideHer } from "./corpse-scenes";
import { input, run, streetSim, teleportPlayer } from "./helpers";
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
/** Done looking, it faces as it did before, this near (rad, G-2069). */
const SAME = 0.001;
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

describe("done looking around, it faces as it did before (G-2069)", () => {
  const SLOW = input({ scan: true });
  /** One alone at its post, facing 2 rad, its watch taken off. */
  const alone = () => {
    const scene = watched("hebi_ganger", "north", 12);
    const her = scene.sim.player()!;
    her.position = { ...her.position, x: her.position.x + 300 };
    scene.g.yaw = scene.g.prevYaw = 2;
    // Of no chunk, or it would fall asleep with its chunk half a minute after she left.
    scene.g.chunk = undefined;
    return scene;
  };
  /** Steps it until it is done looking: how far it turned either way and the seconds. */
  const done = ({ sim, g }: ReturnType<typeof alone>, frame = (_: number) => input(), each = (_: number): void => {}) => {
    let [least, most, i] = [0, 0, 0];
    for (; g.ai!.lastKnown && i < 40 * SIM_HZ; i++) {
      each(i);
      sim.step(frame(i));
      least = Math.min(least, g.yaw - 2);
      most = Math.max(most, g.yaw - 2);
    }
    expect(g.ai!.lastKnown).toBeNull();
    return { least, most, seconds: i / SIM_HZ };
  };
  const whole = ({ least, most }: { least: number; most: number }): void => {
    expect(Math.abs(least + SWEEP)).toBeLessThan(STEP);
    expect(Math.abs(most - SWEEP)).toBeLessThan(STEP);
  };

  it("come to a lead at its post or told by a shot", () => {
    // A floor under one that keeps to its own (G-929), it looks at once, from where it stands.
    const below = (g: Entity) => {
      Object.assign(g.ai!, { keepsFloor: true });
      giveLead(g, { ...g.position, y: g.position.y - 4 });
    };
    for (const told of [(g: Entity) => giveLead(g, g.position), lookAround, below]) {
      const s = alone();
      told(s.g);
      whole(done(s));
      expect(Math.abs(s.g.yaw - 2)).toBeLessThan(SAME);
    }
  });

  it("after twenty searches on end, some in slowed time", () => {
    const { sim, g } = alone();
    // Its mind alone, step by step: the whole street for two minutes takes too long.
    const minds = createGangerAiSystem();
    const ctx = (frame: unknown) => (sim as unknown as { context(frame: unknown): SimContext }).context(frame);
    const [quick, slow] = [ctx(input()), ctx(SLOW)];
    for (let n = 0; n < 20; n++) {
      if (n % 2 === 0) giveLead(g, g.position);
      else lookAround(g);
      let most = 0;
      for (let i = 0; g.ai!.lastKnown && i < 20 * SIM_HZ; i++) {
        minds.run(i < 7 * n ? slow : quick);
        most = Math.max(most, g.yaw - 2);
      }
      expect(Math.abs(most - SWEEP)).toBeLessThan(STEP);
      expect(Math.abs(g.yaw - 2), `search ${n + 1}`).toBeLessThan(SAME);
    }
  });

  it("in slowed time, all along or for a part of it: the same sweep, longer", () => {
    const ends: number[] = [];
    for (const slow of [() => true, (i: number) => i % 100 < 37, (i: number) => i < 1]) {
      const s = alone();
      lookAround(s.g);
      const all = done(s, (i) => (slow(i) ? SLOW : input()));
      whole(all);
      expect(all.seconds).toBeGreaterThan(slow(1) ? 7 : 6);
      ends.push(s.g.yaw);
    }
    for (const yaw of ends) expect(Math.abs(yaw - 2), ends.join()).toBeLessThan(SAME);
  });

  it("told again and again as it looks, at any moment of the sweep", () => {
    const s = alone();
    lookAround(s.g);
    whole(done(s, undefined, (i) => {
      if (i % 47 === 0 && i < 8 * SIM_HZ) lookAround(s.g);
    }));
    expect(Math.abs(s.g.yaw - 2)).toBeLessThan(SAME);
  });

  it("staggered by a blow as it begins or half way: it looks on once it has its balance", () => {
    for (const at of [0, 1.1 * SIM_HZ, 5.9 * SIM_HZ]) {
      const s = alone();
      lookAround(s.g);
      const all = done(s, undefined, (i) => {
        if (i === Math.round(at)) stagger((s.sim as unknown as { context(frame: unknown): SimContext }).context(input()), s.g, 0.5, "hit");
      });
      whole(all);
      expect(all.seconds).toBeCloseTo(6.5, 1);
      expect(Math.abs(s.g.yaw - 2), `at step ${at}`).toBeLessThan(SAME);
    }
  });

  it("a guard on watch goes back to its watch", () => {
    const s = alone();
    s.g.ai = { ...s.g.ai!, watch: { yaw: -1, phase: 0 } };
    lookAround(s.g);
    done(s);
    for (let i = 0; i < SIM_HZ; i++) {
      s.sim.step();
      expect(Math.abs(turn(-1, s.g.yaw))).toBeLessThan(0.71);
    }
  });

  it("begun anew, it has the whole sweeps it had left, a started one whole", () => {
    const { g } = alone();
    for (const [left, anew] of [[0.01, 3], [1.4, 3], [2.99, 3], [3, 3], [3.01, 6], [4.4, 6], [6, 6], [8.9, 9]] as const) {
      g.ai!.search = left;
      sweepAnew(g);
      expect(g.ai!.search, `${left} s left`).toBe(anew);
    }
  });
});

describe("broken off as it looks around, it turns back in the end to where it faced (G-2079)", () => {
  /** One alone at its post, facing `yaw`, she 300 m off; `there` puts her back 8 m south of it. */
  const alone = (type: EnemyTypeId = "hebi_ganger", yaw = 2) => {
    const { sim, g } = watched(type, "north", 8);
    const her = sim.player()!;
    const at = { ...her.position };
    const away = (): void => {
      her.position = { ...at, x: at.x + 300 };
    };
    away();
    g.yaw = g.prevYaw = yaw;
    g.chunk = undefined;
    return { sim, g, away, there: (): void => void (her.position = { ...at }) };
  };
  const steps = (sim: Simulation, seconds: number, each = (): void => {}): void => {
    for (let i = 0; i < Math.round(seconds * SIM_HZ); i++) {
      sim.step();
      each();
    }
  };
  const friends = (sim: Simulation): void => {
    const ctx = (sim as unknown as { context(frame: unknown): SimContext }).context(input());
    ctx.state.domain = { ...ctx.state.domain, reputation: { ...ctx.state.domain.reputation, hebi: 100 } };
  };
  /** The most it turns in a step (rad). */
  const TURNED = 6 * SIM_DT;

  it.each([2, -2, 0, 3.1])("a friend facing %s rad that sees her looks for no one any more: it watches her, and turns back once she is gone", (yaw) => {
    for (const into of [0.3, 2, 5.99]) {
      const s = alone("hebi_ganger", yaw);
      friends(s.sim);
      lookAround(s.g);
      steps(s.sim, into);
      const faced = s.g.yaw;
      // She stands before it, whichever way the sweep has it: within its cone.
      const her = s.sim.player()!;
      her.position = { ...s.g.position, x: s.g.position.x + 6 * Math.sin(faced + 0.8), z: s.g.position.z + 6 * Math.cos(faced + 0.8) };
      s.sim.step();
      expect([s.g.ai!.sees, s.g.ai!.lastKnown, s.g.ai!.search], `${yaw} rad, ${into} s`).toEqual([true, null, 0]);
      steps(s.sim, 2);
      expect(Math.abs(turn(faced + 0.8, s.g.yaw))).toBeLessThan(0.01);
      s.away();
      let [before, most] = [s.g.yaw, 0];
      steps(s.sim, 1.5, () => {
        most = Math.max(most, Math.abs(s.g.yaw - before));
        before = s.g.yaw;
      });
      // As fast as it turns to anyone, and no faster.
      expect(most).toBeCloseTo(TURNED, 6);
      expect(Math.abs(turn(yaw, s.g.yaw))).toBeLessThan(SAME);
      expect([s.g.ai!.alerted, s.g.ai!.lost]).toEqual([false, 0]);
    }
  });

  it("a friend that sees her on its way to a lead keeps the lead: she gone, it goes there and looks around", () => {
    const s = alone();
    friends(s.sim);
    const lead = { ...s.g.position, x: s.g.position.x + 6 };
    giveLead(s.g, lead);
    steps(s.sim, 0.5);
    const her = s.sim.player()!;
    her.position = { ...s.g.position, x: s.g.position.x + 6, z: s.g.position.z + 2 };
    steps(s.sim, 0.5, () => expect([s.g.ai!.sees, s.g.ai!.lastKnown, s.g.ai!.search]).toEqual([true, lead, 0]));
    s.away();
    let nearest = Infinity;
    steps(s.sim, 6, () => {
      nearest = Math.min(nearest, Math.abs(lead.x - s.g.position.x));
    });
    expect(nearest).toBeLessThan(1.5);
    expect(s.g.ai!.lastKnown).toEqual(lead);
    expect(s.g.ai!.search).toBeGreaterThan(0);
  });

  it("one that half saw her, once or twice, and lost her", () => {
    const s = alone("kagami_cleaner", 2.4);
    lookAround(s.g);
    for (let n = 0; n < 2; n++) {
      steps(s.sim, 0.4);
      s.there();
      steps(s.sim, 1);
      expect(s.g.ai!.suspicion).toBeGreaterThan(0.2);
      expect(Math.abs(turn(Math.PI, s.g.yaw))).toBeLessThan(0.01);
      s.away();
    }
    steps(s.sim, 12);
    expect([s.g.ai!.lastKnown, s.g.ai!.alerted]).toEqual([null, false]);
    expect(Math.abs(turn(2.4, s.g.yaw))).toBeLessThan(SAME);
  });

  // Each sweep and moment its own test (the eight in one took up to 69% of the limit in CI).
  const below = (g: Entity): Vec3 => ({ ...g.position, y: g.position.y - 4 });
  it.each(([undefined, true] as const).flatMap((keepsFloor) => [0.4, 0.75, 2.25, 4].map((into) => ({ keepsFloor, into }))))("sent $into s into its sweep to look where it stands, it goes on with it, about where it faced (keeps its floor: $keepsFloor)", ({ keepsFloor, into }) => {
    const s = alone();
    Object.assign(s.g.ai!, { keepsFloor });
    lookAround(s.g);
    steps(s.sim, into);
    giveLead(s.g, keepsFloor ? below(s.g) : { ...s.g.position, x: s.g.position.x + SPOT - 0.01 });
    // The rest of the sweep it was in, and the whole search anew: no less and no more.
    const whole = SEARCH_SECONDS + SEARCH_PERIOD - (into % SEARCH_PERIOD);
    expect(s.g.ai!.search).toBeCloseTo(whole, 6);
    const [yaws, start] = [[s.g.yaw], s.sim.tick];
    while (s.g.ai!.lastKnown && yaws.length < 12 * SIM_HZ) {
      s.sim.step();
      yaws.push(s.g.yaw);
    }
    expect(Math.abs((s.sim.tick - start) * SIM_DT - whole), `${into} s`).toBeLessThan(1.5 * SIM_DT);
    yaws.forEach((yaw, i) => expect(Math.abs(yaw - (yaws[i - 1] ?? yaw))).toBeLessThan(STEP));
    expect(Math.abs(Math.max(...yaws) - 2 - SWEEP)).toBeLessThan(STEP);
    expect(Math.abs(Math.min(...yaws) - 2 + SWEEP)).toBeLessThan(STEP);
    expect(Math.abs(s.g.yaw - 2), `${into} s`).toBeLessThan(SAME);
  });

  it("sent off in the middle of its sweep, it looks there at once, and turns back at its post", () => {
    // 4 m away; just off the spot; and right below, a floor down, for one that keeps to no floor.
    for (const lead of [{ x: 4, y: 0 }, { x: SPOT + 0.01, y: 0 }, { x: 0, y: -4 }]) {
      const s = alone();
      lookAround(s.g);
      steps(s.sim, 0.75);
      giveLead(s.g, { ...s.g.position, x: s.g.position.x + lead.x, y: s.g.position.y + lead.y });
      expect(s.g.ai!.search).toBe(0);
      if (lead.x === 0) continue;
      steps(s.sim, 14);
      expect(s.g.ai!.lastKnown).toBeNull();
      expect(Math.abs(turn(2, s.g.yaw))).toBeLessThan(SAME);
    }
  });

  it("alarmed in the meantime, it forgets where it faced and counts the seconds without her from none", () => {
    const s = alone();
    friends(s.sim);
    lookAround(s.g);
    steps(s.sim, 0.75);
    s.g.yaw = Math.PI;
    s.there();
    s.sim.step();
    expect(s.g.ai!.lost).toBeLessThan(0);
    s.away();
    s.g.ai!.alerted = true;
    s.sim.step();
    expect(s.g.ai!.lost).toBeCloseTo(SIM_DT, 9);
  });

  it("one on its watch goes back to the watch, not to where it faced", () => {
    const s = alone();
    friends(s.sim);
    s.g.ai = { ...s.g.ai!, watch: { yaw: -1, phase: 0 } };
    lookAround(s.g);
    steps(s.sim, 0.75);
    s.g.yaw = Math.PI;
    s.there();
    s.sim.step();
    expect([s.g.ai.sees, s.g.ai.lastKnown, s.g.ai.lost]).toEqual([true, null, 0]);
    s.away();
    steps(s.sim, 1, () => expect(Math.abs(turn(-1, s.g.yaw))).toBeLessThan(0.71));
  });

  it("saved before it has turned back, it turns back as the one that was not", () => {
    const sim = streetSim({ seed: 7 });
    // Hebi's guard, she out of its sight, but near enough for it not to fall asleep with its chunk.
    const guard = (of: Simulation) => [...of.world.with("ai")].find((e) => e.key === "guard")!;
    const post = guard(sim).position;
    teleportPlayer(sim, { ...post, x: post.x - 40 });
    run(sim, SIM_HZ);
    const g = guard(sim);
    const faced = g.yaw;
    lookAround(g);
    run(sim, SIM_HZ / 2);
    // As the sight of her leaves it.
    keepFacing(g);
    Object.assign(g.ai, { lastKnown: null, search: 0 });
    g.yaw += 1;
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot);
    const same = guard(loaded);
    expect(same.ai.lost).toBe(g.ai.lost);
    expect(same.ai.lost).toBeLessThan(0);
    for (let i = 0; i < SIM_HZ; i++) {
      sim.step();
      loaded.step();
      expect(same.yaw).toBe(g.yaw);
    }
    expect(Math.abs(turn(faced, g.yaw))).toBeLessThan(SAME);
  });

  it("a search towards a lead has no sweep of its own to close: done, it stays as it looked last", () => {
    const s = alone();
    giveLead(s.g, { ...s.g.position, x: s.g.position.x + 1 });
    const yaws: number[] = [];
    while (s.g.ai!.lastKnown && yaws.length < 10 * SIM_HZ) {
      s.sim.step();
      yaws.push(s.g.yaw);
    }
    expect(yaws.length).toBeGreaterThan(5 * SIM_HZ);
    expect(yaws.at(-1)).toBe(yaws.at(-2));
  });
});
