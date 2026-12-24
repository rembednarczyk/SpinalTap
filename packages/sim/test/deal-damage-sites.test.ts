import { describe, expect, it } from "vitest";
import { type Contract, type DomainState, QUICKHACKS, SHORT_CIRCUIT_DAMAGE, type Vec3, WEAPON_CATALOG } from "@seki/core";
import { EYE_HEIGHT, SIM_HZ, Simulation, TAKEDOWN_TIME, W3_CORE_BLIND_SPOT, W3_STATION_SPOTS, type Entity, gangerEntity, w3 } from "../src";
import { freshDowned } from "../src/world/bodies";
import { chestOf } from "../src/world/hitscan";
import { input, run, teleportPlayer } from "./helpers";
import { besideHer, gangerAt, plac, withBaton, withSmg } from "./corpse-scenes";
import { type Entry, type Marks, type Recorder, type Who, loadDice, recordHits } from "./deal-damage-log";
import { type Car, atTheWheel, press, roll, walker } from "./strike-helpers";
import { CROUCH, quietStreet, stallholder, takeDown, ticks, victim } from "./takedown-scenes";

/*
 * H3: what every kind of hit does, one row a place in the code that takes health. Each starts with
 * an earlier hit's marks on the target (`mark`: nobody's id, "pistol", "unknown") and is played by
 * the real systems; the row is everything reported and written, in order, as each event finds it.
 */

const CRIT = 0;
const NO_CRIT = 0.999999;
const FIRE = input({ fire: true, lookPitch: 0 });
const GUARD = input({ aim: true });
/** More than any one hit here takes. */
const TOUGH = 500;

const marks = (over: Partial<Marks>): Marks => ({ left: "some", killer: "her", style: null, cause: "shot", alerted: false, searching: false, wronged: false, ...over });
const dealt = (over: Partial<Extract<Entry, { on: "DamageDealt" }>>, m: Partial<Marks>): Entry => ({ on: "DamageDealt", by: "her", critical: false, zone: "torso", at: "chest", dir: "none", exact: true, worn: false, ...over, marks: marks(m) });
const crime = (name: string, at: Extract<Entry, { on: "crime" }>["at"], body: "it" | "nobody" = "nobody"): Entry => ({ on: "crime", crime: name, victim: "it", body, at });
const killed = (m: Partial<Marks>, by: Who = "her"): Entry => ({ on: "EntityKilled", by, marks: marks({ left: 0, ...m }) });
const told = (on: "AttackBlocked" | "ProjectileReflected" | "Staggered" | "Landed" | "BodyHidden" | "TakedownDone" | "step"): Entry => ({ on });

const hit = (r: Recorder) => () => r.count("DamageDealt") > 0;
const dead = (r: Recorder) => () => r.count("EntityKilled") > 0;

/** Kaito's shotgun in her hands. */
const withShotgun = (d: DomainState): DomainState => {
  const s = withSmg(d);
  return { ...s, inventory: { ...s.inventory, items: s.inventory.items.map((i) => (i.uid === "i9" ? { ...i, def: "raijin12" as const, loaded: 6 } : i)) } };
};

/** The baton and the reflex that sends bullets back. */
const withTsubame = (d: DomainState): DomainState => {
  const b = withBaton(d);
  return { ...b, character: { ...b.character, cyberware: { optics: "hitomi_optics_mk1", arms: "tsubame_reflex" } } };
};

const knockedOut = (sim: Simulation, g: Entity): void => {
  sim.world.addComponent(g, "unconscious", true);
  sim.world.addComponent(g, "downed", freshDowned(sim.player()!.position, false));
};

/** She aims at `g`'s chest and pulls the trigger until something lands. */
const shoot = (patch: (d: DomainState) => DomainState, dice: number, make: (sim: Simulation) => Entity): Recorder => {
  const sim = plac(patch);
  sim.step();
  const g = make(sim);
  const p = sim.player()!;
  const chest = chestOf(g);
  p.pitch = Math.atan2(p.position.y + EYE_HEIGHT - chest.y, Math.hypot(chest.x - p.position.x, chest.z - p.position.z));
  loadDice(sim, dice);
  const r = recordHits(sim, g);
  r.mark();
  r.go(hit(r), 60, FIRE);
  return r;
};

