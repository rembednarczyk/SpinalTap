/**
 * `pnpm map:przelicz [--od <krok>]` (ADR-0122 P18): the map's recomputing steps one after another, each through
 * `seki-heavy`, its whole output to a log file; one table of step, code and time; stops on the first failing step
 * with the tail of its log. Agents ran these six commands by hand (53 agents, 164 runs) and read their logs.
 */
import { spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { HELP, parseArgs, STEPS, type Options } from "./steps.ts";

export interface Row {
  readonly step: string;
  readonly code: number | null;
  readonly seconds: number | null;
  readonly log: string | null;
}

/** The heavy-task wrapper: SEKI_HEAVY, the machine's copy, else the repo's script. */
export const heavyCommand = (root: string, env: NodeJS.ProcessEnv): [string, ...string[]] => {
  if (env.SEKI_HEAVY) return [env.SEKI_HEAVY];
  if (existsSync("/home/user/bin/seki-heavy")) return ["/home/user/bin/seki-heavy"];
  return ["bash", join(root, "tools/heavy.sh")];
};

const lastLines = (file: string, n: number): string => {
  const lines = readFileSync(file, "utf8").replace(/\n$/, "").split("\n");
  return lines.slice(Math.max(0, lines.length - n)).join("\n");
};

/** The table in text, one row per step (a skipped step has no code and no time). */
export const table = (rows: readonly Row[]): string[] => {
  const w = Math.max(4, ...rows.map((r) => r.step.length));
  const out = [`${"krok".padEnd(w)}  kod  czas`];
  for (const r of rows) {
    const code = r.code === null ? "-" : String(r.code);
    const time = r.seconds === null ? "pominięty" : `${r.seconds.toFixed(1)} s`;
    out.push(`${r.step.padEnd(w)}  ${code.padStart(3)}  ${time}`);
  }
  return out;
};

/** Runs the steps from `o.from`; returns the rows and the index of the failed step (or -1). */
export const run = (root: string, o: Options, env: NodeJS.ProcessEnv, say: (line: string) => void): { rows: Row[]; failed: number; out: string } => {
  const out = resolve(root, o.out ?? "reports/map-przelicz");
  mkdirSync(out, { recursive: true });
  const heavy = heavyCommand(root, env);
  const rows: Row[] = [];
  let failed = -1;
  STEPS.forEach((s, i) => {
    if (i < o.from || failed >= 0) {
      rows.push({ step: s.name, code: null, seconds: null, log: null });
      return;
    }
    const log = join(out, `${i + 1}-${s.name.replace(/:/g, "-")}.log`);
    const fd = openSync(log, "w");
    const t0 = Date.now();
    const r = spawnSync(heavy[0], [...heavy.slice(1), ...s.command], { cwd: root, env, stdio: ["ignore", fd, fd] });
    closeSync(fd);
    const seconds = (Date.now() - t0) / 1000;
    const code = r.status ?? (r.error ? 127 : 128);
    if (r.error) writeFileSync(log, `${r.error.message}\n`, { flag: "a" });
    rows.push({ step: s.name, code, seconds, log });
    say(`map:przelicz: ${i + 1}/${STEPS.length} ${s.name} kod ${code} (${seconds.toFixed(1)} s)`);
    if (code !== 0) failed = i;
  });
  const name = (i: number): string | null => STEPS[i]?.name ?? null;
  writeFileSync(join(out, "map-przelicz.json"), `${JSON.stringify({ from: name(o.from), failed: name(failed), rows }, null, 1)}\n`);
  writeFileSync(join(out, "map-przelicz.txt"), `${table(rows).join("\n")}\n`);
  return { rows, failed, out };
};

const main = (): void => {
  const argv = process.argv.slice(2);
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    return;
  }
  let o: Options;
  try {
    o = parseArgs(argv);
  } catch (e) {
    console.error(`map:przelicz: ${(e as Error).message}`);
    process.exit(2);
  }
  const { rows, failed, out } = run(process.cwd(), o, process.env, (l) => console.log(l));
  console.log(`\n${table(rows).join("\n")}\nlogi: ${out}`);
  const row = rows[failed];
  if (row?.log == null) return;
  console.log(`\nmap:przelicz: ${row.step} padł (kod ${row.code}), ogon ${row.log}:\n${lastLines(row.log, o.tail)}`);
  console.log(`\nwznowienie po poprawce: pnpm map:przelicz --od ${row.step}`);
  process.exit(1);
};

if (import.meta.url === `file://${process.argv[1]}`) main();
