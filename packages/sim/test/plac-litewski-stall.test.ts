import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { AT_STALL, MARKET_CHUNK, PLAC_LITEWSKI_DETAIL, PLAC_LITEWSKI_FURNITURE, WORLD_CHUNKS, WORLD_SCENERY, WORLD_STREET_PROPS, marketStall, marketStop } from "../src";
import { distanceToPiece, furniturePrisms } from "../src/content/lublin/furniture";
import { surfacesAt } from "../src/content/lublin/surfaces";
import { BODY_RADIUS } from "../src/content/walker-size";

/*
 * ADR-0128 stage 4: the porter's stall on Plac Litewski (`docs/lokacje/plac-litewski.md`). The map's `market-stall` round
 * the seller's spot before bench 2, its counter between him and his shopper, both clear of its solids; it and its crates
 * are solids of the square's chunk, drawn with its scene, on the square's paving and clear of the map's furniture.
 */

const DAY = 86400;
const at = (hour: number, minute = 0) => ({ seconds: 2 * DAY + hm(hour, minute) * 60 });
const stall = () => PLAC_LITEWSKI_FURNITURE.find((i) => i.prop === "market-stall")!;
/** A world point in the stall's frame (`furniture.ts`: x across, z out of its front). */
const local = (x: number, z: number) => {
  const p = stall();
  const [c, s, dx, dz] = [Math.cos(p.yaw), Math.sin(p.yaw), x - p.x, z - p.z];
  return { x: dx * c - dz * s, z: dx * s + dz * c };
};

describe("Plac Litewski's market stall (ADR-0128 stage 4)", () => {
  it("stands round the seller, its counter between him and his shopper, both clear of it", () => {
    const seller = marketStop(MARKET_CHUNK, 0, at(12, 30))!.spot;
    const shopper = [0, 1, 2].map((k) => marketStop(MARKET_CHUNK, 1, { seconds: at(12, 20).seconds + k * 2400 })!).find((s) => s.activity === "browse")!.spot;
    expect(Math.hypot(stall().x - marketStall()!.x, stall().z - marketStall()!.z)).toBeLessThan(0.01);
    expect(stall().yaw).toBe(seller.yaw);
    const [s, b] = [local(seller.at.x, seller.at.z), local(shopper.at.x, shopper.at.z)];
    // Behind the counter (z 0.3..0.8 of its frame) between the posts (x ±1), the shopper before it, over it from him.
    expect(Math.abs(s.x)).toBeLessThan(0.5);
    expect(s.z).toBeLessThan(0.3);
    expect(b.z).toBeGreaterThan(0.8);
    expect(Math.hypot(shopper.at.x - seller.at.x, shopper.at.z - seller.at.z)).toBeCloseTo(AT_STALL, 5);
    const mid = { x: (seller.at.x + shopper.at.x) / 2, z: (seller.at.z + shopper.at.z) / 2 };
    expect(local(mid.x, mid.z).z).toBeGreaterThan(0.3);
    expect(distanceToPiece(stall(), mid.x, mid.z)).toBe(0);
    for (const p of PLAC_LITEWSKI_FURNITURE) {
      expect(distanceToPiece(p, seller.at.x, seller.at.z), `seller off ${p.prop}`).toBeGreaterThanOrEqual(BODY_RADIUS);
      expect(distanceToPiece(p, shopper.at.x, shopper.at.z), `shopper off ${p.prop}`).toBeGreaterThanOrEqual(BODY_RADIUS);
    }
  });

  it("is a solid of the square's chunk with its crates, drawn with its scene", () => {
    const street = WORLD_CHUNKS.find((c) => c.id === MARKET_CHUNK)!.street ?? [];
    expect(PLAC_LITEWSKI_FURNITURE.map((i) => i.prop)).toEqual(["market-stall", "market-goods"]);
    for (const i of PLAC_LITEWSKI_FURNITURE) expect(street.some((p) => p.solid && p.center.x === i.x && p.center.z === i.z), i.prop).toBe(true);
    expect(PLAC_LITEWSKI_DETAIL.filter((i) => PLAC_LITEWSKI_FURNITURE.includes(i))).toHaveLength(2);
    expect(PLAC_LITEWSKI_DETAIL.filter((i) => i.prop === "clutter" && Math.hypot(i.x - stall().x, i.z - stall().z) < 3.5)).toHaveLength(3);
    expect(WORLD_SCENERY.some((s) => s.view.kind === "street-props" && s.view.items === PLAC_LITEWSKI_DETAIL)).toBe(true);
  });

  it("stands on the square's paving, clear of the map's furniture", () => {
    for (const i of PLAC_LITEWSKI_FURNITURE) {
      for (const q of furniturePrisms(i).flatMap((p) => p.points)) expect(surfacesAt(i.x + q.x, i.z + q.z), `${i.prop} ${q.x},${q.z}`).toEqual(["square"]);
      for (const o of WORLD_STREET_PROPS[MARKET_CHUNK] ?? []) {
        if (o.prop === "figure" || furniturePrisms(o).length === 0 || Math.hypot(o.x - i.x, o.z - i.z) > 6) continue;
        const gap = Math.min(...furniturePrisms(i).flatMap((p) => p.points).map((q) => distanceToPiece(o, i.x + q.x, i.z + q.z)));
        // The nearest, the angled bench west of bench 2: 0.44 m off the stall's back post, no way between them.
        expect(gap, `${i.prop} off ${o.prop} (${o.x}, ${o.z})`).toBeGreaterThan(0.25);
      }
    }
  });
});
