import { describe, expect, it } from "vitest";
import type { SaveSnapshot } from "@seki/core";
import { Simulation, gangerEntity, stateHash, w3 } from "../src";
import { coverPointOf } from "../src/content/cover-points";
import { W3_COVER_POINTS } from "../src/content/tessen-w3/cover";
import { COVER_DECISIONS, COVER_CANDIDATES, coverRays } from "../src/systems/ai/ganger-cover";
import { byKey, collect, streetSim } from "./helpers";
import { HER, cover, flat, hall, step, until } from "./fixtures/w3-cover-hall";

/*
 * ADR-0089 stage 7a: a Tessen gunner in W-3's hall fights the player on the production aisle from
 * a cover point behind belt L1: it walks to the point and crouches, stands up for a burst only
 * with an attack token, crouches again, and a game saved behind the cover or over it goes on as
 * the unsaved one. Headless, freeze + step, waiting on the game's state.
 */

type Shot = { readonly shooterId: number };

const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;
const hash = (sim: Simulation) => stateHash(sim.snapshot(null, "t", ""));

describe("a W-3 gunner fights from cover (ADR-0089 stage 7a)", () => {
  it("has its cover points on the hall's floor, low, behind the belts", () => {
    expect(W3_COVER_POINTS.length).toBe(8);
    for (const p of W3_COVER_POINTS) expect(coverPointOf(p.id)).toBe(p);
  });

  it("takes a point behind belt L1 and crouches there", () => {
    const { sim, g } = hall(7);
    until(sim, () => cover(g)?.phase === "hide" && (g.posture?.amount ?? 0) >= 1, 12);
    const p = coverPointOf(cover(g)!.point!)!;
    expect(p.id).toMatch(/^w3-l1-/);
    expect(flat(g.position, p.at)).toBeLessThan(0.5);
  });

  it("stands up over it and fires a burst only with an attack token, then crouches again", () => {
    const { sim, g } = hall(7);
    const shots = collect<Shot>(sim, "ShotFired");
    until(sim, () => cover(g)?.phase === "hide" && (g.posture?.amount ?? 0) >= 1, 12);
    const fired: { token: boolean; crouch: number; phase: string }[] = [];
    let seen = shots.length;
    until(
      sim,
      () => {
        for (; seen < shots.length; seen++) {
          if (shots[seen]!.shooterId !== g.id) continue;
          fired.push({ token: !!g.ai!.tactic!.token, crouch: g.posture!.amount, phase: cover(g)!.phase });
        }
        return fired.length > 0 && cover(g)?.phase === "hide" && (g.posture?.amount ?? 0) >= 1;
      },
      12,
    );
    expect(fired.length).toBeGreaterThan(0);
    for (const f of fired) {
      expect(f.token).toBe(true);
      expect(f.crouch).toBeLessThanOrEqual(0.3);
    }
    // Back behind the same point, the same cover.
    expect(cover(g)?.point).toMatch(/^w3-l1-/);
  });

  it("seeing her in its band from the bay, it takes the point as it fights, not only on its way", () => {
    const { sim, g } = hall(7);
    const at = w3(2518.5, 0, 409);
    g.position = { ...at };
    g.prevPosition = { ...at };
    step(sim);
    expect(g.ai!.sees, "it sees her from there").toBe(true);
    until(sim, () => cover(g)?.point !== undefined, 0.5);
    expect(cover(g)?.point).toBe("w3-l1-2520");
  });

  it("out of the fight behind its cover (it gave her up, or came to), it leaves the point and stands up", () => {
    const { sim, g } = hall(7);
    until(sim, () => cover(g)?.phase === "hide" && (g.posture?.amount ?? 0) >= 1, 12);
    g.ai!.alerted = false;
    g.ai!.suspicion = 0;
    step(sim);
    expect(cover(g)?.point).toBeUndefined();
    until(sim, () => (g.posture?.amount ?? 0) === 0, 0.5);
  });

  it("casts no more than its budget of shot lines a step", () => {
    const { sim, g } = hall(11);
    let most = 0;
    let before = coverRays(sim.world);
    until(
      sim,
      () => {
        const now = coverRays(sim.world);
        most = Math.max(most, now - before);
        before = now;
        return cover(g)?.phase === "hide";
      },
      12,
    );
    // It chose by its lines, and no step cast more than the budget.
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(COVER_DECISIONS * COVER_CANDIDATES * 2);
  });

  it.each(["hide", "peek"] as const)("saved in %s, a game loads and goes on as the unsaved one", (phase) => {
    const { sim, g } = hall(7);
    until(sim, () => cover(g)?.phase === "hide" && (g.posture?.amount ?? 0) >= 1, 12);
    until(sim, () => cover(g)?.phase === phase && (g.posture?.amount ?? 0) > 0.2 && (g.posture?.amount ?? 0) < 0.9 === (phase === "peek"), 12);
    sim.calmForSave();
    const loaded = Simulation.fromSnapshot(roundTrip(sim.snapshot(null, "mid", "")));
    const twin = byKey(loaded, g.key!)!;
    expect(cover(twin)).toEqual(cover(g));
    expect(twin.posture?.amount).toBe(g.posture?.amount);
    for (let i = 0; i < 600; i++) {
      step(sim);
      step(loaded);
    }
    expect(hash(loaded)).toBe(hash(sim));
  });
});

describe("no point for it, a W-3 gunner fights as in stage 4 (ADR-0089 stage 7a)", () => {
  // Corridor S at level 6 (w3-start-save-session): its gunners find no point, and a look made the
  // tactic and its draw before they fired, so the fights went another way (seeds 77 and 79).
  it("chasing her on the aisle, the points on their belts' other sides, it makes no tactic before it fires", () => {
    const { sim, wave, g } = hall(1);
    for (const e of wave) if (e !== g) sim.world.remove(e);
    const at = w3(HER.x - g.ai!.attackRange - 4, 0, 418);
    g.position = { ...at };
    g.prevPosition = { ...at };
    for (let i = 0; i < 30; i++) step(sim);
    expect(flat(g.position, HER)).toBeGreaterThan(g.ai!.attackRange);
    expect(W3_COVER_POINTS.some((p) => flat(p.at, g.position) < 15), "points in its reach").toBe(true);
    expect(g.ai!.tactic).toBeUndefined();
  });
});

describe("out of W-3 the fight is stage 4's (ADR-0089 stage 7a)", () => {
  it("a gunner chasing her on the street, no cover point in reach, makes no tactic before it fires", () => {
    const sim = streetSim({ seed: 3 });
    sim.step();
    for (const e of [...sim.world.with("ai")]) sim.world.remove(e);
    const p = sim.player()!;
    const at = { ...p.position, z: p.position.z + 30 };
    const g = gangerEntity(90_089, { key: "chaser", position: at, yaw: Math.PI }, null, 1e6, sim.streamer.chunkIdAt(at), undefined, "tessen_guard");
    g.ai!.alerted = true;
    sim.world.add(g);
    for (let i = 0; i < 30; i++) step(sim);
    expect(flat(g.position, p.position)).toBeGreaterThan(g.ai!.attackRange);
    expect(g.ai!.tactic).toBeUndefined();
  });
});
