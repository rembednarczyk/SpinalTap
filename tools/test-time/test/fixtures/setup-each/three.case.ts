import { expect, it } from "vitest";

const shared = globalThis as { left?: string };

it("finds nothing of the file before it", () => {
  expect(shared.left).toBeUndefined();
  shared.left = "three";
});
