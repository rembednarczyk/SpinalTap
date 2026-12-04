import { describe, expect, it } from "vitest";
import { bodyNear, furnitureNear } from "../src/content/furniture-index";
import { furniturePrisms, furnitureRadius, solidPrisms, solidRadius } from "../src/content/lublin/furniture";
import { WORLD_STREET_PROPS } from "../src/content/street-props";

/**
 * The two indexes of the street furniture (the map's pieces and every solid a body meets) share
 * their footprints (the verifier's review of #1339): a piece's prisms are made once, and the body
 * index holds the same objects, with the body-only ones after them.
 */
describe("the furniture indexes", () => {
  const items = Object.values(WORLD_STREET_PROPS).flat();
  const pieceOf = (pieces: ReturnType<typeof furnitureNear>, item: (typeof items)[number]) => pieces.find((p) => p.item === item);

  it("hold each piece with its solids and their radius, as the furniture lays them", () => {
    let [map, body] = [0, 0];
    for (const item of items) {
      const m = pieceOf(furnitureNear(item.x, item.z), item);
      const b = pieceOf(bodyNear(item.x, item.z), item);
      expect(m === undefined, item.prop).toBe(furnitureRadius(item) === 0);
      expect(b === undefined, item.prop).toBe(solidRadius(item) === 0);
      if (m) {
        expect(m.prisms).toEqual(furniturePrisms(item));
        expect(m.r).toBe(furnitureRadius(item));
        map++;
      }
      if (b) {
        expect(b.prisms).toEqual(solidPrisms(item));
        expect(b.r).toBe(solidRadius(item));
        body++;
      }
    }
    expect(map).toBeGreaterThan(1000);
    expect(body).toBeGreaterThan(map);
  });

  it("share the map's footprints with the body index", () => {
    let shared = 0;
    for (const item of items) {
      const m = pieceOf(furnitureNear(item.x, item.z), item);
      const b = pieceOf(bodyNear(item.x, item.z), item);
      if (!m || !b) continue;
      m.prisms.forEach((p, k) => expect(b.prisms[k]).toBe(p));
      shared++;
    }
    expect(shared).toBeGreaterThan(1000);
  });
});
