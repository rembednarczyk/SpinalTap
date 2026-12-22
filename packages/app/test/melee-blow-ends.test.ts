import { type Entity, SIM_DT, gangerEntity } from "@seki/sim";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { stagger } from "../../sim/src/systems/melee-system";
import { closeTalk, openTalk } from "../../sim/src/world/focus";
import { type MeleeGame, closeRenderer, game, openRenderer, playEffect, ticks, viewSwing } from "./melee-stage";

/*
 * What ends a blow in the simulation ends its picture in the same step (ADR-0125 4b2a), in the figure and in her view:
 * one row for each cause, named as in `melee-system` (its conditions for `toIdle`, `stagger`) and `takedown-system`
 * (`hold`). A new cause there needs a row here; the picture needs nothing, it follows `Transform.moves.blow`.
 */

beforeAll(openRenderer);
afterAll(closeRenderer);

type Ctx = Parameters<typeof stagger>[0];
type Struck = NonNullable<Entity["struck"]>;
type Cut = (g: MeleeGame, e: Entity) => void;

const up = (e: Entity) => ({ from: { ...e.position }, to: { ...e.position, y: e.position.y + 1 }, duration: 1, t: 0 });
/** A ladder where she stands: its key. */
const ladder = (g: MeleeGame, { position: { x, y, z } }: Entity): string => {
  g.sim.world.add({ id: 4001, position: { x, y, z }, prevPosition: { x, y, z }, yaw: 0, prevYaw: 0, pitch: 0, ladder: { key: "here", x, z, yaw: 0, bottom: y - 2, top: y + 5, exit: { x, y: y + 5, z } } });
  return "here";
};
const holding = (g: MeleeGame, target: number): void => {
  g.sim.session.takedown = { target, phase: "grab", left: 5, lethal: null, finish: 1, health: g.p.health!.current };
};

const HERS: readonly (readonly [string, Cut])[] = [
  ["a conversation or a shop opens", (g) => openTalk(g.sim.session)],
  ["the game is over", (g) => void (g.sim.session.gameOver = true)],
  ["the weapon is put away", (g) => g.step(1, { toggleWeapon: true })],
  ["a gun comes into her hands", (g) => g.step(1, { weaponSlot: 2 })],
  ["she dies", (_, p) => void (p.health = { current: 0, max: 100 })],
  ["she takes a ladder", (g, p) => void (p.climb = { ladder: ladder(g, p), speed: 0 })],
  ["she pulls herself up a ledge", (_, p) => void (p.mantle = up(p))],
  ["she takes somebody down", (g) => holding(g, thug(g, 1.2).id)],
  ["a car throws her", (_, p) => void (p.struck = { t: 2 } as unknown as Struck)],
  ["a blow staggers her", (g, p) => stagger({ bus: g.sim.bus } as unknown as Ctx, p, 0.3, "hit")],
  ["her blow is parried", (g, p) => stagger({ bus: g.sim.bus } as unknown as Ctx, p, 0.8, "parry")],
];
const THEIRS: readonly (readonly [string, Cut])[] = [
  ["he dies", (_, e) => void (e.health = { current: 0, max: 100 })],
  ["he is knocked out", (_, e) => void (e.unconscious = true)],
  ["he gets up from a knockout", (_, e) => void (e.rising = 2)],
  ["a car throws him", (_, e) => void (e.struck = { t: 2 } as unknown as Struck)],
  ["she takes him down", (g, e) => holding(g, e.id)],
  ["his weapon is put away", (_, e) => void (e.combatant!.holstered = true)],
  ["a blow staggers him", (g, e) => stagger({ bus: g.sim.bus } as unknown as Ctx, e, 0.3, "hit")],
];

/** A thug `dz` ahead of her, facing her. */
const thug = (g: MeleeGame, dz: number): Entity => {
  const at = { x: g.p.position.x, y: g.p.position.y, z: g.p.position.z + dz };
  return g.sim.world.add(gangerEntity(4000, { key: "brawl", position: at, yaw: Math.PI }, null, 10_000, g.p.chunk ?? "", undefined, "hebi_thug"));
};

/** Her kick on the run, 0.95 s long, `into` it (s). */
const kicking = (into: number): MeleeGame => {
  const g = game();
  const sprint = { sprint: true, moveZ: 1 };
  g.step(20, sprint);
  g.step(1, { ...sprint, fire: true });
  g.step(ticks(into));
  expect(g.p.melee!.move).toBe("kick");
  return g;
};
const drawn = (g: MeleeGame, e: Entity) => (e.player ? [g.rig(e.id)?.swing ?? null, viewSwing()] : [g.rig(e.id)?.swing ?? null]);

/** Cuts the blow of `e` under way: gone in the picture in the step it goes in the simulation. */
const ends = (g: MeleeGame, e: Entity, cut: Cut): void => {
  for (const swing of drawn(g, e)) expect(swing).not.toBeNull();
  cut(g, e);
  if (e.melee!.phase !== "idle" || drawn(g, e).some((s) => s !== null)) g.step(1);
  expect(e.melee!.phase).toBe("idle");
  for (const swing of drawn(g, e)) expect(swing).toBeNull();
};
const over = (g: MeleeGame): void => {
  g.sim.session.takedown = null;
  g.sim.session.gameOver = false;
  closeTalk(g.sim.session);
  g.end();
};

describe("what ends a blow in the simulation ends its picture (ADR-0125 4b2a)", () => {
  it.each(HERS)("hers, winding up and recovering: %s", (_, cut) => {
    for (const into of [0.15, 0.5]) {
      const g = kicking(into);
      ends(g, g.p, cut);
      over(g);
    }
  });

  it.each(THEIRS)("a thug's: %s", (_, cut) => {
    const g = game();
    g.step(20, { aim: true });
    const e = thug(g, 1);
    e.ai!.alerted = true;
    e.combatant!.cooldown = 1;
    g.step(3, { aim: true });
    e.combatant!.cooldown = 0;
    for (let i = 0; i < 120 && e.melee!.phase !== "windup"; i++) g.step(1, { aim: true });
    g.step(5, { aim: true });
    ends(g, e, cut);
    over(g);
  });

  it("the stagger's own effect ends hers at once, before the next step says so; another's leaves it", () => {
    const g = kicking(0.15);
    const e = thug(g, 3);
    playEffect({ kind: "stagger", entityId: e.id, duration: 0.3 });
    for (const swing of drawn(g, g.p)) expect(swing).not.toBeNull();
    playEffect({ kind: "stagger", entityId: g.p.id, duration: 0.3 });
    for (const swing of drawn(g, g.p)) expect(swing).toBeNull();
    over(g);
  });

  it("nothing ending it, the picture plays as long as the blow, to a step", () => {
    const g = kicking(0);
    let [blow, picture] = [0, 0];
    for (; blow < 120 && g.p.melee!.phase !== "idle"; blow++) {
      if (drawn(g, g.p).every((s) => s !== null)) picture++;
      g.step(1);
    }
    expect(blow * SIM_DT).toBeGreaterThan(0.9);
    expect(blow - picture).toBeLessThanOrEqual(1);
    for (const swing of drawn(g, g.p)) expect(swing).toBeNull();
    over(g);
  });
});
