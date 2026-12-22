import { describe, expect, it } from "vitest";
import { ENEMY_TYPES, type EnemyTypeId, INITIAL_PROGRESSION, type Vec3, npcBand, xpForLevel } from "@seki/core";
import { type Entity, SIM_HZ, Simulation, gangerEntity, stateHash } from "../src";
import { PAUSE_MIN, novice, sidestepProbes } from "../src/systems/ai/ganger-tactic";
import { toughen } from "../src/world/factory";
import { BYSTRZYCA_FENCE, barrierFloor, barrierSim, off, pieceAt } from "./fixtures/barrier-floor";
import { byKey, collect, metKaito, streetSim, teleportPlayer } from "./helpers";
import { setProfile } from "./difficulty-scenes";

/*
 * ADR-0089 stage 3: a gunner in its weapon's band steps aside round the player between its
 * bursts and pauses after each. In the band it goes 2 m or more aside in 5 s, stays in the band
 * and turns its way at most twice in 3 s; in every 4 s of its fire there is a gap of more than
 * 0.6 s. Its sidestep takes no way through a fence (the Bystrzyca's, `barrier-floor.ts`) nor
 * off the viaduct of Zamkowa (G-255). A game saved mid-sidestep or mid-pause goes on as the
 * unsaved one.
 */

const BANDED = (Object.keys(ENEMY_TYPES) as EnemyTypeId[]).filter((t) => npcBand(ENEMY_TYPES[t].weapon));
type Shot = { readonly shooterId: number };

/** The player standing (kept alive), an alerted `type` `d` m north of her, nobody else armed. */
const duel = (sim: Simulation, type: EnemyTypeId, d: number, from?: Vec3): Entity => {
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  const p = sim.player()!;
  const at = from ?? { ...p.position, z: p.position.z + d };
  const g = gangerEntity(90089, { key: "tactic", position: at, yaw: Math.PI }, null, 1e6, sim.streamer.chunkIdAt(at), undefined, type);
  g.ai!.alerted = true;
  sim.world.add(g);
  return g;
};

const step = (sim: Simulation): void => {
  const p = sim.player()!;
  p.health = { ...p.health!, current: p.health!.max };
  sim.step();
};

/** Its way round the player per step: + one way, - the other, 0 standing (m). */
const aside = (g: Entity, p: Entity, before: Vec3): number => {
  const dx = before.x - p.position.x;
  const dz = before.z - p.position.z;
  const d = Math.hypot(dx, dz) || 1;
  return ((g.position.x - before.x) * -dz + (g.position.z - before.z) * dx) / d;
};

