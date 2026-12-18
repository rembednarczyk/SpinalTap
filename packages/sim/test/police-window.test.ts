import { type DomainEvents, type DomainState, EMPTY_INPUT, type HeatState, type InputFrame, NO_HEAT, type SaveSnapshot, type Vec3, hm, npcWeapon } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, NPC_CRIT, SIM_HZ, Simulation, fireShot, gangerEntity, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { patrolBeats } from "../src/world/police-patrol";
import { lanePose } from "../src/world/traffic";
import { FIRED_FLAG } from "../src/world/police-chase";
import type { SimContext } from "../src/world/context";
import { placeEntity } from "../src/world/vehicle/world-car";
import type { CarState } from "../src/world/vehicle/state";
import { report } from "../src/systems/crime-report";
import { holdsToken, takeWindowToken, windowFlag, windowTokens } from "../src/systems/ai/ganger-tokens";
import { windowOf } from "../src/systems/ai/window-gunner";
import { FLOOR, floorAt } from "./fixtures/determinism-floor";
import { carAt, teleportPlayer } from "./helpers";

/*
 * Shots from the window of Tessen's patrol car (ADR-0116 stage 6c2), on Grafa on the Nabrzeże (seed 3, 10:00, traffic
 * and crowd off, as `police-pursuit`): she at the wheel of a sedan 150 m along its lane, Tessen at level 2 hunting her
 * there; the hunt's two cars come, and the passenger of the one whose crew sees her fires from its right window each
 * `WINDOW_INTERVAL`, once she fired, with an attack token of the pool the gunners on foot share (ADR-0089).
 */

const GRAFA = TRAFFIC_ROUTES[patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!.route]!;
const AT_S = 150;
type Shot = DomainEvents["ShotFired"];

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};
const load = (save: SaveSnapshot): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(save)) as SaveSnapshot, undefined, "off", "off");
const onGrafa = (s: number, aside = 0): Vec3 => {
  const p = lanePose(GRAFA, s, aside);
  return ground(p.x, p.z, 0.05);
};
const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const ctxOf = (sim: Simulation): SimContext => (sim as unknown as { context(i: InputFrame): SimContext }).context(EMPTY_INPUT);
const tessen = (level: HeatState["level"], at: Vec3): HeatState => ({ level, faction: "tessen", searching: false, lastKnown: at, searchLeft: 60, cooldown: 0 });
const flags = (sim: Simulation): readonly string[] => holder(sim).domain.flags;

interface Scene {
  readonly level?: HeatState["level"];
  readonly fired?: boolean;
  readonly onFoot?: boolean;
}

/** She at the wheel of a sedan on Grafa (or by it on foot), Tessen at `level` there each step, `FIRED_FLAG` up when she `fired`. */
const scene = ({ level = 2, fired = true, onFoot = false }: Scene = {}): { sim: Simulation; shots: (Shot & { tick: number; car: Vec3 & { yaw: number } })[]; play: (steps: number) => void } => {
  const sim = load({ ...tenOClock(), seed: 3 });
  teleportPlayer(sim, onGrafa(AT_S, 7), lanePose(GRAFA, AT_S, 7).yaw);
  sim.step();
  const p = lanePose(GRAFA, AT_S, 0);
  const car = carAt(sim, "sedan", p.x, p.z, p.yaw);
  const e = sim.world.add({ id: 9_990_001, position: { x: p.x, y: 0, z: p.z }, prevPosition: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, prevYaw: p.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car });
  placeEntity(e as Entity & { car: CarState }, car);
  if (!onFoot) sim.session.driving = e.id;
  if (fired) holder(sim).domain = { ...holder(sim).domain, flags: [...flags(sim), FIRED_FLAG] };
  const shots: (Shot & { tick: number; car: Vec3 & { yaw: number } })[] = [];
  const units = (): Set<number> => new Set(sim.session.police.units.map((u) => u.id));
  sim.bus.on("ShotFired", (s) => {
    const body = sim.world.with("car", "police").entities.find((c) => c.id === s.shooterId);
    if (units().has(s.shooterId) && body) shots.push({ ...s, tick: sim.tick, car: { ...body.position, yaw: body.yaw } });
  });
  const play = (steps: number): void => {
    for (let i = 0; i < steps; i++) {
      holder(sim).domain = { ...holder(sim).domain, heat: tessen(level, onGrafa(AT_S)) };
      sim.step();
    }
  };
  return { sim, shots, play };
};

