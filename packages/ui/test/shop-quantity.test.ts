import { describe, expect, it } from "vitest";
import { gridStep } from "../src/inventory/item-grid";
import { buyLimit, stackRoomOf } from "../src/shop/quantity";

/** The limits the pad meets (ADR-0107 stage 3): the quantity at a counter (room and money) and the grid's edges, each from both sides. */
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

describe("the grid's edges", () => {
  it("steps inside a row of six and leaves the grid past its edges", () => {
    expect(gridStep(2, 12, "right")).toBe(3);
    expect(gridStep(5, 12, "right")).toBeNull();
    expect(gridStep(6, 12, "left")).toBeNull();
    expect(gridStep(7, 12, "left")).toBe(6);
    expect(gridStep(6, 12, "up")).toBe(0);
    expect(gridStep(5, 12, "up")).toBeNull();
    expect(gridStep(5, 12, "down")).toBe(11);
    expect(gridStep(6, 12, "down")).toBeNull();
    // A short last row: down lands on its last cell; the last cell has nothing to its right.
    expect(gridStep(4, 8, "down")).toBe(7);
    expect(gridStep(7, 8, "right")).toBeNull();
  });
});
