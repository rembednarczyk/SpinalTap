import { describe, expect, it } from "vitest";
import { WORLD_STREET_PROPS } from "../src";

/**
 * A stall keeps room round it from the street's fixed pieces (G-073): Plac Zamkowy's flea market
 * stood its stalls 0.2-0.8 m from a tree, a ticket machine and an advertising column.
 */
const FIXED: ReadonlySet<string> = new Set(["tree", "bike-rack", "ticket-machine", "advertising-column"]);
/** The stall's posts stand ±1.0 m along it and ±0.7 m across (`furniture.ts`), its canvas a little over them. */
const HALF = { along: 1.1, across: 0.8 } as const;

describe("market stalls by the street's fixed pieces (G-073)", () => {
  it("stand 0.9 m clear of a tree, a bike rack, a ticket machine and an advertising column", () => {
    const all = Object.values(WORLD_STREET_PROPS).flat();
    const stalls = all.filter((p) => p.prop === "market-stall");
    expect(stalls.length).toBeGreaterThan(300);
    const fixed = all.filter((p) => FIXED.has(p.prop));
    const close: string[] = [];
    for (const s of stalls)
      for (const o of fixed) {
        const [dx, dz] = [o.x - s.x, o.z - s.z];
        if (Math.hypot(dx, dz) > 4) continue;
        const [c, n] = [Math.cos(s.yaw), Math.sin(s.yaw)];
        const gap = Math.hypot(Math.max(0, Math.abs(dx * c - dz * n) - HALF.along), Math.max(0, Math.abs(dx * n + dz * c) - HALF.across));
        if (gap < 0.9) close.push(`${o.prop} ${gap.toFixed(2)} m from the stall at ${s.x},${s.z}`);
      }
    expect(close).toEqual([]);
  });
});
