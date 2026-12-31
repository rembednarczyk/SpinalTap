import { describe, expect, it } from "vitest";
import { TERRITORIES } from "../../../packages/core/src/world/territories";
import { planShopfronts } from "../../../packages/engine/src/renderer/mapcity/facade-props";
import { TERRITORY_GROUPS } from "../../../packages/sim/src/content/territory-groups";
import { WORLD_SCENERY } from "../../../packages/sim/src/content/world-map";
import { cityDecalWalls, hebiPlaces, raisedHouses } from "../src/decal-walls.ts";
import { cityFrames } from "../src/venue-boards.ts";

/** What the graffiti's plan learns of the city's walls (ADR-0143 P3i): the light of their plaster, the venues' fronts, the houses built higher, where Hebi stands. */

describe("the walls the graffiti goes on", () => {
  const frames = cityFrames(WORLD_SCENERY);
  const walls = cityDecalWalls(WORLD_SCENERY);

  it("are as light as their plaster and their plinth are painted", () => {
    const light = (hex: string): number => [0.2126, 0.7152, 0.0722].reduce((s, k, i) => s + k * (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2, 0);
    const byHouse = new Map<string, typeof walls>();
    for (const w of walls) byHouse.set(w.building, [...(byHouse.get(w.building) ?? []), w]);
    let met = 0;
    for (const { frame: f, at } of frames.filter((_, i) => i % 5 === 0)) for (const w of byHouse.get(`${at.x.toFixed(1)},${at.z.toFixed(1)}`) ?? []) {
      expect(w.light!.wall).toBeCloseTo(light(f.style.plaster), 9);
      expect(w.light!.band).toBeCloseTo(light(f.style.plinth), 9);
      met++;
    }
    expect(met).toBeGreaterThan(500);
  });

  it("carry the venues' fronts with 0.25 m under them, which they hide from the pavement", () => {
    const feet = new Set<string>();
    for (const b of frames.filter((q) => !q.landmark)) planShopfronts(b.frame, ({ at }) => (feet.add((at.y - 0.25).toFixed(3)), true));
    const fronts = walls.flatMap((w) => w.fronts ?? []);
    expect(fronts.length).toBeGreaterThan(30);
    for (const r of fronts) expect(feet).toContain(r.bottom.toFixed(3));
  });
});

describe("what else the plan is told of", () => {
  it("has every house the game builds higher than the map, with what stands on its roof", () => {
    const high = cityFrames(WORLD_SCENERY).filter((b) => (b.frame.b.rise ?? 0) > 0);
    const raised = raisedHouses();
    expect(high.length).toBeGreaterThan(5);
    expect(raised.map((h) => h.top)).toEqual(high.map((b) => b.frame.top + b.frame.b.rise!));
    expect(raised.every((h) => h.ring.length >= 3)).toBe(true);
  });

  it("knows where the people of Hebi stand", () => {
    const hebi = TERRITORY_GROUPS.filter((g) => TERRITORIES[g.territory].faction === "hebi");
    expect(hebi.length).toBeGreaterThan(0);
    expect(hebiPlaces()).toEqual(hebi.map((g) => ({ x: g.core.x, z: g.core.z })));
  });
});
