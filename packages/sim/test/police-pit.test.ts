import { type DomainEvents, bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { ground } from "../src";
import { BODY } from "../src/world/factory";
import { PIT_CLEAR, PIT_PREFIX, pitFlag } from "../src/world/police-pit";
import { HER_S, pitScene } from "./police-pit-scene";
import { collect } from "./helpers";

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
    expect(pitWith(PIT_CLEAR - 0.2)).toEqual([]);
    expect(pitWith(PIT_CLEAR + 0.2)).toHaveLength(1);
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
});