describe("a gunner steps aside round the player in its band (ADR-0089 stage 3)", () => {
  for (const type of BANDED) {
    it(`${type}: 2 m aside in 5 s, in its band, at most two turns in 3 s`, () => {
      const band = npcBand(ENEMY_TYPES[type].weapon)!;
      const sim = streetSim({ seed: 3 });
      sim.step();
      const g = duel(sim, type, (band.min + band.max) / 2);
      const p = sim.player()!;
      let path = 0;
      const turns: number[] = [];
      let way = 0;
      for (let i = 0; i < 5 * SIM_HZ; i++) {
        const before = { ...g.position };
        step(sim);
        const a = aside(g, p, before);
        path += Math.abs(a);
        const d = Math.hypot(g.position.x - p.position.x, g.position.z - p.position.z);
        expect(d, `step ${i}`).toBeGreaterThanOrEqual(band.min - 0.5);
        expect(d, `step ${i}`).toBeLessThanOrEqual(band.max + 0.5);
        if (Math.abs(a) > 1e-3) {
          const now = Math.sign(a);
          if (way !== 0 && now !== way) turns.push(i);
          way = now;
        }
      }
      expect(path).toBeGreaterThanOrEqual(2);
      for (const t of turns) expect(turns.filter((u) => u >= t && u < t + 3 * SIM_HZ).length, `turns from step ${t}`).toBeLessThanOrEqual(2);
    });
  }

  it.each(["hebi_ganger", "tessen_guard", "hebi_lookout"] as const)("%s pauses: every 4 s of its fire has a gap of more than 0.6 s", (type) => {
    const band = npcBand(ENEMY_TYPES[type].weapon)!;
    const sim = streetSim({ seed: 5 });
    sim.step();
    const g = duel(sim, type, (band.min + band.max) / 2);
    const shots = collect<Shot>(sim, "ShotFired");
    const at: number[] = [];
    for (let i = 0; i < 16 * SIM_HZ; i++) {
      const n = shots.length;
      step(sim);
      if (shots.slice(n).some((s) => s.shooterId === g.id)) at.push(i / SIM_HZ);
    }
    expect(at.length).toBeGreaterThan(6);
    const first = at[0]!;
    const last = at[at.length - 1]!;
    for (let t = first; t + 4 <= last; t += 0.5) {
      const inside = [t, ...at.filter((s) => s > t && s < t + 4), t + 4];
      const gap = Math.max(...inside.slice(1).map((s, k) => s - inside[k]!));
      expect(gap, `window from ${t.toFixed(2)} s`).toBeGreaterThan(PAUSE_MIN);
    }
  });

  it("takes no way through the Bystrzyca's fence: with the way on one side shut it goes the other", () => {
    const fence = pieceAt(barrierFloor(BYSTRZYCA_FENCE), BYSTRZYCA_FENCE.x, BYSTRZYCA_FENCE.z).item;
    const { sim, chunks } = barrierSim(off(fence, -0.9), BYSTRZYCA_FENCE);
    const { item } = pieceAt(chunks, BYSTRZYCA_FENCE.x, BYSTRZYCA_FENCE.z);
    // The fence's normal is (cos yaw, -sin yaw); the player 11 m along it from the ganger, which stands 0.9 m off it.
    const along = { x: Math.sin(item.yaw), z: Math.cos(item.yaw) };
    const start = off(item, -0.9);
    const p = sim.player()!;
    teleportPlayer(sim, { x: start.x + along.x * 11, y: p.position.y, z: start.z + along.z * 11 });
    const g = duel(sim, "hebi_ganger", 0, { x: start.x, y: p.position.y, z: start.z });
    const side = (q: Vec3) => (q.x - item.x) * Math.cos(item.yaw) - (q.z - item.z) * Math.sin(item.yaw);
    let path = 0;
    for (let i = 0; i < 6 * SIM_HZ; i++) {
      const before = { ...g.position };
      step(sim);
      path += Math.abs(aside(g, p, before));
      expect(side(g.position), `step ${i}`).toBeLessThan(0);
    }
    expect(path).toBeGreaterThan(1);
  });

  it("keeps off the edge of Zamkowa's viaduct over the steps (G-255): its feet stay on the deck", () => {
    const sim = Simulation.create({ seed: 3 });
    const TOP = { x: 742, z: 163 };
    teleportPlayer(sim, { x: TOP.x - 10, y: 0, z: TOP.z });
    sim.step();
    const ground = sim.streamer.ground;
    const p = sim.player()!;
    p.position = { x: TOP.x - 10, y: ground.heightAt(TOP.x - 10, TOP.z), z: TOP.z };
    p.prevPosition = p.position;
    const at = { x: TOP.x, y: ground.heightAt(TOP.x, TOP.z), z: TOP.z };
    const g = duel(sim, "hebi_ganger", 0, at);
    let lowest = Infinity;
    for (let i = 0; i < 8 * SIM_HZ; i++) {
      step(sim);
      lowest = Math.min(lowest, g.position.y - ground.heightAt(g.position.x, g.position.z));
    }
    expect(lowest).toBeGreaterThan(-0.05);
  });
});