/** A ganger `away` m ahead of her with its back to her. */
const ganger = (sim: Simulation, away: number, hp = TOUGH): Entity => {
  const g = gangerAt(sim, 4100, besideHer(sim, 0, away), hp);
  g.yaw = g.prevYaw = 0;
  return g;
};

const strike = (change: (sim: Simulation, g: Entity) => void = () => {}): Recorder => {
  const sim = plac(withBaton);
  sim.step();
  const g = ganger(sim, 1.3);
  change(sim, g);
  loadDice(sim, CRIT);
  const r = recordHits(sim, g);
  r.mark();
  r.go(hit(r), 90, input({ fire: true }));
  return r;
};

/** She stands with a raised guard before an alerted enemy; what lands on her, or on it when she sends the bullet back. */
const guarded = (patch: (d: DomainState) => DomainState, type: "hebi_ganger" | "hebi_brawler", dice: number, back = false): Recorder => {
  const sim = plac(patch);
  run(sim, 30);
  const e = gangerEntity(4000, { key: "attacker", position: besideHer(sim, 0, type === "hebi_brawler" ? 1.5 : 7), yaw: Math.PI }, null, TOUGH, sim.player()!.chunk ?? "", undefined, type);
  e.ai!.alerted = true;
  sim.world.add(e);
  // Past the parry's window.
  run(sim, 10, GUARD);
  loadDice(sim, dice);
  // The bullet on its way back finds the shooter calm: whether the hit is violence and provokes it shows.
  if (back) sim.bus.on("ProjectileReflected", () => void (e.ai!.alerted = false));
  const r = recordHits(sim, back ? e : sim.player()!);
  r.mark();
  r.go(hit(r), 300, GUARD);
  return r;
};

const hack = (): Recorder => {
  const sim = plac();
  sim.step();
  const g = ganger(sim, 5);
  const me = sim.player()!;
  me.pitch = Math.atan2(me.position.y + EYE_HEIGHT - (g.position.y + 1.25), 5);
  const r = recordHits(sim, g);
  r.mark();
  sim.step(input({ scan: true, quickhack: 4, lookPitch: 0 }));
  r.go(hit(r), Math.ceil(QUICKHACKS.short_circuit.upload * SIM_HZ) + 2, input({ scan: true, lookPitch: 0 }));
  expect(r.amounts).toEqual([SHORT_CIRCUIT_DAMAGE]);
  return r;
};

const lethalTakedown = (): Recorder => {
  const sim = quietStreet();
  const g = victim(sim);
  const { current } = g.health!;
  const r = recordHits(sim, g);
  r.mark();
  sim.step(CROUCH);
  sim.enqueue({ type: "takedown", lethal: true });
  r.go(dead(r), ticks(TAKEDOWN_TIME) + 2, CROUCH);
  expect(r.amounts).toEqual([current]);
  return r;
};

const fall = (): Recorder => {
  const sim = plac();
  sim.step();
  const at = besideHer(sim, 6, 0);
  const g = gangerAt(sim, 4103, { ...at, y: at.y + 8 }, TOUGH);
  g.prevPosition = { ...g.position };
  const r = recordHits(sim, g);
  r.mark();
  r.go(hit(r), 3 * SIM_HZ);
  return r;
};

