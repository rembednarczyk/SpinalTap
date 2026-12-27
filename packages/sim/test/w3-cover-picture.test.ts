import { describe, expect, it } from "vitest";
import type { EntityId, RenderPort, SaveSnapshot, Transform } from "@seki/core";
import { ENTER_COVER_TIME, EXIT_COVER_TIME, type Entity, RenderSync, SIM_HZ, Simulation } from "../src";
import { coverPointOf } from "../src/content/cover-points";
import { COVER_CROUCH_TIME } from "../src/systems/ai/ganger-cover";
import { byKey } from "./helpers";
import { cover, hall, step, until } from "./fixtures/w3-cover-hall";

/*
 * ADR-0129 stage 2: the W-3 gunner of ADR-0089 stage 7a in its cover gets the `cover` component,
 * eased in over ENTER_COVER_TIME while it hides and out over EXIT_COVER_TIME as it stands up to
 * fire, and its figure goes to the renderer with `Transform.cover` (the clips of stage 1).
 * Headless, freeze + step, waiting on the game's state.
 */

const port = () => {
  const transforms = new Map<EntityId, Transform>();
  const calls: Record<string, unknown> = {
    spawn: (id: EntityId, _v: unknown, t: Transform) => transforms.set(id, t),
    updateTransform: (id: EntityId, t: Transform) => transforms.set(id, t),
  };
  // Everything else the sync sends (appearance, held items) is no matter here.
  const p = new Proxy(calls, { get: (o, k: string) => o[k] ?? (() => undefined) }) as unknown as RenderPort;
  return { p, transforms };
};
const hiding = (g: { ai?: { tactic?: { cover?: { phase: string } } } }) => g.ai?.tactic?.cover?.phase === "hide";
const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;

/**
 * Loaded `into` steps (and the load's step) on its way into its cover, staggered then if `stagger`,
 * each load stepped on beside the gunner for `seconds` while it hides, its cover as far in. The
 * loads share one way in, the hall's walk to the point being the cost (G-1521): a save calms only the
 * others (`calmForSave`), the gunner going in as it would with a save of its own.
 */
const loadedOnItsWayIn = (intos: readonly number[], stagger: number, seconds: number) => {
  const { sim, g } = hall(7);
  until(sim, () => hiding(g), 12);
  const loads: { into: number; loaded: Simulation; twin: Entity; on: number }[] = [];
  const on = (l: { on: number }) => l.on < seconds * SIM_HZ;
  const next = () => {
    // Out of its hide a load is done, as its own way in would have stopped there.
    for (const l of loads) if (!hiding(g)) l.on = seconds * SIM_HZ;
    const along = loads.filter(on);
    step(sim);
    for (const l of along) {
      step(l.loaded);
      l.on++;
      expect(l.twin.cover?.t ?? 0, `${l.into} steps in, ${l.on} on`).toBeCloseTo(g.cover?.t ?? 0, 6);
    }
  };
  let steps = 0;
  for (const into of intos) {
    for (; steps < into; steps++) next();
    if (stagger) g.melee!.stagger = stagger;
    next();
    steps++;
    // Still on its way after the load's step: its crouch more than a step short of full.
    expect(cover(g)!.crouch, `${into} steps in`).toBeLessThan(1 - 1 / (COVER_CROUCH_TIME * SIM_HZ));
    sim.calmForSave();
    const loaded = Simulation.fromSnapshot(roundTrip(sim.snapshot(null, "mid", "")));
    loads.push({ into, loaded, twin: byKey(loaded, g.key!)!, on: 0 });
  }
  while (hiding(g) && loads.some(on)) next();
};

