import { describe, expect, it } from "vitest";
import { Scanline, sortFirst } from "./scanline";

/** The scanline the bare ground's rasters share (G-1689): crossings sorted in place, a ring moved without a copy. */

describe("a scanline's crossings (scanline.ts)", () => {
  it("sorts the first n values in place as an array's sort does, a few of them and many, and leaves the rest", () => {
    let seed = 11;
    const next = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 100 - 50;
    for (const n of [0, 1, 2, 5, 16, 17, 40]) {
      const values = Array.from({ length: n }, next);
      const xs = new Float64Array([...values, 99, -99]);
      sortFirst(xs, n);
      expect([...xs]).toEqual([...[...values].sort((p, q) => p - q), 99, -99]);
    }
  });

  it("crosses a ring at its edges, sorted, and a moved ring as its copy moved", () => {
    const row = new Scanline();
    // A U open towards +z: the row at z 3 crosses its two arms' four edges.
    const u = [{ x: 0, z: 0 }, { x: 6, z: 0 }, { x: 6, z: 4 }, { x: 4, z: 4 }, { x: 4, z: 2 }, { x: 2, z: 2 }, { x: 2, z: 4 }, { x: 0, z: 4 }];
    row.cross(u, 3);
    expect([...row.xs.subarray(0, row.n)]).toEqual([0, 2, 4, 6]);
    row.cross(u, 1);
    expect([...row.xs.subarray(0, row.n)]).toEqual([0, 6]);
    const [dx, dz] = [0.002, -0.1];
    row.cross(u, 2.95, dx, dz);
    const moved = [...row.xs.subarray(0, row.n)];
    row.cross(u.map((p) => ({ x: p.x + dx, z: p.z + dz })), 2.95);
    expect(moved).toEqual([...row.xs.subarray(0, row.n)]);
    // A ring longer than the scanline's buffer grows it.
    const comb = Array.from({ length: 200 }, (_, k) => ({ x: k, z: k % 2 === 0 ? 0 : 4 })).concat([{ x: 199, z: -1 }, { x: 0, z: -1 }]);
    row.cross(comb, 2);
    expect(row.n).toBe(200);
    expect([...row.xs.subarray(0, row.n)]).toEqual([...row.xs.subarray(0, row.n)].sort((p, q) => p - q));
  });
});
