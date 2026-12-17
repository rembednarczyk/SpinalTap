/**
 * `pnpm czekaj` (ADR-0122 P15): one wait in one call instead of a turn a poll. The waits on a
 * process (till it ends), on a file's pattern, on a file to appear (a run's summary written at its
 * end, `tools/e2e.sh --out`) and on a file at rest (no change for `quietS`); then the file's tail and
 * one line. Pure parts (the options, the tail, the verdict's line) and the loop over a small port of
 * the system (`Probe`), so the tests drive it with a real process and real files.
 */
import { closeSync, existsSync, openSync, readFileSync, readlinkSync, readSync, statSync } from "node:fs";
import { dirname, join, basename } from "node:path";

/**
 * 240 s: a subagent's prompt cache lives 5 min, so a longer wait makes its next turn rebuild the
 * whole context (analysis 16.12: 1193 rebuilds, all after a pause over 5 min). Call it again instead.
 */
export const LIMIT_DEFAULT_S = 240;
/** The longest wait `--limit` may ask for: a larger one is cut to this (user decision 17.12). */
export const LIMIT_MAX_S = 240;
export const TAIL_DEFAULT = 30;
export const QUIET_DEFAULT_S = 60;

export const EXIT_OK = 0;
export const EXIT_ARGS = 2;
export const EXIT_LIMIT = 4;

export const HELP = [
  "Czeka w jednym wywołaniu na koniec procesu, wzorzec w pliku albo plik w spoczynku i wypisuje ogon pliku z jedną linią wyniku.",
  "",
  "Składnia: pnpm czekaj <pid|plik> [--na <wzorzec>] [--limit 240] [--tail 30] [--log <plik>] [--cisza 60]",
  "",
  "Wejście:",
  "  <pid>          czeka, aż proces się skończy (albo do wzorca --na w jego logu); log to plik, do którego",
  "                 proces pisze stdout (/proc/<pid>/fd/1), albo --log <plik>",
  "  <plik>         z --na: czeka, aż treść pliku pasuje do wzorca (wyrażenie regularne JS, flaga m);",
  "                 bez --na: pliku nie ma, to czeka, aż się pojawi (wynik zapisany na końcu biegu,",
  "                 np. <katalog>/e2e.json z `pnpm e2e --bg --out`); plik jest, to czeka na --cisza s bez zmian",
  "  --limit <s>    najdłuższe czekanie (domyślnie i najwyżej 240: pamięć podręczna agenta żyje 5 min)",
  "  --tail <n>     liczba linii ogona (0: bez ogona)",
  "",
  "Wyjście: ogon pliku (dla <x>.json z <x>.txt obok: ogon <x>.txt, czyli tabela podsumowania),",
  "  potem jedna linia, np. `czekaj: koniec po 312 s` albo `czekaj: wzorzec „PASS” po 45 s`.",
  "",
  "Kody: 0 koniec albo wzorzec; 4 limit minął (z ogonem): zawołaj jeszcze raz w tej samej turze; 2 zły argument.",
].join("\n");

export type Target = { readonly kind: "pid"; readonly pid: number } | { readonly kind: "file"; readonly path: string };

export interface Options {
  readonly target: Target;
  readonly pattern: RegExp | null;
  readonly limitS: number;
  readonly tail: number;
  readonly log: string | null;
  readonly quietS: number;
}

const seconds = (name: string, v: string | undefined, min: number): number => {
  const n = Number(v);
  if (v === undefined || !Number.isFinite(n) || n < min) throw new Error(`${name}: oczekiwano liczby ≥ ${min}, jest „${v ?? ""}”`);
  return n;
};

/** The options of argv; `null` for `--help`; throws with a message on a wrong argument. */
export const parseArgs = (argv: readonly string[]): Options | null => {
  if (argv.includes("--help") || argv.includes("-h")) return null;
  let what: string | null = null;
  let pattern: RegExp | null = null;
  let limitS = LIMIT_DEFAULT_S;
  let tail = TAIL_DEFAULT;
  let log: string | null = null;
  let quietS = QUIET_DEFAULT_S;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    const v = argv[i + 1];
    if (a === "--na") {
      if (v === undefined || v === "") throw new Error("--na: brak wzorca");
      try {
        pattern = new RegExp(v, "m");
      } catch (e) {
        throw new Error(`--na: zły wzorzec: ${(e as Error).message}`, { cause: e });
      }
    } else if (a === "--limit") limitS = Math.min(seconds(a, v, 1), LIMIT_MAX_S);
    else if (a === "--tail") tail = Math.floor(seconds(a, v, 0));
    else if (a === "--cisza") quietS = seconds(a, v, 0);
    else if (a === "--log") {
      if (!v) throw new Error("--log: brak pliku");
      log = v;
    } else if (a.startsWith("--")) throw new Error(`nieznana opcja: ${a}`);
    else if (what === null) {
      what = a;
      continue;
    } else throw new Error(`nadmiarowy argument: ${a}`);
    i++;
  }
  if (what === null) throw new Error("brak celu: podaj <pid> albo <plik>");
  const target: Target = /^\d+$/.test(what) ? { kind: "pid", pid: Number(what) } : { kind: "file", path: what };
  if (target.kind === "pid" && target.pid <= 0) throw new Error(`zły pid: ${what}`);
  return { target, pattern, limitS, tail, log, quietS };
};

