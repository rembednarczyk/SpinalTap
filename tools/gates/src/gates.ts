/**
 * The gates of the Definition of Done as one command (decision of the user 12.12, OPT-1):
 *
 *   pnpm gates [--pkgs sim,app] [--only a,b | --skip a,b] [--bez-ci | --pelne] [--out <dir>] [--keep-dist] [--bg]
 *   pnpm gates --wait <dir> [--timeout <s>]
 *
 * Runs typecheck, lint and the change's own tests (`test:related --own`); the rest is CI's on the pull
 * request (decision of the user 31.12; the table says so). `--bez-ci`, for when CI is down, adds
 * depcheck, code-health, all of test:related, hashes:check and build; `--pelne` also the full suites
 * of the packages (`test:rerun <packages>`, ADR-0122 P20). `--only` runs what it names. Each
 * gate goes to its own log in `--out` (default `reports/gates`), and one short summary is printed:
 * a table of gate, exit code and time, and for a failed gate the names of the failed tests and the
 * first lines of its errors (`report.ts`, `parse.ts`). Exit 1 when a
 * gate failed. The heavy gates go through the machine's lock (`seki-heavy`); Vitest gets
 * `VITEST_MAX_WORKERS=2` unless it is set. `--bg` starts the run apart and returns at once;
 * `--wait <dir>` waits in one call until it ends (or `--timeout`, default and at most 240 s: exit 3, call it
 * again) and prints the same summary. A Facade (GoF) over the gates' own commands.
 */
