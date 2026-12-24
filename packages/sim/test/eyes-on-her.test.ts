import type { EnemyTypeId, Vec3 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, SEARCH_SECONDS, SIM_DT, SIM_HZ, type Simulation, gangerEntity } from "../src";
import { worldTimeScale } from "../src/systems/ability-system";
import { giveLead } from "../src/systems/ai/ganger-perception";
import type { SimContext } from "../src/world/context";
import { besideHer } from "./corpse-scenes";
import { input } from "./helpers";
import { DRY_DUSK, emptySquare } from "./stealth-scenes";

/*
 * On its way to a lead or looking around there, one that half sees Seki stops and keeps its eyes on
 * her, as one at its post does (G-2078). It used to walk on and sweep, lose her and never be sure.
 */

/** An alarm this much later (s) is as soon. */
const AS_SOON = 0.1;
/** The most it turns in a step (rad): 6 rad/s, a little over for the rounding. */
const STEP = 6 * SIM_DT + 1e-9;
const TYPES = ["hebi_ganger", "hebi_enforcer", "kagami_cleaner", "tessen_guard"] as const;

const turn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const flat = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.z - b.z);

/** The empty square and one of `type` `metres` north of her, facing her. */
const facing = (type: EnemyTypeId, metres: number, crouch = false) => {
  const sim = emptySquare(crouch, 1, 7, DRY_DUSK);
  const g = sim.world.add(gangerEntity(4201, { key: "eyes", position: besideHer(sim, 0, metres), yaw: Math.PI }, null, 5000, sim.player()!.chunk ?? "", undefined, type));
  return { sim, g };
};
/** `metres` from `g`, `off` rad to the side of the way to her. */
const ahead = (g: Entity, metres: number, off = 0): Vec3 => ({ ...g.position, x: g.position.x + metres * Math.sin(Math.PI + off), z: g.position.z + metres * Math.cos(Math.PI + off) });
/** Out of everyone's sight, and back. */
const hide = (sim: Simulation): (() => void) => {
  const her = sim.player()!;
  const at = { ...her.position };
  her.position = { ...at, x: at.x + 300 };
  return () => {
    her.position = at;
  };
};
const alarm = ({ sim, g }: ReturnType<typeof facing>, frame = input(), seconds = 10): number | null => {
  for (let i = 1; i <= seconds * SIM_HZ; i++) {
    sim.step(frame);
    if (g.ai!.alerted) return i / SIM_HZ;
  }
  return null;
};
/** Steps it until `done`, at most `seconds`. */
const until = (sim: Simulation, done: () => boolean, seconds = 20): void => {
  for (let i = 0; i < seconds * SIM_HZ && !done(); i++) sim.step();
  expect(done()).toBe(true);
};

describe("half seeing her on the way to a lead (G-2078)", () => {
  it.each(TYPES)("%s: it fights her as soon as at its post, whichever way the lead is", (type) => {
    for (const metres of [9, 13]) {
      const atPost = alarm(facing(type, metres))!;
      expect(atPost).toBeGreaterThan(1);
      for (const off of [0, 0.9]) {
        const s = facing(type, metres);
        giveLead(s.g, ahead(s.g, 4, off));
        const led = alarm(s);
        expect(led, `${metres} m, ${off} rad`).not.toBeNull();
        expect(Math.abs(led! - atPost)).toBeLessThanOrEqual(AS_SOON);
      }
    }
  });

  it("it stands and turns to her; losing her, it goes on to the lead and looks around there for as long as ever", () => {
    const s = facing("kagami_cleaner", 12);
    const lead = ahead(s.g, 5, 0.8);
    const back = hide(s.sim);
    giveLead(s.g, lead);
    for (let i = 0; i < SIM_HZ / 4; i++) s.sim.step();
    expect(flat(s.g.position, lead)).toBeLessThan(4.8);
    // Walking already as it sees her.
    back();
    s.g.ai!.search = -2;
    const from = { ...s.g.position };
    for (let i = 0; i < SIM_HZ; i++) s.sim.step();
    expect(flat(s.g.position, from)).toBeLessThan(0.1);
    const { x, z } = s.sim.player()!.position;
    expect(Math.abs(turn(Math.atan2(x - s.g.position.x, z - s.g.position.z), s.g.yaw))).toBeLessThan(0.01);
    // The seconds it had got nowhere before are kept (G-1890), these are none of them.
    expect([s.g.ai!.lastKnown, s.g.ai!.search, s.g.ai!.alerted]).toEqual([lead, -2, false]);
    hide(s.sim);
    until(s.sim, () => (s.g.ai!.search ?? 0) > 0);
    expect(flat(s.g.position, lead)).toBeLessThan(1.5);
    expect([s.g.ai!.lastKnown, s.g.ai!.search]).toEqual([lead, SEARCH_SECONDS]);
  });

  it("crouching out of its cone or out of its reach she is not half seen: it goes on as if she was not there (in its uniform: wave2-disguise.test.ts)", () => {
    for (const [side, along] of [[4, 3], [9, -4]] as const) {
      const walk = (there: boolean) => {
        const s = facing("kagami_cleaner", 12, true);
        s.sim.player()!.position = { ...s.g.position, x: s.g.position.x + side, z: s.g.position.z + along };
        if (!there) hide(s.sim);
        giveLead(s.g, ahead(s.g, 5));
        const path: Vec3[] = [];
        for (let i = 0; i < 3 * SIM_HZ; i++) {
          s.sim.step(input({ crouch: true }));
          path.push({ ...s.g.position });
        }
        expect(s.g.ai!.suspicion ?? 0).toBe(0);
        return path;
      };
      expect(walk(true)).toEqual(walk(false));
    }
  });
});