/** Her charge on W-3's S2 goes off at the next step; `who` stands by it. */
const blast = (who: (sim: Simulation, at: Vec3) => Entity): Recorder => {
  const sim = Simulation.create({ seed: 3 });
  teleportPlayer(sim, W3_CORE_BLIND_SPOT, 0);
  sim.step();
  sim.enqueue({ type: "accept-contract", kind: "sabotage" });
  sim.step();
  const holder = (sim as unknown as { holder: { domain: DomainState } }).holder;
  const loud: Contract = { ...sim.domain.contracts.active!, route: "loud", charges: ["S2"], fuseTick: sim.tick };
  holder.domain = { ...holder.domain, contracts: { ...holder.domain.contracts, active: loud } };
  const s2 = W3_STATION_SPOTS.S2;
  const r = recordHits(sim, who(sim, w3(s2.x, 0, s2.z + 0.4)));
  r.mark();
  r.go(hit(r), 1);
  return r;
};

/**
 * A car at 60 km/h into a walker any harm kills (the least is 15 of 100): thrown now, dead where it
 * stops. The marks go on again after the impact, whose own are not the death's; `foreign` leaves the
 * wheel to nobody, with her own earlier hit on the walker.
 */
const fatalStrike = (foreign: boolean): Recorder => {
  const { sim, car, ahead } = atTheWheel(5);
  const w = walker(sim, ahead(14), { health: { current: 10, max: 100 } });
  const r = recordHits(sim, w, car.id);
  let struck = false;
  sim.bus.on("VehicleRanOver", () => void (struck = true));
  if (foreign) sim.session.driving = null;
  roll(car, 60 / 3.6);
  r.go(() => struck, 240);
  r.mark(foreign ? { lastHitBy: sim.player()!.id } : {});
  r.go(dead(r), 600, foreign ? input() : press({ moveZ: -1 }));
  expect(r.amounts).toEqual([9, 1]);
  return r;
};

/** Her car rolling at `speed` m/s to someone `away` m ahead, until `done`. */
const drive = (seed: number, away: number, speed: number, over: (car: Car, at: Vec3) => Partial<Entity>, done: (r: Recorder) => () => boolean): Recorder => {
  const { sim, car, ahead } = atTheWheel(seed);
  const at = ahead(away);
  const r = recordHits(sim, walker(sim, at, over(car, at)), car.id);
  r.mark();
  roll(car, speed);
  r.go(done(r), 240);
  return r;
};

const stow = (): Recorder => {
  const sim = quietStreet();
  const g = victim(sim);
  takeDown(sim);
  sim.step();
  sim.enqueue({ type: "carry-body" });
  sim.step();
  const p = sim.player()!.position;
  const c = { x: p.x + 1.5, y: p.y + 0.45, z: p.z };
  sim.world.add({
    id: 4500,
    position: c,
    prevPosition: c,
    yaw: 0,
    prevYaw: 0,
    pitch: 0,
    chunk: sim.player()!.chunk ?? "",
    view: { kind: "block", size: { x: 1.4, y: 0.9, z: 0.7 }, material: "metal" },
    solid: { min: { x: c.x - 0.7, y: p.y, z: c.z - 0.35 }, max: { x: c.x + 0.7, y: p.y + 0.9, z: c.z + 0.35 } },
    hide: "freezer",
  });
  sim.step();
  const r = recordHits(sim, g);
  r.mark();
  sim.enqueue({ type: "drop-body" });
  r.go(dead(r), 1);
  return r;
};

const PELLETS = Array.from({ length: WEAPON_CATALOG.raijin12.pellets });
const smg = { style: "smg" } as const;
const lying = (car: Car, at: Vec3): Partial<Entity> => ({ yaw: car.yaw + Math.PI / 2, unconscious: true, downed: freshDowned(at, false), health: { current: 1, max: 100 } });