describe("shots from the window of Tessen's patrol car (ADR-0116 stage 6c2)", () => {
  it("she fired, at the wheel, Tessen at level 2: the passenger fires from the right window each 1.5 s, and hits her", () => {
    const { sim, shots, play } = scene();
    const hurt: number[] = [];
    const me = sim.player()!.id;
    sim.bus.on("DamageDealt", (d) => d.targetId === me && hurt.push(d.amount));
    play(12 * SIM_HZ);
    // Seed 3: the first from 7.4 s, then each 1.5 s (before: none).
    expect(shots.length).toBeGreaterThanOrEqual(3);
    const one = shots.filter((s) => s.shooterId === shots[0]!.shooterId);
    for (let i = 1; i < one.length; i++) expect(one[i]!.tick - one[i - 1]!.tick).toBe(90);
    // From its right window: 1 m right of its middle, 1.3 m over its feet.
    for (const s of shots) {
      const w = windowOf({ position: s.car, yaw: s.car.yaw });
      expect(Math.hypot(s.from.x - w.x, s.from.y - w.y, s.from.z - w.z)).toBeLessThan(1e-6);
    }
    expect(windowOf({ position: { x: 0, y: 0, z: 0 }, yaw: 0 })).toEqual({ x: 1, y: 1.3, z: 0 });
    expect(hurt.length).toBeGreaterThan(0);
    expect(windowTokens(flags(sim)).map((w) => w.id)).toContain(shots[0]!.shooterId);
    // Tessen down to level 1: the token goes back to the pool in the step.
    holder(sim).domain = { ...holder(sim).domain, heat: tessen(1, onGrafa(AT_S)) };
    sim.step();
    expect(windowTokens(flags(sim))).toHaveLength(0);
  });

  it.each([
    ["she did not fire", { fired: false }],
    ["Tessen at level 1", { level: 1 as const }],
    ["she on foot by her car", { onFoot: true }],
  ])("%s: no shot from a window, no token held", (_name, s: Scene) => {
    const { sim, shots, play } = scene(s);
    play(10 * SIM_HZ);
    expect(shots).toHaveLength(0);
    expect(windowTokens(flags(sim))).toHaveLength(0);
  });

  it("saved between the window's shots, the loaded game fires the same shots and hurts her the same", () => {
    const { sim, play } = scene();
    play(500);
    const loaded = load(sim.snapshot(null, "t", ""));
    const trace = (g: Simulation): string[] => {
      const out: string[] = [];
      g.bus.on("ShotFired", (s) => out.push(`${g.tick} ${s.shooterId} ${s.to.x.toFixed(4)} ${s.to.z.toFixed(4)}`));
      return out;
    };
    const [a, b] = [trace(sim), trace(loaded)];
    for (let i = 0; i < 4 * SIM_HZ; i++) {
      for (const g of [sim, loaded]) {
        holder(g).domain = { ...holder(g).domain, heat: tessen(2, onGrafa(AT_S)) };
        g.step();
      }
    }
    expect(a.length).toBeGreaterThanOrEqual(2);
    expect(b).toEqual(a);
    expect(loaded.player()!.health).toEqual(sim.player()!.health);
    expect(flags(loaded)).toEqual(flags(sim));
  });

  it("she fired: the flag is up with Tessen on her (her shot, a witness's report of it), and down once the hunt is over", () => {
    const sim = load({ ...tenOClock(), seed: 3 });
    teleportPlayer(sim, onGrafa(AT_S, 7));
    sim.step();
    const player = sim.player()!;
    const gun = { weapon: "unity9" as const, stats: npcWeapon("unity9"), slot: "secondary" as const, loaded: 12, reloading: 0, cooldown: 0, holstered: false, drawing: 0, bloom: 0 };
    const shoot = (): void => {
      const ctx = ctxOf(sim);
      fireShot(ctx, { shooter: { ...player, combatant: gun }, origin: { ...player.position, y: player.position.y + 1.5 }, dir: { x: 0, y: 1, z: 0 }, spread: 0, ...NPC_CRIT }, ctx.rng);
    };
    // No hunt: a shot of hers is nothing to Tessen's cars.
    shoot();
    expect(flags(sim)).not.toContain(FIRED_FLAG);
    holder(sim).domain = { ...holder(sim).domain, heat: tessen(1, onGrafa(AT_S)) };
    shoot();
    expect(flags(sim)).toContain(FIRED_FLAG);
    // Over: down in the next step.
    holder(sim).domain = { ...holder(sim).domain, heat: NO_HEAT };
    sim.step();
    expect(flags(sim)).not.toContain(FIRED_FLAG);
    // A witness's report of her gunfire some seconds after the shot: Tessen hunts her, and she fired.
    report(ctxOf(sim), "gunfire", "civilian", 1, player.id, onGrafa(AT_S));
    expect(sim.domain.heat).toMatchObject({ faction: "tessen" });
    expect(flags(sim)).toContain(FIRED_FLAG);
  });

  it("one pool of tokens: a car's token counts against the gunners on foot, and a car takes one only free or by a takeover", () => {
    // Two Tessen guards 18-20 m before her on the open floor, Normal: two tokens.
    const AT = floorAt(0, -45);
    const sim = Simulation.create({ seed: 2, chunks: FLOOR });
    teleportPlayer(sim, AT);
    sim.step();
    for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
    const guards = [-10, 10].map((deg, i) => {
      const a = (deg * Math.PI) / 180;
      const at = { x: AT.x + Math.sin(a) * (18 + i * 2), y: AT.y, z: AT.z + Math.cos(a) * (18 + i * 2) };
      const g = gangerEntity(90300 + i, { key: `window-${i}`, position: at, yaw: a + Math.PI }, null, 1e6, sim.streamer.chunkIdAt(at), undefined, "tessen_guard");
      g.ai!.alerted = true;
      sim.world.add(g);
      return g;
    });
    const step = (): void => {
      const p = sim.player()!;
      p.health = { ...p.health!, current: p.health!.max };
      sim.step();
    };
    const holding = (): number => guards.filter((g) => holdsToken(g, sim.tick)).length;
    // A car's token in the pool before each step (no car here: the window's system gives it back after the guards' turn).
    let most = 0;
    for (let i = 0; i < 4 * SIM_HZ; i++) {
      holder(sim).domain = { ...holder(sim).domain, flags: [...flags(sim).filter((f) => !f.startsWith("tessen-window:")), windowFlag(777, sim.tick)] };
      step();
      most = Math.max(most, holding());
    }
    // One guard fires, not two (before: two).
    expect(most).toBe(1);
    // Without it, both hold theirs; a car 30 m off finds the pool full and nobody to take over from.
    for (let i = 0; i < 3 * SIM_HZ; i++) step();
    expect(holding()).toBe(2);
    const her = sim.player()!.position;
    const off = (d: number): Vec3 => ({ x: her.x, y: her.y, z: her.z - d });
    expect(takeWindowToken(ctxOf(sim), 777, off(30), her)).toBe(false);
    expect(windowTokens(flags(sim))).toHaveLength(0);
    // 5 m off, nearer than both by more than 2 m, both held past `TOKEN_HOLD`: it takes the farther one's.
    expect(takeWindowToken(ctxOf(sim), 777, off(5), her)).toBe(true);
    expect(windowTokens(flags(sim)).map((w) => w.id)).toEqual([777]);
    expect(holding()).toBe(1);
    expect(holdsToken(guards[1]!, sim.tick)).toBe(false);
  });
});