import { spawn, spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { VitestReport } from "../../test-rerun/src/classify.ts";
import { memoryDir, publishDir, seedDir } from "./memory.ts";
import { failureLines } from "./parse.ts";
import { BESIDE, GATE, GATES, buildOutOf, commandOf, gateEnvOf, packagesOf, parseArgs, reportOf, skipReason, slug, USAGE, type Options } from "./plan.ts";
import { exitOf, summaryLines, waitStep, type GateState, type RunState } from "./report.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Bramki autora jednym poleceniem: typecheck, lint i testy samej zmiany; resztę Definition of Done liczy CI na PR-ze.
Użycie: pnpm gates [--pkgs sim,app] [--only a,b | --skip a,b] [--bez-ci | --pelne] [--out <katalog>] [--keep-dist] [--bg]
        pnpm gates --wait <katalog> [--timeout <s>]
Wejście: zestaw bramek: tools/gates/README.md; --bez-ci (tylko gdy CI nie działa) dodaje depcheck, code-health, wszystkie
  testy powiązane, hashe i build, --pelne także pełne testy pakietów z --pkgs; ciężkie bramki przez seki-heavy.
Wyjście: log każdej bramki w --out (domyślnie reports/gates) i jedno podsumowanie: bramka, kod, czas,
  a przy padniętej nazwy testów i pierwsze linie błędów; --bg wraca od razu, --wait czeka i drukuje to samo.
Kody: 0 wszystkie zielone, 1 bramka padła, 2 zły argument, 3 limit --wait minął (wołaj ponownie).`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const STATE = "gates.json";
/** The cache of the whole city of the tests (`tools/osm-import/test/city.ts`). */
const CITY_CACHE = "node_modules/.cache/seki-city";
const HEAVY_BIN = "/home/user/bin/seki-heavy";

const git = (root: string, ...args: string[]): string[] => {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  return r.status === 0 ? r.stdout.split("\n").map((l) => l.trim()).filter(Boolean) : [];
};

const rootOf = (): string => {
  const [top] = git(process.cwd(), "rev-parse", "--show-toplevel");
  if (!top) throw new Error("gates: poza repozytorium git");
  return top;
};

/** The changed files against `origin/main`: commits of the branch, the work tree and new files. */
const changedFiles = (root: string): string[] => [
  ...git(root, "diff", "--name-only", "origin/main...HEAD"),
  ...git(root, "diff", "--name-only", "HEAD"),
  ...git(root, "ls-files", "--others", "--exclude-standard"),
];

const writeState = (s: RunState): void => writeFileSync(join(s.out, STATE), `${JSON.stringify(s, null, 1)}\n`);

const readState = (dir: string): RunState | null => {
  try {
    return JSON.parse(readFileSync(join(dir, STATE), "utf8")) as RunState;
  } catch {
    return null;
  }
};

const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
};

const readReport = (path: string | null): VitestReport | null => {
  if (!path || !existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as VitestReport;
  } catch {
    return null;
  }
};

/** The output directory, absolute, and the packages of the run. */
const setup = (o: Options, root: string): { out: string; pkgs: string[] } => {
  const out = resolve(root, o.out ?? "reports/gates");
  const pkgs = o.pkgs ? [...o.pkgs] : packagesOf(changedFiles(root), (dir) => existsSync(join(root, dir, "test")));
  return { out, pkgs };
};

/** Takes away what a run in `out` left: the state, the logs and the reports of the gates. */
const clearOut = (out: string): void => {
  rmSync(join(out, STATE), { force: true });
  for (const g of GATES) {
    rmSync(join(out, `${slug(g)}.log`), { force: true });
    const rep = reportOf(g);
    if (rep) rmSync(join(out, rep), { force: true });
  }
  rmSync(join(out, "hashes.json"), { force: true });
};

const initialState = (o: Options, out: string, pkgs: readonly string[]): RunState => ({
  pid: process.pid,
  startedAt: Date.now(),
  out,
  pkgs,
  done: false,
  finishedAt: null,
  gates: GATES.map((name): GateState => {
    const reason = skipReason(name, o, pkgs);
    return { name, status: reason ? "skip" : "pending", code: null, seconds: null, startedAt: null, log: join(out, `${slug(name)}.log`), note: reason, detail: [] };
  }),
});

/** The command of a gate and its log opened with the command's line on top. */
const openGate = (g: GateState, s: RunState, root: string, o: Options): { cmd: string; args: string[]; fd: number } => {
  const heavy = existsSync(HEAVY_BIN) ? [HEAVY_BIN] : ["bash", join(root, "tools/heavy.sh")];
  const [cmd, ...args] = commandOf(g.name, { out: s.out, pkgs: s.pkgs, heavy, keepDist: o.keepDist, noCi: o.noCi });
  const fd = openSync(g.log, "w");
  writeFileSync(fd, `$ ${[cmd, ...args].join(" ")}\n`);
  return { cmd: cmd!, args, fd };
};

/** The state of a gate that ended with `code`: time, status, the build's output removed, failure lines. */
const closeGate = (g: GateState, s: RunState, root: string, keepDist: boolean, code: number): void => {
  g.code = code;
  g.seconds = Math.round((Date.now() - g.startedAt!) / 1000);
  g.status = g.code === 0 ? "ok" : "fail";
  const built = g.name === "build" ? buildOutOf(s.out, keepDist) : null;
  if (built) {
    // Agent rules: the build's output goes after the build (the disk is small); `--keep-dist` for e2e.
    rmSync(built, { recursive: true, force: true });
    g.note = "dist usunięty";
  }
  if (g.status === "fail") {
    const rep = reportOf(g.name);
    g.detail = failureLines(GATE[g.name].reader, readFileSync(g.log, "utf8"), readReport(rep && join(s.out, rep)), (p) => relative(root, p));
  }
};

/**
 * Runs one gate into its log; the promise ends with it, its state filled and written. Not
 * `spawnSync`: a gate started beside (`BESIDE`) ends while another runs, and its time and state
 * are taken when it ends, not when the event loop is free again at the end of the run.
 */
const runGate = (g: GateState, s: RunState, root: string, o: Options): Promise<void> => {
  g.status = "running";
  g.startedAt = Date.now();
  writeState(s);
  const { cmd, args, fd } = openGate(g, s, root, o);
  return new Promise((done) => {
    const end = (code: number): void => {
      closeGate(g, s, root, o.keepDist, code);
      writeState(s);
      done();
    };
    const child = spawn(cmd, args, { cwd: root, env: gateEnvOf(g.name, process.env), stdio: ["ignore", fd, fd] });
    closeSync(fd);
    child.on("error", () => end(127));
    child.on("close", (code) => end(code ?? 1));
  });
};

/** All the gates: those of `BESIDE` from the start, the rest one after another; the summary printed, the exit code set. */
const runAll = async (o: Options, root: string): Promise<void> => {
  const { out, pkgs } = setup(o, root);
  mkdirSync(out, { recursive: true });
  clearOut(out);
  const s = initialState(o, out, pkgs);
  writeState(s);
  // The whole city of the tests from another work tree, under the key of its inputs (`memory.ts`).
  const memory = memoryDir();
  const city = join(root, CITY_CACHE);
  if (memory) seedDir(join(memory, "seki-city"), city);
  const beside = s.gates.filter((g) => g.status === "pending" && BESIDE.includes(g.name)).map((g) => runGate(g, s, root, o));
  for (const g of s.gates) if (g.status === "pending") await runGate(g, s, root, o);
  await Promise.all(beside);
  if (memory) publishDir(city, join(memory, "seki-city"));
  s.done = true;
  s.finishedAt = Date.now();
  writeState(s);
  console.log(summaryLines(s, Date.now()).join("\n"));
  process.exitCode = exitOf(s);
};

/** The run apart from this process: the same options without `--bg`, its output to `<out>/gates.log`. */
const runApart = (o: Options, argv: readonly string[], root: string): void => {
  const { out } = setup(o, root);
  mkdirSync(out, { recursive: true });
  clearOut(out);
  const args = argv.filter((a) => a !== "--bg");
  if (!o.out) args.push("--out", out);
  const fd = openSync(join(out, "gates.log"), "w");
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...args], { cwd: root, detached: true, stdio: ["ignore", fd, fd] });
  child.unref();
  closeSync(fd);
  const shown = relative(root, out);
  console.log(`gates: w tle, pid ${child.pid}, logi ${out}\nwynik: pnpm gates --wait ${shown.startsWith("..") ? out : shown}`);
};

/** Waits for a run in `dir` in this one call, then prints its summary. */
const waitFor = async (dir: string, timeoutS: number): Promise<void> => {
  const t0 = Date.now();
  for (;;) {
    const s = readState(dir);
    const step = waitStep(s, s ? alive(s.pid) : false, (Date.now() - t0) / 1000, timeoutS);
    if (step === "wait") {
      await new Promise((r) => setTimeout(r, 5000));
      continue;
    }
    if (step === "missing" || !s) {
      console.log(`gates: brak stanu ${join(dir, STATE)} (bieg nie ruszył; zob. ${join(dir, "gates.log")})`);
      process.exitCode = 2;
      return;
    }
    console.log(summaryLines(s, Date.now()).join("\n"));
    if (step === "done") process.exitCode = exitOf(s);
    else if (step === "dead") {
      console.log(`gates: proces ${s.pid} skończył się przed końcem biegu; zob. ${join(dir, "gates.log")}`);
      process.exitCode = 2;
    } else {
      console.log(`gates: nadal trwa po ${timeoutS} s; dalej: pnpm gates --wait ${dir}`);
      process.exitCode = 3;
    }
    return;
  }
};

const main = async (): Promise<void> => {
  const argv = process.argv.slice(2);
  let o: Options;
  try {
    o = parseArgs(argv);
  } catch (e) {
    console.error(`${(e as Error).message}\n${USAGE}`);
    process.exitCode = 2;
    return;
  }
  const root = rootOf();
  if (o.wait) await waitFor(resolve(root, o.wait), o.timeout);
  else if (o.bg) runApart(o, argv, root);
  else await runAll(o, root);
};

await main();