describe("a W-3 gunner's cover in the picture (ADR-0129 stage 2)", () => {
  it("has none on its way to the point, and goes in over ENTER_COVER_TIME as it hides there", () => {
    const { sim, g } = hall(7);
    until(sim, () => cover(g)?.phase === "go", 12);
    expect(g.cover).toBeUndefined();
    until(sim, () => hiding(g), 12);
    const p = coverPointOf(cover(g)!.point!)!;
    expect(g.cover).toMatchObject({ pointId: p.id, normal: p.facing, low: true });
    const steps = until(sim, () => !hiding(g) || g.cover!.t >= 1, 2);
    expect(hiding(g), "still hiding when in").toBe(true);
    expect(Math.abs(steps - ENTER_COVER_TIME * SIM_HZ)).toBeLessThanOrEqual(1);
  });

  it("stands up to fire over EXIT_COVER_TIME and goes in again behind it", () => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    until(sim, () => cover(g)?.phase === "peek", 12);
    const seen: number[] = [];
    until(sim, () => cover(g)?.phase !== "peek" || (seen.push(g.cover?.t ?? 0), false), 12);
    // Out step by step at the way out's pace, down to none; then back in behind the same point.
    const fall = 1 / (EXIT_COVER_TIME * SIM_HZ);
    for (let i = 1; i < seen.length; i++) expect(seen[i]!).toBeCloseTo(Math.max(0, seen[i - 1]! - fall), 6);
    expect(seen.at(-1)).toBe(0);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
  });

  it("goes to the renderer as Transform.cover, and goes when the gunner leaves its point", () => {
    const { sim, g } = hall(7);
    const { p, transforms } = port();
    const sync = new RenderSync(p);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    sync.sync(sim.world, 1);
    expect(transforms.get(g.id)?.cover).toEqual({ amount: 1, lateral: 0, low: true });
    g.ai!.alerted = false;
    g.ai!.suspicion = 0;
    until(sim, () => g.cover === undefined, EXIT_COVER_TIME + 0.1);
    sync.sync(sim.world, 1);
    expect(transforms.get(g.id)?.cover).toBeUndefined();
  });

  it("its weapon comes up in the picture as it stands up for a burst, up by the step it may fire, and not before (G-2120)", () => {
    const { sim, g } = hall(7);
    const { p, transforms } = port();
    const sync = new RenderSync(p);
    const seen = (alpha = 1) => (sync.sync(sim.world, alpha), transforms.get(g.id)!);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    expect(seen().aim).toBe(0);
    until(sim, () => cover(g)?.phase === "peek", 12);
    const rise: { crouch: number; aim: number }[] = [];
    until(sim, () => (rise.push({ crouch: seen().crouch!, aim: seen().aim! }), cover(g)?.phase !== "peek" || g.posture!.amount <= 0), 2);
    expect(cover(g)!.phase).toBe("peek");
    // Up with the crouch, all of it where the crouch lets it fire (0.3) and none of it a step before that.
    for (const { crouch, aim } of rise) {
      if (crouch <= 0.3) expect(aim, `at ${crouch}`).toBe(1);
      else expect(aim, `at ${crouch}`).toBeCloseTo((1 - crouch) / 0.7, 6);
    }
    expect(rise.filter((r) => r.crouch > 0.3 && r.crouch < 1).length).toBeGreaterThan(8);
    expect(rise.filter((r) => r.crouch > 0 && r.crouch <= 0.3).length).toBeGreaterThan(2);
    // Between two steps as between them.
    until(sim, () => hiding(g) && g.posture!.amount >= 1, 12);
    until(sim, () => g.posture!.amount < 0.7, 12);
    expect(seen(0.5).aim).toBeCloseTo((1 - (g.posture!.prevAmount + g.posture!.amount) / 2) / 0.7, 6);
    until(sim, () => hiding(g), 12);
    expect(seen().aim).toBe(0);
  });

  it("dead behind its cover, it has none", () => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    g.health = { ...g.health!, current: 0 };
    step(sim);
    expect(g.cover).toBeUndefined();
  });

  it("held in a grab behind its cover, it has none at once (G-1480)", () => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    sim.session.takedown = { target: g.id, phase: "grab", left: 10, lethal: null, finish: 1, health: sim.player()!.health!.current };
    step(sim);
    expect(g.cover).toBeUndefined();
  });

  it("knocked out behind its cover, it has none at once, no way out played (G-1480)", () => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    g.unconscious = true;
    step(sim);
    expect(g.cover).toBeUndefined();
  });

  it("loaded behind its cover, it is drawn in it, not on its way in again", () => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1 && (g.posture?.amount ?? 0) >= 1, 12);
    sim.calmForSave();
    const loaded = Simulation.fromSnapshot(roundTrip(sim.snapshot(null, "mid", "")));
    const twin = byKey(loaded, g.key!)!;
    step(loaded);
    expect(twin.cover).toMatchObject({ pointId: cover(g)!.point, t: 1 });
  });

  it("loaded on its way in, it goes on in as it would have, staggered too (G-1497)", () => {
    // Its cover goes in from none as its crouch does (in 18 steps, the cover in 30): loaded while
    // the crouch is on its way it is where it was. Once crouched its crouch no longer tells (steps 18 to 30).
    loadedOnItsWayIn([1, 6, 12, 15], 0, 0.5);
    loadedOnItsWayIn([5], 1.5, 2);
  });

  it("loaded standing up for a burst, it goes on out of its cover as it would have (G-1481)", () => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    until(sim, () => cover(g)?.phase === "peek", 12);
    // Saved part way up (its crouch and its cover on their way down), then stood up with the cover
    // gone. Stood up for its last 5 steps out (from 18 to 23) its crouch does not tell how far out it is.
    let up = 0;
    for (const into of [1, 8, 15, 24]) {
      for (; up < into; up++) step(sim);
      expect(cover(g)?.phase, `in its peek, ${into} steps up`).toBe("peek");
      sim.calmForSave();
      const loaded = Simulation.fromSnapshot(roundTrip(sim.snapshot(null, "mid", "")));
      const twin = byKey(loaded, g.key!)!;
      for (let i = 0; i < 2; i++, up++) {
        step(sim);
        step(loaded);
        expect(cover(twin)?.phase).toBe(cover(g)?.phase);
        expect(twin.cover?.pointId).toBe(g.cover?.pointId);
        expect(twin.cover?.t ?? 0, `${into} steps up, ${i + 1} on`).toBeCloseTo(g.cover?.t ?? 0, 6);
      }
    }
  });
});

