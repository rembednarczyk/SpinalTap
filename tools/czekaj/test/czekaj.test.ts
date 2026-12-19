import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { EXIT_ARGS, EXIT_LIMIT, LIMIT_DEFAULT_S, parseArgs, shownFile, systemProbe, tailOf, verdictLine, waitFor, type Options, type Probe } from "../src/wait.ts";

/**
 * `pnpm czekaj` (ADR-0122 P15): the options, the tail, and the waits on a real process that ends
 * after 2 s, on a file that gets its pattern, on a file that appears, on a file at rest and on the
 * limit; the command's exit codes.
 */

const dir = mkdtempSync(join(tmpdir(), "czekaj-test-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const opts = (argv: string[]): Options => {
  const o = parseArgs(argv);
  if (o === null) throw new Error("help");
  return o;
};

const CLI = join(import.meta.dirname, "../src/czekaj.ts");
const run = (argv: string[]): Promise<{ code: number | null; out: string }> =>
  new Promise((resolve) => {
    const p = spawn(process.execPath, [CLI, ...argv], { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    p.stdout.on("data", (d: Buffer) => (out += d.toString()));
    p.stderr.on("data", (d: Buffer) => (out += d.toString()));
    p.on("close", (code) => resolve({ code, out }));
  });

describe("the options", () => {
  it("tells a pid from a file and keeps the defaults", () => {
    expect(opts(["123"])).toMatchObject({ target: { kind: "pid", pid: 123 }, pattern: null, limitS: LIMIT_DEFAULT_S, tail: 30, quietS: 60 });
    expect(opts(["out/e2e.json", "--na", "PASS|FAIL", "--limit", "5", "--tail", "3"])).toMatchObject({ target: { kind: "file", path: "out/e2e.json" }, limitS: 5, tail: 3 });
    expect(opts(["log", "--na", "a.b"]).pattern?.source).toBe("a.b");
  });

  it("keeps one wait under the subagent's 5-min prompt cache life (analysis 16.12)", () => {
    expect(LIMIT_DEFAULT_S).toBeLessThan(300);
    expect(LIMIT_DEFAULT_S).toBeGreaterThanOrEqual(240);
  });

  it("refuses a wrong argument with a message", () => {
    expect(() => parseArgs([])).toThrow(/brak celu/);
    expect(() => parseArgs(["log", "--na", "("])).toThrow(/zły wzorzec/);
    expect(() => parseArgs(["log", "--limit", "x"])).toThrow(/--limit/);
    expect(() => parseArgs(["log", "--limit", "0"])).toThrow(/--limit/);
    // A wait longer than the agent's 5 min prompt cache is cut to 240 s (user decision 17.12).
    expect(opts(["log", "--limit", "600"]).limitS).toBe(240);
    expect(() => parseArgs(["log", "--bzdura"])).toThrow(/nieznana opcja/);
    expect(() => parseArgs(["a", "b"])).toThrow(/nadmiarowy/);
    expect(() => parseArgs(["0"])).toThrow(/zły pid/);
    expect(parseArgs(["--help"])).toBeNull();
  });
});

describe("the tail and the line", () => {
  it("takes the last lines, none for 0 and for an empty file", () => {
    expect(tailOf("a\nb\nc\n", 2)).toEqual(["b", "c"]);
    expect(tailOf("a\nb\n", 5)).toEqual(["a", "b"]);
    expect(tailOf("a\n", 0)).toEqual([]);
    expect(tailOf("", 3)).toEqual([]);
  });

  it("shows the summary's text next to a run's JSON", () => {
    writeFileSync(join(dir, "e2e.json"), "{}");
    expect(shownFile(join(dir, "e2e.json"))).toBe(join(dir, "e2e.json"));
    writeFileSync(join(dir, "e2e.txt"), "tabela\n");
    expect(shownFile(join(dir, "e2e.json"))).toBe(join(dir, "e2e.txt"));
    expect(shownFile(join(dir, "log.txt"))).toBe(join(dir, "log.txt"));
  });

  it("says what ended the wait in one line", () => {
    const pid = { kind: "pid", pid: 7 } as const;
    expect(verdictLine({ kind: "ended", s: 312.4 }, pid)).toBe("czekaj: koniec po 312 s (proces 7 nie działa)");
    expect(verdictLine({ kind: "pattern", s: 45, source: "PASS" }, pid)).toBe("czekaj: wzorzec „PASS” po 45 s");
    expect(verdictLine({ kind: "limit", s: 590 }, pid)).toMatch(/^czekaj: limit 590 s minął, proces 7 nadal działa/);
    expect(verdictLine({ kind: "limit", s: 590, missing: true }, { kind: "file", path: "o/e2e.json" })).toBe("czekaj: limit 590 s minął, pliku o/e2e.json jeszcze nie ma; zawołaj jeszcze raz");
  });
});

/** The kernel's uptime in seconds (centiseconds), the clock a shell reads with builtins alone. */
const uptime = (): number => Number(readFileSync("/proc/uptime", "utf8").split(" ")[0]);

/** The system's probe that notes czekaj's clock readings and its polls of the process with their time. */
const recording = (): { probe: Probe; polls: { at: number; up: number; alive: boolean }[]; clock: number[] } => {
  const polls: { at: number; up: number; alive: boolean }[] = [];
  const clock: number[] = [];
  const probe: Probe = {
    ...systemProbe,
    alive: (pid) => {
      const alive = systemProbe.alive(pid);
      polls.push({ at: Date.now(), up: uptime(), alive });
      return alive;
    },
    now: () => {
      const t = systemProbe.now();
      clock.push(t);
      return t;
    },
  };
  return { probe, polls, clock };
};

describe("the wait", () => {
  // G-1525: measured against the process's own clock and czekaj's polls, not the wall clock from the
  // spawn, which a loaded runner stretches (a 2 s process seen ending after 7 s) without czekaj's fault.
  it("ends with a process that ends after 2 s, not before", async () => {
    const start = join(dir, "proc.start");
    const end = join(dir, "proc.end");
    // A shell with builtins reading /proc/uptime: a node child took seconds to start on a loaded machine,
    // and `date +%s%3N` of uutils (ubuntu-26.04's coreutils) drops the zeros leading the nanoseconds,
    // stamping .020 s as .205 (G-1567).
    const stamp = 'read t _ < /proc/uptime; echo "$t" >';
    const child = spawn("sh", ["-c", `${stamp} "$1"; sleep 2; ${stamp} "$2"`, "sh", start, end], { stdio: "ignore" });
    const { probe, polls } = recording();
    const o = await waitFor(opts([String(child.pid), "--limit", "15"]), null, probe, 50);
    expect(o.kind).toBe("ended");
    // The process ran its 2 s and wrote its end before czekaj saw it gone.
    expect(existsSync(end)).toBe(true);
    const endedAt = Number(readFileSync(end, "utf8"));
    expect(endedAt - Number(readFileSync(start, "utf8"))).toBeGreaterThanOrEqual(1.9);
    // Seen alive, then gone only from a poll after the process's end: czekaj waited for the end.
    const gone = polls.findIndex((p) => !p.alive);
    expect(gone).toBeGreaterThan(0);
    expect(polls[gone]!.up).toBeGreaterThanOrEqual(endedAt);
    expect(polls.slice(gone).every((p) => !p.alive)).toBe(true);
  });

  it("hits the limit while the process still runs", async () => {
    const child = spawn("sleep", ["10"], { stdio: "ignore" });
    try {
      const { probe, polls, clock } = recording();
      const o = await waitFor(opts([String(child.pid), "--limit", "1"]), null, probe, 50);
      expect(o.kind).toBe("limit");
      // Not before the limit by czekaj's clock, the process alive at every poll.
      expect(o.s).toBeGreaterThanOrEqual(1);
      expect(polls.length).toBeGreaterThan(0);
      expect(polls.every((p) => p.alive)).toBe(true);
      // G-1534: no poll of the process past the limit but the one that ended the wait, counted
      // from czekaj's polls, not a wall-clock bound from the spawn that a loaded runner stretches.
      expect(polls.filter((p) => p.at - clock[0]! >= 1000).length).toBeLessThanOrEqual(1);
    } finally {
      child.kill();
    }
  });

  it("ends on the pattern when a writer appends it, not on the earlier lines", async () => {
    const log = join(dir, "pattern.log");
    writeFileSync(log, "start\nPASS? not yet\n");
    const timer = setTimeout(() => appendFileSync(log, "e2e: ZIELONE (specy 1/1)\n"), 600);
    const t0 = Date.now();
    const o = await waitFor(opts([log, "--na", "^e2e: (ZIELONE|CZERWONE)", "--limit", "10"]), log, undefined, 50);
    clearTimeout(timer);
    expect(o).toMatchObject({ kind: "pattern", source: "^e2e: (ZIELONE|CZERWONE)" });
    expect(Date.now() - t0).toBeGreaterThanOrEqual(550);
  });

  it("waits for a missing file to appear, and for a file at rest", async () => {
    const late = join(dir, "late.json");
    const timer = setTimeout(() => writeFileSync(late, "{}"), 400);
    const a = await waitFor(opts([late, "--limit", "10"]), late, undefined, 50);
    clearTimeout(timer);
    expect(a.kind).toBe("appeared");
    expect(a.s).toBeGreaterThanOrEqual(0.35);
    const q = await waitFor(opts([late, "--limit", "10", "--cisza", "0.5"]), late, undefined, 50);
    expect(q).toMatchObject({ kind: "quiet", quietS: 0.5 });
    expect(q.s).toBeGreaterThanOrEqual(0.5);
  });

  it("does not take a file without the pattern for done", async () => {
    const log = join(dir, "never.log");
    writeFileSync(log, "nic\n");
    const o = await waitFor(opts([log, "--na", "KONIEC", "--limit", "1"]), log, undefined, 50);
    expect(o.kind).toBe("limit");
  });
});

describe("the command", () => {
  it("exits 0 with the tail and the line, 4 on the limit with the tail, 2 on a wrong argument", async () => {
    const log = join(dir, "cli.log");
    writeFileSync(log, `${Array.from({ length: 40 }, (_, i) => `linia ${i}`).join("\n")}\nGOTOWE\n`);
    const ok = await run([log, "--na", "GOTOWE", "--tail", "3"]);
    expect(ok.code).toBe(0);
    expect(ok.out.trim().split("\n")).toEqual(["linia 38", "linia 39", "GOTOWE", "czekaj: wzorzec „GOTOWE” po 0 s"]);
    const limit = await run([log, "--na", "NIGDY", "--limit", "1", "--tail", "1"]);
    expect(limit.code).toBe(EXIT_LIMIT);
    // The seconds of the child's own clock, at least the limit; that it stops at the first poll past
    // the limit is the loop's test above (G-1534: a loaded runner stretches a child's poll past 1.5 s).
    const limitS = /^GOTOWE\nczekaj: limit (\d+) s minął/.exec(limit.out)?.[1];
    expect(Number(limitS)).toBeGreaterThanOrEqual(1);
    const bad = await run(["--limit", "5"]);
    expect(bad.code).toBe(EXIT_ARGS);
    const help = await run(["--help"]);
    expect(help.code).toBe(0);
    expect(help.out.split("\n")[0]).toMatch(/^Czeka w jednym wywołaniu/);
    expect(help.out).toMatch(/Składnia:[\s\S]*Wejście:[\s\S]*Wyjście:[\s\S]*Kody:/);
  });
});