describe("the difficulty's pressure on a gunner (ADR-0089 stage 5)", () => {
  /** A Tessen guard alone in its band, 24 s: its shots and its sidesteps begun, under `npcPressure`. */
  const under = (npcPressure: number, seed: number) => {
    const sim = streetSim({ seed });
    sim.step();
    for (const o of [...sim.world.with("ai")]) sim.world.remove(o);
    setProfile(sim, { npcPressure });
    expect(sim.domain.difficulty.npcPressure).toBe(npcPressure);
    const g = duel(sim, "tessen_guard", 19);
    const shots = collect<Shot>(sim, "ShotFired");
    let strides = 0;
    let was = 0;
    for (let i = 0; i < 24 * SIM_HZ; i++) {
      step(sim);
      const now = g.ai?.tactic?.stride ?? 0;
      if (now > was) strides++;
      was = now;
    }
    return { shots: shots.filter((s) => s.shooterId === g.id).length, strides };
  };

  // Story, normal and hard on seeds 5-7, a test each (the file's tests run in order, a run is 1 s
  // here), summed over the seeds in the last: on a single seed the shots of two neighbours differ by
  // one on seeds 3, 4, 7 and 9 (2.12, seeds 2-9: 15-17, 17-19 and 18-21 shots; 8-9, 10-11 and
  // 12-14 sidesteps); summed over any three seeds of them by 3 shots and 4 sidesteps at least.
  const SEEDS = [5, 6, 7] as const;
  const PRESSURES = [0.6, 1, 1.5] as const;
  const total = PRESSURES.map(() => ({ runs: 0, shots: 0, strides: 0 }));
  PRESSURES.forEach((pressure, i) => {
    for (const seed of SEEDS) {
      it(`a Tessen guard under pressure ${pressure} (seed ${seed})`, () => {
        const r = under(pressure, seed);
        total[i] = { runs: total[i]!.runs + 1, shots: total[i]!.shots + r.shots, strides: total[i]!.strides + r.strides };
      });
    }
  });

  it("under more pressure it fires more (shorter pauses) and steps aside more often over the seeds; under less, the other way", () => {
    expect(total.map((t) => t.runs)).toEqual(PRESSURES.map(() => SEEDS.length));
    const [story, normal, hard] = total as [(typeof total)[0], (typeof total)[0], (typeof total)[0]];
    expect(story.shots).toBeLessThan(normal.shots);
    expect(normal.shots).toBeLessThan(hard.shots);
    expect(story.strides).toBeLessThan(normal.strides);
    expect(normal.strides).toBeLessThan(hard.strides);
  });
});

describe("a novice in the lower half of its band (ADR-0089 stage 5)", () => {
  /** A Hebi ganger on Krakowskie (band 1-8) graded for the player at `level`, 20 s in its band: its shots, sidesteps and novice. */
  const graded = (level: number, seed = 5) => {
    const sim = streetSim({ seed });
    sim.step();
    for (const o of [...sim.world.with("ai")]) sim.world.remove(o);
    const g = duel(sim, "hebi_ganger", 11);
    toughen(g, { npcHealth: 1, playerLevel: level, districtAt: (q) => sim.streamer.districtAt(q) });
    g.health = { current: 1e6, max: 1e6 };
    const shots = collect<Shot>(sim, "ShotFired");
    let strides = 0;
    let was = 0;
    for (let i = 0; i < 20 * SIM_HZ; i++) {
      step(sim);
      const now = g.ai?.tactic?.stride ?? 0;
      if (now > was) strides++;
      was = now;
    }
    return { level: g.enemy?.level, novice: novice(g), shots: shots.filter((s) => s.shooterId === g.id).length, strides };
  };

  // Seeds 5-7, a test each (the file's tests run in order), the shots summed over them in the last:
  // on seed 5 alone the novice fired 14 against 16, on seed 6 as many (30.11, the review of single seeds).
  const SEEDS = [5, 6, 7] as const;
  const pairs: { low: ReturnType<typeof graded>; high: ReturnType<typeof graded> }[] = [];
  for (const seed of SEEDS) {
    it(`a Hebi ganger at the bottom of Krakowskie's band holds its ground; at its top it steps aside (seed ${seed})`, () => {
      const low = graded(1, seed);
      const high = graded(8, seed);
      pairs.push({ low, high });
      expect([low.level, low.novice, high.level, high.novice]).toEqual([1, true, 8, false]);
      expect(low.strides).toBe(0);
      expect(high.strides).toBeGreaterThan(3);
    });
  }

  it("the novice at the bottom of the band pauses longer: fewer shots over the seeds than at its top", () => {
    expect(pairs).toHaveLength(SEEDS.length);
    const sum = (k: "low" | "high") => pairs.reduce((n, p) => n + p[k].shots, 0);
    expect(sum("low")).toBeLessThan(sum("high"));
  });

  it("Tessen and the elites have the whole set whatever their level", () => {
    const sim = streetSim({ seed: 5 });
    sim.step();
    for (const type of ["tessen_guard", "hebi_enforcer"] as const) {
      const g = duel(sim, type, 12);
      toughen(g, { npcHealth: 1, playerLevel: 1, districtAt: (q) => sim.streamer.districtAt(q) });
      expect(novice(g), type).toBe(false);
    }
  });
});