describe("a W-3 gunner off its feet as it stands up for a burst (G-1481)", () => {
  /** In its peek part way out of its cover, then `stop` keeps it from thinking: its crouch stays where it was. */
  const offItsFeet = (stop: (g: Entity, sim: Simulation) => void, seconds: number) => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    until(sim, () => cover(g)?.phase === "peek", 12);
    step(sim);
    step(sim);
    expect(g.cover?.t ?? 0).toBeGreaterThan(0);
    stop(g, sim);
    // Its cover only goes down from there, to none, and does not come back while it stands up.
    let last = g.cover?.t ?? 0;
    for (let i = 0; i < seconds * SIM_HZ && cover(g)?.phase === "peek"; i++) {
      step(sim);
      const t = g.cover?.t ?? 0;
      expect(t, `${i + 1} steps on`).toBeLessThanOrEqual(last);
      last = t;
    }
  };

  it("staggered, its cover does not come and go", () => {
    offItsFeet((g) => {
      expect(g.melee).toBeDefined();
      g.melee!.stagger = 1.5;
    }, 3);
  });

  it("getting up from the floor, its cover does not come back", () => {
    offItsFeet((g, sim) => sim.world.addComponent(g, "rising", 0.5), 2);
  });

  it("loaded getting up from the floor, its cover does not come back either", () => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    until(sim, () => cover(g)?.phase === "peek", 12);
    sim.world.addComponent(g, "rising", 0.5);
    step(sim);
    sim.calmForSave();
    const loaded = Simulation.fromSnapshot(roundTrip(sim.snapshot(null, "mid", "")));
    const twin = byKey(loaded, g.key!)!;
    expect(twin.rising).toBeDefined();
    for (let i = 0; i < SIM_HZ && cover(g)?.phase === "peek"; i++) {
      step(sim);
      step(loaded);
      expect(twin.cover?.t ?? 0, `${i + 1} steps on`).toBe(g.cover?.t ?? 0);
    }
    expect(twin.rising).toBeUndefined();
  });
});

