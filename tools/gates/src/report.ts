/**
 * The state of a run (`<out>/gates.json`, written after every step, read by `--wait`) and its
 * summary: one table of gate, exit code and time, then the failure lines of the failed gates, at
 * most `DETAIL_MAX` lines together. Like the summary of `turbo run` or `nx run-many`: one line a
 * task, the logs in files.
 */
import { FULL_IN_CI, IN_CI, type GateName } from "./plan.ts";

export type Status = "pending" | "running" | "ok" | "fail" | "skip";

export interface GateState {
  readonly name: GateName;
  status: Status;
  code: number | null;
  /** Seconds the gate took (finished) or since it started (running), as epoch ms in `startedAt`. */
  seconds: number | null;
  startedAt: number | null;
  /** The full log of the gate, absolute. */
  readonly log: string;
  /** Why it was skipped, or what the gate did beside its command (`dist usunięty`). */
  note: string | null;
  /** The failure lines (`parse.ts`), empty unless it failed. */
  detail: string[];
}

export interface RunState {
  readonly pid: number;
  readonly startedAt: number;
  readonly out: string;
  readonly pkgs: readonly string[];
  readonly gates: GateState[];
  done: boolean;
  finishedAt: number | null;
}

/** The failure lines of all failed gates together, at most. */
export const DETAIL_MAX = 30;

const secs = (ms: number): number => Math.round(ms / 1000);

const cell = (g: GateState, now: number): [string, string] => {
  switch (g.status) {
    case "ok":
    case "fail":
      return [String(g.code), `${g.seconds} s${g.note ? `, ${g.note}` : ""}`];
    case "skip":
      return ["-", g.note === IN_CI || g.note === FULL_IN_CI ? g.note : `pominięta: ${g.note}`];
    case "running":
      return ["…", `trwa ${g.startedAt === null ? "?" : secs(now - g.startedAt)} s`];
    case "pending":
      return ["…", "czeka"];
  }
};

/**
 * Each failed gate's lines with a fair share of `max`: what one gate leaves goes to the next. A gate
 * cut short ends with how many lines more its log has.
 */
export const detailBlocks = (failed: readonly GateState[], max = DETAIL_MAX): string[] => {
  const out: string[] = [];
  let left = max;
  failed.forEach((g, i) => {
    const share = Math.max(3, Math.floor(left / (failed.length - i)));
    const shown = g.detail.slice(0, share);
    out.push(`--- ${g.name} (kod ${g.code}): ${g.log}`, ...shown.map((l) => `  ${l}`));
    if (g.detail.length > shown.length) out.push(`  … jeszcze ${g.detail.length - shown.length} linii w logu`);
    left = Math.max(0, left - shown.length);
  });
  return out;
};

/** The summary of a run, finished or not; `now` for the time of a running gate. */
export const summaryLines = (s: RunState, now: number): string[] => {
  const ran = s.gates.filter((g) => g.status === "ok" || g.status === "fail");
  const failed = s.gates.filter((g) => g.status === "fail");
  const total = secs((s.finishedAt ?? now) - s.startedAt);
  const verdict = !s.done ? "TRWA" : failed.length > 0 ? "PADA" : "OK";
  const pkgs = s.pkgs.length > 0 ? s.pkgs.join(",") : "brak";
  const head = `gates: ${verdict} (padło ${failed.length} z ${ran.length}, ${total} s; pakiety ${pkgs}; logi ${s.out})`;
  const width = Math.max(...s.gates.map((g) => g.name.length));
  const rows = s.gates.map((g) => {
    const [code, time] = cell(g, now);
    return `${g.name.padEnd(width)}  ${code.padEnd(3)} ${time}`;
  });
  return [head, ...rows, ...detailBlocks(failed)];
};

/** The exit code of a finished run: 0 when no gate failed. */
export const exitOf = (s: RunState): number => (s.gates.some((g) => g.status === "fail") ? 1 : 0);

export type WaitStep = "wait" | "done" | "dead" | "missing" | "timeout";

/** No state file this long after `--wait` started: the run never started. */
export const MISSING_AFTER_S = 30;

/**
 * One step of `--wait`: the run is done, its process died before the end, its state never
 * appeared, the wait ran out, or wait on.
 */
export const waitStep = (s: RunState | null, alive: boolean, elapsedS: number, timeoutS: number): WaitStep => {
  if (s?.done) return "done";
  if (s && !alive) return "dead";
  if (!s && elapsedS >= MISSING_AFTER_S) return "missing";
  if (elapsedS >= timeoutS) return "timeout";
  return "wait";
};