describe("a gunner's burst and sidestep in the save (ADR-0089 stage 3)", () => {
  /** The alley's guard alerted 11 m from the player, the street as it is, until `when` holds; then the same game and its load, 600 steps on. */
  const goesOn = (when: (g: Entity) => boolean) => {
    // The player at level 8, the top of Krakowskie's band: the guard is no novice (stage 5) and steps aside.
    const fresh = Simulation.create({ seed: 11 }).snapshot(null, "t", "");
    const progression = { ...INITIAL_PROGRESSION, level: 8, xp: xpForLevel(8) };
    // Past Kaito's first word: the courier by the guard joins the fight as he did before G-1120.
    const sim = metKaito(Simulation.fromSnapshot({ ...fresh, domain: { ...fresh.domain, progression } }));
    const guard = byKey(sim, "guard")!;
    expect(novice(guard)).toBe(false);
    teleportPlayer(sim, { x: guard.position.x, y: guard.position.y, z: guard.position.z - 11 });
    guard.ai!.alerted = true;
    let i = 0;
    for (; i < 20 * SIM_HZ && !when(guard); i++) step(sim);
    expect(when(guard), "the state was reached").toBe(true);
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))));
    expect(byKey(loaded, "guard")!.ai!.tactic).toEqual(guard.ai!.tactic);
    for (let k = 0; k < 600; k++) {
      step(sim);
      step(loaded);
    }
    expect(stateHash(loaded.snapshot(null, "t", ""))).toBe(stateHash(sim.snapshot(null, "t", "")));
  };

  it("saved mid-sidestep, the loaded game goes on as the saved one", () => goesOn((g) => (g.ai?.tactic?.stride ?? 0) > 0.5));

  it("saved mid-pause after a burst, the loaded game goes on as the saved one", () =>
    goesOn((g) => g.ai?.tactic !== undefined && g.ai.tactic.shots === g.ai.burst && (g.combatant?.cooldown ?? 0) > 1));
});

const host = globalThis as { console?: { info(s: string): void } };

describe("what the sidesteps cost a step (ADR-0089 stage 3, budget)", () => {
  /** `n` alerted Hebi gangers in a ring 11 m round the player on Krakowskie, 10 s of their fight. */
  const ring = (n: number) => {
    const sim = streetSim({ seed: 3 });
    sim.step();
    for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
    const p = sim.player()!;
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      const at = { x: p.position.x + Math.sin(a) * 11, y: p.position.y, z: p.position.z + Math.cos(a) * 11 };
      const g = gangerEntity(90100 + i, { key: `ring-${i}`, position: at, yaw: a + Math.PI }, null, 1e6, sim.streamer.chunkIdAt(at), undefined, "hebi_ganger");
      g.ai!.alerted = true;
      sim.world.add(g);
    }
    const per: number[] = [];
    for (let i = 0; i < 10 * SIM_HZ; i++) {
      const before = sidestepProbes(sim.world);
      step(sim);
      per.push(sidestepProbes(sim.world) - before);
    }
    return { most: Math.max(...per), mean: per.reduce((a, b) => a + b, 0) / per.length };
  };

  /**
   * A gunner picks a sidestep at most once in 1.5 s (the shortest sidestep and rest) and tries two
   * ways at most: that bounds the mean. Measured 17.11: at most 2 and 3 a step, 0.08 and 0.14 on
   * average; a step's most is held at twice that.
   */
  it.each([
    [10, 4],
    [18, 6],
  ])("%i gunners: at most %i ways tried a step, two each in 1.5 s on average", (n, most) => {
    const cost = ring(n);
    host.console?.info(`sidestep probes, ${n} gunners: most ${cost.most} a step, ${cost.mean.toFixed(2)} on average`);
    expect(cost.most).toBeLessThanOrEqual(most);
    expect(cost.mean).toBeLessThanOrEqual((2 * n) / (1.5 * SIM_HZ));
  });
});
