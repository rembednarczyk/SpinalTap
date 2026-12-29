// @ts-expect-error The engine's test helpers are typed for the browser; this file writes the disk.
import { writeFileSync as writeFile } from "node:fs";
import { it } from "vitest";
import type { EntityId } from "../../../../packages/core/src/index.ts";
import { fingerStage } from "../../../../packages/engine/test/finger-measure.ts";
import { dressHer, playTake } from "./granie.ts";
import { TAKES } from "./takes.ts";

/*
 * The take of `takes.ts` begun at several moments of the step before it (G-2252): heights of the head, the hips and the boots (cm), picture by picture.
 *
 *   PORO_OUT=<file.json> PORO_RUCH=przewrot [PORO_FPS=60] pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts uwagi
 */
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;

it("uwagi", { timeout: 900_000 }, async () => {
  const out: Record<string, unknown> = {};
  const take = TAKES.find((t) => t.name === (env.PORO_RUCH ?? "przewrot"))!;
  const phases = Number(env.PORO_FAZY ?? 8);
  const stage = fingerStage(() => 1 as EntityId);
  for (let i = 0; i < phases; i++) dressHer(stage, (i + 1) as EntityId, take);
  await stage.ready();
  for (let i = 0; i < phases; i++) out[i] = playTake(stage, (i + 1) as EntityId, { ...take, before: take.before + (i * 0.7) / phases }, Number(env.PORO_FPS ?? 60));
  stage.scene.getEngine().dispose();
  (writeFile as (f: string, t: string) => void)(env.PORO_OUT ?? "uwagi.json", JSON.stringify(out));
});
