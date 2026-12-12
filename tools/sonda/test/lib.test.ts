import { describe, expect, it } from "vitest";
import { autoNa, doGodziny, gruntAuta, jedz, kroki, skrot, stanAuta, stanGracza, symAt, zrzutJson } from "../lib.ts";

// The probes' library in the tests' own process: what a probe gets from `@seki/sonda` (ADR-0122 P14).
describe("tools/sonda/lib.ts", () => {
  it("drives a car on level ground as the game does, the same to the bit each time", () => {
    const run = () => {
      const car = autoNa("sedan", 0, 5);
      let n = 0;
      jedz(car, { throttle: 1 }, 2, undefined, () => n++);
      return { n, s: stanAuta(car) };
    };
    const a = run();
    expect(a.n).toBe(kroki(2));
    expect(a.s.z).toBeGreaterThan(5 + 5);
    expect(a.s.predkosc).toBeGreaterThan(5);
    expect(a.s.up).toBeGreaterThan(0.99);
    expect(run().s.hash).toBe(a.s.hash);
    expect(stanAuta(autoNa("van", 0, 0, { predkosc: 10 })).predkosc).toBe(10);
  });

  it("puts the player at a point of the map, a car on its floor and the clock at an hour", () => {
    const sim = symAt(70, -50, { yaw: 1 });
    const p = stanGracza(sim)!;
    expect([p.x, p.z, p.yaw]).toEqual([70, -50, 1]);
    const car = autoNa("sedan", 75, -50, { sim });
    jedz(car, {}, 1, gruntAuta(sim));
    expect(stanAuta(car).predkosc).toBeLessThan(0.2);
    doGodziny(sim, 8);
    expect(Math.floor((sim.clock.seconds % 86_400) / 3600)).toBe(8);
  });

  it("rounds a dump for JSON and hashes it", () => {
    expect(zrzutJson({ a: 1.23456, b: [Number.NaN] })).toEqual({ a: 1.235, b: ["NaN"] });
    expect(skrot({ a: 1 })).toMatch(/^[0-9a-f]{12}$/);
    expect(skrot({ a: 1 })).not.toBe(skrot({ a: 2 }));
  });
});
