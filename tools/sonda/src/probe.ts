/**
 * The probe's run inside Vitest (`runner.sonda.ts`, ADR-0122 P14): the probe file imported, its function
 * called, the object it returns written as JSON, its time beside it; an error (a throw, an import that
 * fails, a result that is not an object) written as its stack and thrown on, so the run fails.
 */
import { rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { plain } from "./json.ts";

/** What a probe's function gets: the output directory (for files of its own) and its name. */
export interface Kontekst {
  readonly out: string;
  readonly nazwa: string;
}

/** The files of a probe's run in its output directory. */
export interface Outputs {
  /** The result. */
  readonly json: string;
  /** `{ ms, keys }`: the probe's own time and its result's top-level keys. */
  readonly meta: string;
  /** The error's stack, when it threw. */
  readonly error: string;
  /** Vitest's output. */
  readonly log: string;
}

/** The probe's name: its file's name without `.ts` (and `.sonda`). */
export const probeName = (file: string): string => basename(file).replace(/\.(m?ts|m?js)$/, "").replace(/\.sonda$/, "");

export const outputs = (out: string, name: string): Outputs => ({
  json: join(out, `${name}.json`),
  meta: join(out, `${name}.meta.json`),
  error: join(out, `${name}.blad.txt`),
  log: join(out, `${name}.log`),
});

/** A previous run's files removed, so an outcome never reads them. */
export const clearOutputs = (o: Outputs): void => {
  for (const f of [o.json, o.meta, o.error, o.log]) rmSync(f, { force: true });
};

type ProbeFn = (k: Kontekst) => unknown;

const probeFunction = (mod: Record<string, unknown>): ProbeFn => {
  const fn = mod.default ?? mod.sonda;
  if (typeof fn !== "function") throw new Error("sonda eksportuje funkcję: `export default (k) => ({ ... })` albo `export const sonda = ...`");
  return fn as ProbeFn;
};

/** Runs the probe `file`, its result into `out`; returns the result (a plain object). */
export const runProbe = async (file: string, out: string): Promise<Record<string, unknown>> => {
  const name = probeName(file);
  const o = outputs(out, name);
  const t0 = performance.now();
  try {
    const fn = probeFunction((await import(file)) as Record<string, unknown>);
    const raw = await fn({ out, nazwa: name });
    if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new Error(`sonda zwraca obiekt (zwróciła ${Array.isArray(raw) ? "tablicę" : String(raw)})`);
    const result = plain(raw) as Record<string, unknown>;
    writeFileSync(o.json, `${JSON.stringify(result, null, 1)}\n`);
    writeFileSync(o.meta, `${JSON.stringify({ ms: Math.round(performance.now() - t0), keys: Object.keys(result) })}\n`);
    return result;
  } catch (e) {
    writeFileSync(o.error, `${e instanceof Error ? (e.stack ?? e.message) : String(e)}\n`);
    throw e;
  }
};
