import { afterAll } from "vitest";

const shared = globalThis as { left?: string };

/** A clean-up as in `packages/engine/test/free-engines.ts`: it must run after each of the three files. */
afterAll(() => {
  delete shared.left;
});
