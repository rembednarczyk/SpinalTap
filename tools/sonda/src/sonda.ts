/**
 * `pnpm sonda <plik.ts> [--out <katalog>] [--timeout 600] [--no-lock]` (ADR-0122 P14): a simulation probe
 * from the scratchpad run with the repository's config (`sonda.config.ts`: the sim tests' setup, the
 * `@seki/*` aliases, the library `@seki/sonda`), through `seki-heavy`, on 2 workers, under `timeout`
 * (the limit counts from the slot taken, not the wait for it). The probe's object goes as JSON to
 * `--out`, one line of digest to stdout; exit 0 ok, 1 the probe threw or the run failed, 2 a bad
 * argument, 4 the time limit (`outcome.ts`).
 */
import { spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { HELP, USAGE, parseArgs, type SondaArgs } from "./args.ts";
import { outcome } from "./outcome.ts";
import { clearOutputs, outputs, probeName } from "./probe.ts";

export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
export const CONFIG = "tools/sonda/src/sonda.config.ts";
const SEKI_HEAVY = "/home/user/bin/seki-heavy";
/** Seconds `timeout` waits after TERM before KILL. */
const GRACE_S = 10;
export const WORKERS = 2;

/** The command of a run: the lock (seki-heavy, else the repository's copy), `timeout`, Vitest. */
export const command = (a: SondaArgs, root = ROOT): string[] => {
  const heavy = existsSync(SEKI_HEAVY) ? [SEKI_HEAVY] : ["bash", join(root, "tools/heavy.sh")];
  const run = ["timeout", "-k", String(GRACE_S), String(a.timeoutS), "pnpm", "exec", "vitest", "run", "--config", CONFIG];
  return a.lock ? [...heavy, ...run] : run;
};

/** Runs the probe; its exit code, the lines printed to stdout (ok) or stderr (the rest). */
export const main = (argv: readonly string[], cwd = process.env.INIT_CWD ?? process.cwd()): number => {
  let a: SondaArgs;
  try {
    a = parseArgs(argv, ROOT, cwd);
  } catch (e) {
    console.error(`sonda: ${(e as Error).message}\n${USAGE}`);
    return 2;
  }
  if (a.help) {
    console.log(HELP);
    return 0;
  }
  const name = probeName(a.file);
  mkdirSync(a.out, { recursive: true });
  const o = outputs(a.out, name);
  clearOutputs(o);
  const [cmd, ...args] = command(a);
  const log = openSync(o.log, "w");
  const t0 = Date.now();
  // Vitest's own limit a little past ours: `timeout` stops the run first, as code 4.
  const env = { ...process.env, SONDA_FILE: a.file, SONDA_OUT: a.out, SONDA_TIMEOUT_MS: String((a.timeoutS + GRACE_S) * 1000), VITEST_MAX_WORKERS: String(WORKERS) };
  const r = spawnSync(cmd!, args, { cwd: ROOT, env, stdio: ["ignore", log, log] });
  closeSync(log);
  const res = outcome({ name, exit: r.status, wallMs: Date.now() - t0, timeoutS: a.timeoutS }, o);
  (res.code === 0 ? console.log : console.error)(res.lines.join("\n"));
  return res.code;
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
