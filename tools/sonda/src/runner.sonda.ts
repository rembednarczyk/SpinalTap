/**
 * The one test file of `pnpm sonda`'s Vitest (`sonda.config.ts`): the probe named by `SONDA_FILE` run
 * into `SONDA_OUT` (`probe.ts`). Not a `*.test.ts`, so the repository's suite never picks it up.
 */
import { test } from "vitest";
import { runProbe } from "./probe.ts";

const file = process.env.SONDA_FILE;
const out = process.env.SONDA_OUT;

test("sonda", async () => {
  if (!file || !out) throw new Error("SONDA_FILE i SONDA_OUT: uruchamia pnpm sonda");
  await runProbe(file, out);
});
