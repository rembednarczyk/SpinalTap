import { describe, expect, it } from "vitest";
import { buyLimit, stackRoomOf } from "../src/shop/quantity";

/** The limit of the quantity at a counter (ADR-0107 stage 3): the room in the bag and the money, each from both sides. */
describe("the quantity's limits", () => {
  it("fits the rest of the last cell and every free cell, and buys what the money pays for", () => {
    expect(stackRoomOf(3, 5, 0)).toBe(2);
    expect(stackRoomOf(5, 5, 0)).toBe(0);
    expect(stackRoomOf(0, 5, 1)).toBe(5);
    expect(buyLimit(10, 29, 99)).toBe(2);
    expect(buyLimit(10, 30, 99)).toBe(3);
    expect(buyLimit(10, 1000, 4)).toBe(4);
    expect(buyLimit(10, 1000, 5)).toBe(5);
    expect(buyLimit(10, 9, 99)).toBe(0);
  });
});
