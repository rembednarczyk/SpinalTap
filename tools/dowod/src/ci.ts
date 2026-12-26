/**
 * `pnpm mutate … --ci` (decision of the user 26.12): the mutations on GitHub's machines instead of
 * this one, whose two slots were taken for 97 % of 13 hours, half of it by mutations. The commit
 * goes to one lasting branch (`sendCommit`; no pull request, so no CI starts), and
 * `.github/workflows/mutate.yml` runs every part on a runner with main's copy of this tool,
 * and the parts' rows come back into one table. The workflow has read access only.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { outcomeOf, type MutationRow } from "./outcome.ts";
import { pack, runRemote } from "./remote.ts";
import { keyOf, specJson, type Mutation, type Spec } from "./spec.ts";

export const WORKFLOW = "mutate.yml";
/** Fewer mutations than this are not worth another machine's two minutes of installing. */
export const PER_MACHINE_MIN = 5;

export const encodeSpec = (s: Spec): string => pack(specJson(s));

/** How many machines `count` mutations take. */
export const machinesFor = (count: number, wanted: number): number => Math.max(1, Math.min(wanted, Math.ceil(count / PER_MACHINE_MIN)));

/** One part's result as its `mutate.json` holds it; null when the machine left none. */
export interface Part {
  readonly rows: readonly MutationRow[];
  readonly stopped: string | null;
}

const lost = (m: Mutation, why: string): MutationRow => ({ name: m.name, file: m.file, expected: m.expected, outcome: outcomeOf(null, undefined, why), baselineFails: [], seconds: 0, tests: m.tests, key: keyOf(m), ...(m.auto ? { auto: m.auto } : {}) });

/** The parts' rows in the spec's order; a mutation without a row (a machine that broke) is an error, never left out. */
export const joinParts = (spec: Spec, parts: readonly (Part | null)[]): { rows: MutationRow[]; stopped: string | null } => {
  const n = parts.length;
  const rows = spec.mutations.map((m, i) => {
    const part = parts[i % n] ?? null;
    const k = (i % n) + 1;
    return part?.rows.find((r) => r.name === m.name) ?? lost(m, part ? `część ${k}/${n}: ${part.stopped ?? "bez tego wiersza"}` : `część ${k}/${n}: maszyna bez wyniku (zob. przebieg)`);
  });
  const stops = parts.flatMap((p, i) => (p?.stopped ? [`część ${i + 1}/${n}: ${p.stopped}`] : []));
  return { rows, stopped: stops.length > 0 ? stops.join("; ") : null };
};

export interface CiOptions {
  readonly root: string;
  readonly sha: string;
  readonly out: string;
  readonly machines: number;
  /** The wait for the whole run. */
  readonly limitS: number;
  readonly say: (line: string) => void;
}

/** Sends the commit and the spec, waits for the run and joins its parts. */
export const runOnCi = async (spec: Spec, o: CiOptions): Promise<{ rows: MutationRow[]; stopped: string | null; url: string }> => {
  const r = await runRemote({ ...o, shas: [o.sha], workflow: WORKFLOW, title: "Mutacje", inputs: { sha: o.sha, lista: encodeSpec(spec) }, parts: machinesFor(spec.mutations.length, o.machines), artifact: "mutacje" });
  const got = r.parts.map((dir): Part | null => {
    const path = dir ? join(dir, "mutate.json") : "";
    return path && existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Part) : null;
  });
  return { ...joinParts(spec, got), url: r.url };
};