/** The last `n` lines of a text (no trailing empty line). */
export const tailOf = (text: string, n: number): string[] => {
  if (n <= 0) return [];
  const lines = text.replace(/\n$/, "").split("\n");
  return lines.length === 1 && lines[0] === "" ? [] : lines.slice(-n);
};

/** The file whose tail is shown: `<x>.txt` next to a `<x>.json` that a run writes with it (the e2e summary). */
export const shownFile = (path: string): string => {
  if (!path.endsWith(".json")) return path;
  const txt = join(dirname(path), `${basename(path, ".json")}.txt`);
  return existsSync(txt) ? txt : path;
};

/** At most the last 256 KiB of a file: enough for any tail, cheap on a log of megabytes. */
export const readEnd = (path: string, bytes = 256 * 1024): string => {
  let fd: number | null = null;
  try {
    const size = statSync(path).size;
    const start = Math.max(0, size - bytes);
    fd = openSync(path, "r");
    const buf = Buffer.alloc(size - start);
    readSync(fd, buf, 0, buf.length, start);
    const text = buf.toString("utf8");
    return start > 0 ? text.slice(text.indexOf("\n") + 1) : text;
  } catch {
    return "";
  } finally {
    if (fd !== null) closeSync(fd);
  }
};

export type Outcome =
  | { readonly kind: "ended"; readonly s: number }
  | { readonly kind: "appeared"; readonly s: number }
  | { readonly kind: "quiet"; readonly s: number; readonly quietS: number }
  | { readonly kind: "pattern"; readonly s: number; readonly source: string }
  | { readonly kind: "limit"; readonly s: number; readonly missing?: boolean };

/** The one line after the tail. */
export const verdictLine = (o: Outcome, t: Target): string => {
  const s = Math.round(o.s);
  switch (o.kind) {
    case "ended":
      return `czekaj: koniec po ${s} s (proces ${t.kind === "pid" ? t.pid : "?"} nie działa)`;
    case "appeared":
      return `czekaj: koniec po ${s} s (plik się pojawił)`;
    case "quiet":
      return `czekaj: koniec po ${s} s (plik bez zmian od ${o.quietS} s)`;
    case "pattern":
      return `czekaj: wzorzec „${o.source}” po ${s} s`;
    case "limit":
      return `czekaj: limit ${s} s minął, ${t.kind === "pid" ? `proces ${t.pid} nadal działa` : o.missing ? `pliku ${t.path} jeszcze nie ma` : "warunek niespełniony"}; zawołaj jeszcze raz`;
  }
};

/** The system as the loop sees it; `systemProbe` for real, a fake one in a test if ever needed. */
export interface Probe {
  readonly alive: (pid: number) => boolean;
  /** The file's text and modification time, `null` when it does not exist. */
  readonly file: (path: string) => { readonly text: string; readonly mtimeMs: number; readonly size: number } | null;
  readonly now: () => number;
  readonly sleep: (ms: number) => Promise<void>;
}

/** Alive and not a zombie (a child its parent has not reaped yet has ended for us). */
const aliveOf = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EPERM") return false;
  }
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
    return stat.slice(stat.lastIndexOf(")") + 2, stat.lastIndexOf(")") + 3) !== "Z";
  } catch {
    return true;
  }
};

export const systemProbe: Probe = {
  alive: aliveOf,
  file: (path) => {
    try {
      const st = statSync(path);
      return { text: readEnd(path), mtimeMs: st.mtimeMs, size: st.size };
    } catch {
      return null;
    }
  },
  now: () => Date.now(),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
};

/** The file a process writes its stdout to, when that is a regular file (`… > log &`). */
export const stdoutFileOf = (pid: number): string | null => {
  try {
    const p = readlinkSync(`/proc/${pid}/fd/1`);
    return p.startsWith("/") && !p.endsWith(" (deleted)") && statSync(p).isFile() ? p : null;
  } catch {
    return null;
  }
};

/** Waits until the target's condition or the limit; polls every `stepMs`. */
export const waitFor = async (o: Options, log: string | null, probe: Probe = systemProbe, stepMs = 250): Promise<Outcome> => {
  const t0 = probe.now();
  const elapsed = (): number => (probe.now() - t0) / 1000;
  const file = o.target.kind === "file" ? o.target.path : log;
  const existed = o.target.kind === "file" && probe.file(o.target.path) !== null;
  let lastChange = { mtimeMs: -1, size: -1, at: t0 };
  for (;;) {
    const f = file ? probe.file(file) : null;
    if (o.pattern && f && o.pattern.test(f.text)) return { kind: "pattern", s: elapsed(), source: o.pattern.source };
    if (o.target.kind === "pid") {
      if (!probe.alive(o.target.pid)) return { kind: "ended", s: elapsed() };
    } else if (!o.pattern && f) {
      if (!existed) return { kind: "appeared", s: elapsed() };
      if (f.mtimeMs !== lastChange.mtimeMs || f.size !== lastChange.size) lastChange = { mtimeMs: f.mtimeMs, size: f.size, at: probe.now() };
      else if (probe.now() - lastChange.at >= o.quietS * 1000) return { kind: "quiet", s: elapsed(), quietS: o.quietS };
    }
    if (elapsed() >= o.limitS) return { kind: "limit", s: elapsed(), missing: o.target.kind === "file" && f === null };
    await probe.sleep(Math.min(stepMs, Math.max(1, o.limitS * 1000 - (probe.now() - t0))));
  }
};