const ROWS: readonly (readonly [name: string, play: () => Recorder, expected: readonly Entry[]])[] = [
  ["her shot at one not fighting: an assault first, then it is provoked", () => shoot(withSmg, NO_CRIT, (s) => ganger(s, 3)), [crime("assault", "shot"), dealt({ at: "shot" }, { ...smg, alerted: true, wronged: true })]],
  [
    "her shot at one already fighting: no assault; a critical one says so",
    () =>
      shoot(withSmg, CRIT, (s) => {
        const g = ganger(s, 5);
        g.ai!.alerted = true;
        return g;
      }),
    [dealt({ at: "shot", critical: true }, { ...smg, alerted: true })],
  ],
  [
    "her shot at one knocked out: an assault, nobody provoked",
    () =>
      shoot(withSmg, CRIT, (s) => {
        const g = ganger(s, 3);
        knockedOut(s, g);
        return g;
      }),
    [crime("assault", "shot"), dealt({ at: "shot", critical: true }, { ...smg, wronged: true })],
  ],
  [
    "her shotgun at one with 1 health: every pellet is told, those into the dead too, one assault for all",
    () => shoot(withShotgun, NO_CRIT, (s) => ganger(s, 1.5, 1)),
    [
      crime("assault", "shot"),
      ...PELLETS.map(() => dealt({ at: "shot" }, { left: 0, style: "shotgun", alerted: true, wronged: true })),
      crime("murder", "feet", "it"),
      killed({ style: "shotgun", alerted: true, wronged: true }),
    ],
  ],
  [
    "her shotgun at one with no mind of its own and 1 health: an assault a pellet",
    () =>
      shoot(withShotgun, NO_CRIT, (s) => {
        const o = stallholder(s, 4000, besideHer(s, 0, 1.5));
        o.health = { current: 1, max: 60 };
        return o;
      }),
    [...PELLETS.flatMap(() => [crime("assault", "shot"), dealt({ at: "shot" }, { left: 0, style: "shotgun", wronged: true })]), crime("murder", "feet"), killed({ style: "shotgun", wronged: true })],
  ],
  [
    "a shot into her raised guard: blocked before it lands, her clothes worn, the style cleared",
    () => guarded(withBaton, "hebi_ganger", CRIT),
    [told("AttackBlocked"), dealt({ by: "other", critical: true, at: "shot", worn: true }, { killer: "other" })],
  ],
  [
    "a shot her difficulty makes nothing of: told all the same, by whom and of what",
    () => {
      const r = guarded((d) => ({ ...withBaton(d), difficulty: { ...d.difficulty, damageTaken: 0 } }), "hebi_ganger", CRIT);
      expect(r.amounts).toEqual([0]);
      return r;
    },
    [told("AttackBlocked"), dealt({ by: "other", critical: true, at: "shot", worn: true }, { killer: "other" })],
  ],
  ["her blow: an assault, provoked, then staggered", () => strike(), [crime("assault", "chest"), dealt({ critical: true }, { style: "melee", cause: "melee", alerted: true, wronged: true }), told("Staggered")]],
  ["her blow on one knocked out: an assault, nobody provoked", () => strike(knockedOut), [crime("assault", "chest"), dealt({ critical: true }, { style: "melee", cause: "melee", wronged: true }), told("Staggered")]],
  ["a blow on her raised guard: it lands before it is told as blocked, her clothes worn", () => guarded(withBaton, "hebi_brawler", NO_CRIT), [dealt({ by: "other", worn: true }, { killer: "other", cause: "melee" }), told("AttackBlocked")]],
  [
    "a bullet she sends back: hers, never critical, no style of hers",
    () => guarded(withTsubame, "hebi_ganger", CRIT, true),
    [told("ProjectileReflected"), crime("assault", "reflected"), dealt({ at: "reflected", zone: "head" }, { alerted: true, wronged: true })],
  ],
  ["her Short Circuit: an assault, not provoked, it looks around already", hack, [crime("assault", "chest"), dealt({}, { style: "quickhack", cause: "hack", searching: true, wronged: true })]],
  [
    "her lethal takedown: the assault after the harm, with the body's id",
    lethalTakedown,
    [
      dealt({}, { left: 0, style: "stealth", cause: "takedown" }),
      crime("assault", "feet", "it"),
      told("TakedownDone"),
      crime("murder", "feet", "it"),
      killed({ style: "stealth", cause: "takedown", wronged: true }),
    ],
  ],
  ["a fall: nobody's but its own", fall, [dealt({ by: "it", zone: "leg", at: "floor" }, { killer: "it", cause: "fall" }), told("Landed")]],
  [
    "her charge by a ganger not fighting: an assault first, then provoked, no style of hers (G-1966)",
    () => blast((s, at) => gangerAt(s, 4104, at, TOUGH)),
    [crime("assault", "chest"), dealt({}, { cause: "blast", alerted: true, wronged: true })],
  ],
  [
    "her charge by one already fighting: no assault",
    () =>
      blast((s, at) => {
        const g = gangerAt(s, 4104, at, TOUGH);
        g.ai!.alerted = true;
        return g;
      }),
    [dealt({}, { cause: "blast", alerted: true })],
  ],
  [
    "her charge by one knocked out: an assault, not provoked (G-1966)",
    () =>
      blast((s, at) => {
        const g = gangerAt(s, 4104, at, TOUGH);
        knockedOut(s, g);
        return g;
      }),
    [crime("assault", "chest"), dealt({}, { cause: "blast", wronged: true })],
  ],
  [
    "a charge nobody is left behind, by one hit before: his own, the earlier marks gone (G-1172)",
    () =>
      blast((s, at) => {
        const g = gangerAt(s, 4104, at, TOUGH);
        s.world.remove(s.player()!);
        return g;
      }),
    [dealt({ by: "it" }, { killer: "it", cause: "blast", alerted: true })],
  ],
  [
    "her charge by herself: her own, the earlier hit's marks gone (G-1172), her clothes worn (G-2025)",
    () =>
      blast((s, at) => {
        teleportPlayer(s, at);
        return s.player()!;
      }),
    [dealt({ worn: true }, { cause: "blast" })],
  ],
  ["her car, survived: a hit-and-run, no style of hers", () => drive(5, 9, 25 / 3.6, () => ({}), hit), [crime("hitAndRun", "feet"), dealt({ at: "feet", dir: "along" }, { cause: "struck", wronged: true })]],
  [
    "her car, fatal: the death is hers where the throw ends, whoever hit the thrown body meanwhile",
    () => fatalStrike(false),
    [
      crime("hitAndRun", "feet"),
      dealt({ at: "feet", dir: "along" }, { cause: "struck", wronged: true }),
      told("step"),
      told("Landed"),
      told("step"),
      dealt({ critical: true, at: "feet", dir: "along" }, { left: 0, cause: "struck", wronged: true }),
      crime("murder", "feet", "it"),
      killed({ cause: "struck", wronged: true }),
    ],
  ],
  [
    "a car with nobody at its wheel, fatal, on one she hit before: the car's, nothing of hers left (G-1964)",
    () => fatalStrike(true),
    [
      dealt({ by: "car", at: "feet", dir: "along" }, { killer: "car", cause: "struck" }),
      told("step"),
      told("Landed"),
      told("step"),
      dealt({ by: "car", critical: true, at: "feet", dir: "along" }, { left: 0, killer: "car", cause: "struck" }),
      killed({ killer: "car", cause: "struck" }, "car"),
    ],
  ],
  [
    "her wheel over one lying with 1 health: one harm of 1, the death's",
    () => {
      const r = drive(6, 9, 6, lying, dead);
      expect(r.amounts).toEqual([1]);
      return r;
    },
    [
      crime("hitAndRun", "feet", "it"),
      dealt({ critical: true, at: "feet", dir: "down" }, { left: 0, cause: "struck", wronged: true }),
      crime("murder", "feet", "it"),
      killed({ cause: "struck", wronged: true }),
    ],
  ],
  ["one knocked out and stowed: dead by her hand with no harm told", stow, [told("BodyHidden"), crime("murder", "feet"), killed({ cause: "stowed", wronged: true })]],
];

describe("what every kind of hit does, in order (H3)", () => {
  it.each(ROWS)("%s", (_, play, expected) => {
    expect(play().log).toEqual(expected);
  });
});