describe("a W-3 gunner up from the floor on its way into cover (G-1497)", () => {
  it("loaded as it crouches again, its cover goes on in as it would have", () => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g), 12);
    for (let i = 0; i < 5; i++) step(sim);
    sim.world.addComponent(g, "rising", 0.5);
    until(sim, () => g.rising === undefined, 1);
    step(sim);
    step(sim);
    expect(g.cover?.t ?? 0, "its cover back with its crouch").toBeGreaterThan(0);
    sim.calmForSave();
    const loaded = Simulation.fromSnapshot(roundTrip(sim.snapshot(null, "mid", "")));
    const twin = byKey(loaded, g.key!)!;
    for (let i = 0; i < SIM_HZ / 4 && hiding(g); i++) {
      step(sim);
      step(loaded);
      expect(twin.cover?.t ?? 0, `${i + 1} steps on`).toBeCloseTo(g.cover?.t ?? 0, 6);
    }
  });
});

describe("a W-3 gunner staggered behind its cover (G-1498)", () => {
  /** Staggered once `at` holds: its crouch and its cover stand together for the whole stagger, the cover there all along. */
  const staggered = (at: (g: Entity) => boolean) => {
    const { sim, g } = hall(7);
    until(sim, () => at(g), 12);
    g.melee!.stagger = 1.5;
    const crouch = cover(g)!.crouch;
    const t = g.cover!.t;
    let steps = 0;
    for (; g.melee!.stagger > 0; steps++) {
      step(sim);
      expect(cover(g)?.crouch, `its crouch, ${steps + 1} steps on`).toBe(crouch);
      expect(g.cover?.t, `its cover, ${steps + 1} steps on`).toBe(t);
    }
    expect(steps).toBeGreaterThan(SIM_HZ);
    return { sim, g };
  };

  it("standing up for a burst, it stays as far out as its crouch, and goes on out with it after", () => {
    const { sim, g } = staggered((g) => cover(g)?.phase === "peek" && (cover(g)?.crouch ?? 1) < 0.9);
    // Back on its feet its cover goes on out with its crouch, a step ahead of it as before the stagger.
    const ahead = 1 / (EXIT_COVER_TIME * SIM_HZ);
    for (let i = 0; i < SIM_HZ && cover(g)?.phase === "peek" && cover(g)!.crouch > 0; i++) {
      expect(g.cover?.t ?? 0, `${i} steps after`).toBeCloseTo(1 - ((1 - cover(g)!.crouch) * COVER_CROUCH_TIME) / EXIT_COVER_TIME - ahead, 6);
      step(sim);
    }
  });

  it("on its way in, its cover does not go on in while its crouch stands", () => {
    staggered((g) => hiding(g) && (g.cover?.t ?? 0) > 0.2 && g.cover!.t < 0.5);
  });

  it("loaded staggered standing up for a burst, it is drawn as it was", () => {
    const { sim, g } = hall(7);
    until(sim, () => hiding(g) && (g.cover?.t ?? 0) >= 1, 12);
    until(sim, () => cover(g)?.phase === "peek", 12);
    step(sim);
    step(sim);
    g.melee!.stagger = 1.5;
    step(sim);
    sim.calmForSave();
    const loaded = Simulation.fromSnapshot(roundTrip(sim.snapshot(null, "mid", "")));
    const twin = byKey(loaded, g.key!)!;
    for (let i = 0; i < 2 * SIM_HZ; i++) {
      step(sim);
      step(loaded);
      expect(twin.cover === undefined, `${i + 1} steps on`).toBe(g.cover === undefined);
      expect(twin.cover?.t ?? 0, `${i + 1} steps on`).toBeCloseTo(g.cover?.t ?? 0, 6);
    }
  });
});