describe("half seeing her as it looks around at its lead (G-2078)", () => {
  /** Come to a lead off its post, looking around towards it, she just out of sight; `seconds` into the search. */
  const searching = (type: EnemyTypeId, seconds: number) => {
    const s = facing(type, 14);
    const back = hide(s.sim);
    giveLead(s.g, ahead(s.g, 4, 0.9));
    until(s.sim, () => (s.g.ai!.search ?? 0) > 0);
    until(s.sim, () => (s.g.ai!.search ?? 0) <= SEARCH_SECONDS - seconds);
    return { ...s, back };
  };

  it.each(TYPES)("%s: it holds her in its sight until it is sure", (type) => {
    for (const seconds of [0.2, 4]) {
      const s = searching(type, seconds);
      s.back();
      const at = { ...s.g.position };
      const seen = alarm(s, input(), 6);
      expect(seen, `${seconds} s into it`).not.toBeNull();
      expect(flat(s.g.position, at)).toBeLessThan(0.1);
    }
  });

  it("losing her, it turns back to the lead, not in one step, and looks on for the whole sweeps it had left", () => {
    for (const [seconds, left] of [[1, 6], [4, 3]] as const) {
      const s = searching("kagami_cleaner", seconds);
      const lead = { ...s.g.ai!.lastKnown! };
      s.back();
      until(s.sim, () => (s.g.ai!.suspicion ?? 0) > 0.3);
      const toHer = Math.atan2(s.sim.player()!.position.x - s.g.position.x, s.sim.player()!.position.z - s.g.position.z);
      expect(Math.abs(turn(toHer, s.g.yaw))).toBeLessThan(0.01);
      hide(s.sim);
      const way = Math.atan2(lead.x - s.g.ai!.home.x, lead.z - s.g.ai!.home.z);
      const looks: number[] = [];
      while (s.g.ai!.lastKnown && looks.length < 10 * SIM_HZ) {
        const before = s.g.yaw;
        expect(s.g.ai!.lastKnown).toEqual(lead);
        s.sim.step();
        expect(Math.abs(turn(before, s.g.yaw))).toBeLessThanOrEqual(STEP);
        looks.push(turn(way, s.g.yaw));
      }
      expect(looks.length * SIM_DT).toBeCloseTo(left, 1);
      // Back at the sweep about the way to the lead within half a second.
      const settled = looks.slice(SIM_HZ / 2);
      expect(Math.max(...settled)).toBeCloseTo(1.4, 1);
      expect(Math.min(...settled)).toBeCloseTo(-1.4, 1);
    }
  });

  it("in Kairos too it is back at the sweep: that goes on with the clock, not with the slowed seconds", () => {
    const s = searching("kagami_cleaner", 1);
    s.back();
    until(s.sim, () => (s.g.ai!.suspicion ?? 0) > 0.3);
    hide(s.sim);
    const { lastKnown: lead, home } = s.g.ai!;
    const way = Math.atan2(lead!.x - home.x, lead!.z - home.z);
    const ctx = (s.sim as unknown as { context(frame: unknown): SimContext }).context(input());
    const { character } = ctx.state.domain;
    const fitted = { ...character, cyberware: { ...character.cyberware, nervous: "kairos_overclock" as const } };
    ctx.state.domain = { ...ctx.state.domain, character: fitted, ability: { activeTime: 20, cooldown: 0 } };
    expect(worldTimeScale(ctx)).toBe(0.3);
    const looks: number[] = [];
    for (let i = 0; i < 5 * SIM_HZ; i++) {
      s.sim.step();
      looks.push(turn(way, s.g.yaw));
    }
    expect(s.g.ai!.lastKnown).toEqual(lead);
    const settled = looks.slice(2 * SIM_HZ);
    expect(Math.max(...settled)).toBeCloseTo(1.4, 1);
    expect(Math.min(...settled)).toBeCloseTo(-1.4, 1);
  });
});
