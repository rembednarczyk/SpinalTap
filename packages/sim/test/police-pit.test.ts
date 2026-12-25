import { type DomainEvents, bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { ground } from "../src";
import { BODY } from "../src/world/factory";
import { PIT_PREFIX, pitFlag, pitOf } from "../src/world/police-pit";
import { HER_S, pitScene } from "./police-pit-scene";
import { PACE, frame, slowed } from "./car-pace-scene";
import { collect, input } from "./helpers";
import { attitude } from "../src/world/vehicle/frame";

/*
 * Tessen's PIT on Grafa (ADR-0116 stage 6e): at level 3 the unit of the hunt with its bumper by her rear corner turns
 * into her car for 0.6 s and the bodies' crash turns her car round; it does not at level 2, with her on foot, with
 * someone on the road before her or a post on it, off her speeds, or again within 20 s.
 */

/** A PIT turns her car more than this (deg): a quarter turn and a bit less, her slide across her way more than 85% of her speed;
 * without one she keeps her heading to 0.1°, and a shove with no PIT (a unit's touch) turned her 5–25° in the measure. */
const TURNED = 60;
const deg = (r: number): number => (Math.abs(r) * 180) / Math.PI;
const pits = (flags: readonly string[]): string[] => flags.filter((f) => f.startsWith(PIT_PREFIX));

describe("Tessen's PIT (ADR-0116 stage 6e)", () => {
  it("level 3: the unit turns into her for 0.6 s and her car turns round, no deed of hers", () => {
    const s = pitScene();
    const crimes = collect<DomainEvents["CrimeReported"]>(s.sim, "CrimeReported");
    const y0 = s.yaw();
    let turning = 0;
    let most = 0;
    for (let i = 0; i < 150; i++) {
      s.step();
      if (s.u.assist === "off") turning = i + 1;
      most = Math.max(most, deg(s.yaw() - y0));
    }
    expect(pits(s.sim.domain.flags)).toHaveLength(1);
    // 0.6 s at 60 steps a second: the steps at 0 .. 0.583 s.
    expect(turning).toBe(36);
    expect(crimes).toEqual([]);
    // Her turn, the median of its bumper 0.3 m behind her rear axle, at it and 0.3 m before it (one place may turn her less).
    const turned = [-0.3, 0.3].map((along) => {
      const o = pitScene({ along });
      const y = o.yaw();
      let m = 0;
      for (let i = 0; i < 150; i++) {
        o.step();
        m = Math.max(m, deg(o.yaw() - y));
      }
      return m;
    });
    expect([most, ...turned].sort((a, b) => a - b)[1]).toBeGreaterThan(TURNED);
  });

  it("level 2, or her on foot: none", () => {
    const two = pitScene({ level: 2 });
    const y0 = two.yaw();
    for (let i = 0; i < 150; i++) two.step();
    expect(pits(two.sim.domain.flags)).toEqual([]);
    expect(deg(two.yaw() - y0)).toBeLessThan(5);
    const foot = pitScene();
    foot.sim.session.driving = null;
    for (let i = 0; i < 10; i++) foot.step();
    expect(pits(foot.sim.domain.flags)).toEqual([]);
  });

  it("off her speeds: none at 7.5 or 18.5 m/s", () => {
    for (const speed of [7.5, 18.5]) {
      const s = pitScene({ speed });
      s.step();
      expect(pits(s.sim.domain.flags), `${speed} m/s`).toEqual([]);
    }
  });

  it("someone on foot 20 m before her: none", () => {
    const s = pitScene();
    const yaw = s.yaw();
    const at = ground(s.her.car.pos.x + Math.sin(yaw) * 20, s.her.car.pos.z + Math.cos(yaw) * 20);
    s.sim.world.add({ id: 9_990_002, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, body: BODY, health: { current: 100, max: 100 }, faction: "civilians", civilian: { home: at } });
    s.step();
    expect(pits(s.sim.domain.flags)).toEqual([]);
    expect(HER_S).toBe(200);
  });

  it("a post on her way within the 30 m past her front bumper keeps it off; just past them, not", () => {
    const front = bodySpec("sedan").half.z;
    const pitWith = (d: number): string[] => {
      const s = pitScene();
      const [yaw, p] = [s.yaw(), s.her.car.pos];
      const [x, z] = [p.x + Math.sin(yaw) * (front + d), p.z + Math.cos(yaw) * (front + d)];
      const y = ground(x, z).y;
      s.sim.world.add({ id: 9_990_003, position: { x, y, z }, prevPosition: { x, y, z }, yaw: 0, prevYaw: 0, pitch: 0, solid: { min: { x: x - 0.05, y: y - 1, z: z - 0.05 }, max: { x: x + 0.05, y: y + 3, z: z + 0.05 } } });
      s.step();
      return pits(s.sim.domain.flags);
    };
    expect(pitWith(30 - 0.2)).toEqual([]);
    expect(pitWith(30 + 0.2)).toHaveLength(1);
  });

  it("once in 20 s: a PIT 19.9 s ago keeps it off; 20.1 s ago, it starts another", () => {
    const wait = pitScene();
    wait.flags([pitFlag(wait.u.id, wait.sim.tick - Math.round(19.9 * 60))]);
    wait.step();
    expect(wait.u.assist).toBeUndefined();
    expect(pits(wait.sim.domain.flags)).toHaveLength(1);
    const again = pitScene();
    const old = pitFlag(again.u.id, again.sim.tick - Math.round(20.1 * 60));
    again.flags([old]);
    again.step();
    expect(again.u.assist).toBe("off");
    const now = pits(again.sim.domain.flags);
    expect(now).toHaveLength(1);
    expect(now[0]).not.toBe(old);
  });

  // G-1863: the scanner and the overdrive slow the unit's body with the world, so its turn goes by the world's time as its
  // 20 s wait does (G-1828): more steps, the same angle. 26–30°, the measure of stage 4a (27.2–27.8° at each pace).
  it.each(["none", "scanner", "overdrive"] as const)("the unit turns 26–30° into her whatever the world's pace (%s)", (slow) => {
    for (const along of [-0.3, 0, 0.3]) {
      const s = pitScene({ along });
      slowed(s.sim, slow);
      const heading = (): number => attitude(s.unit.car.q).yaw;
      const y0 = heading();
      let [turning, turned] = [0, 0];
      for (let i = 0; i < 150; i++) {
        s.step(frame(slow));
        if (s.u.assist === "off") [turning, turned] = [i + 1, deg(heading() - y0)];
      }
      expect(turning, `bumper ${along} m`).toBe(Math.round(36 / PACE[slow]));
      expect(turned, `bumper ${along} m`).toBeGreaterThan(26);
      expect(turned, `bumper ${along} m`).toBeLessThan(30);
      expect(pits(s.sim.domain.flags)).toHaveLength(1);
    }
  });

  it("the scanner held for a part of the turn: the same angle", () => {
    const s = pitScene();
    const y0 = attitude(s.unit.car.q).yaw;
    let [turning, turned] = [0, 0];
    for (let i = 0; i < 80; i++) {
      s.step(frame(i >= 10 && i < 30 ? "scanner" : "none"));
      if (s.u.assist === "off") [turning, turned] = [i + 1, deg(attitude(s.unit.car.q).yaw - y0)];
    }
    // 20 steps of the 36 at 0.6 of the pace are 12 of the world's: 8 more.
    expect(turning).toBe(44);
    expect(turned).toBeGreaterThan(26);
    expect(turned).toBeLessThan(30);
  });

  it("the world's pace changing over a PIT: its flag changes with it, not every step", () => {
    const s = pitScene();
    const seen = new Set<string>();
    // The steps that wrote the domain's flags (each a quest system's pass over them).
    let [written, flags] = [0, s.sim.domain.flags];
    // 60 steps: 20 at the world's pace (the PIT begun), 20 with the scanner held, 20 let go.
    for (let i = 0; i < 60; i++) {
      s.step(input({ scan: i >= 20 && i < 40 }));
      for (const f of pits(s.sim.domain.flags)) seen.add(f);
      if (s.sim.domain.flags !== flags) [written, flags] = [written + 1, s.sim.domain.flags];
    }
    expect(seen.size).toBe(3);
    expect(written).toBe(3);
  });

  it("the world slowed by the scanner: a PIT 19.95 s of the world's time ago keeps it off; 20.05 s ago, gone", () => {
    const s = pitScene();
    const scan = input({ scan: true });
    // 19.5 s of steps ago, at the world's pace: 30 steps more at it would free it.
    const start = s.sim.tick - 1170;
    s.flags([pitFlag(s.u.id, start)]);
    // 45 steps at 0.6 of the pace: 27 of the world's, 19.95 s.
    for (let i = 0; i < 45; i++) {
      s.step(scan);
      expect(s.u.assist, `step ${i}`).toBeUndefined();
      expect(pitOf(s.sim.domain.flags, s.u.id)?.since, `step ${i}`).toBeLessThan(start + 45);
    }
    // 10 more: 20.05 s of the world's.
    for (let i = 0; i < 10; i++) s.step(scan);
    expect(pitOf(s.sim.domain.flags, s.u.id)?.since ?? s.sim.tick).toBeGreaterThan(start + 45);
  });
});
