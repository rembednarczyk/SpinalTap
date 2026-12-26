/**
 * `pnpm mutate … --ci` (decision of the user 26.12): the mutations on GitHub's machines instead of
 * this one, whose two slots were taken for 97 % of 13 hours, half of it by mutations. The commit
 * goes to one lasting branch (`sendCommit`; no pull request, so no CI starts), and
 * `.github/workflows/mutate.yml` runs every part on a runner with main's copy of this tool,
 * and the parts' rows come back into one table. The workflow has read access only.
 */
import { spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";
import { git } from "./copies.ts";
import { outcomeOf, type MutationRow } from "./outcome.ts";
import { keyOf, specJson, type Mutation, type Spec } from "./spec.ts";

export const WORKFLOW = "mutate.yml";
/** The branch that holds every commit sent; it is never merged. */
export const BRANCH = "proby/mutacje";
/** GitHub takes 65 535 characters of inputs; the rest is for the other fields. */
export const SPEC_MAX = 60_000;
export const MACHINES_DEFAULT = 8;
/** A free account runs 20 jobs at once; a pull request's CI needs some of them. */
export const MACHINES_MAX = 12;
/** Fewer mutations than this are not worth another machine's two minutes of installing. */
export const PER_MACHINE_MIN = 5;

export const encodeSpec = (s: Spec): string => gzipSync(JSON.stringify(specJson(s)), { level: 9 }).toString("base64");
export const decodeSpec = (text: string): unknown => JSON.parse(gunzipSync(Buffer.from(text, "base64")).toString("utf8"));

/** The mutations of part `k` of `n` (from 1): every n-th, so slow neighbours in the file spread over the machines. */
export const partOf = <T>(xs: readonly T[], k: number, n: number): T[] => xs.filter((_, i) => i % n === k - 1);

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

/** `owner/name` from the remote's address (the environment's proxy keeps the last two segments). */
export const repoOf = (url: string): string => {
  const m = /([^/:]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url.trim());
  if (!m) throw new Error(`nie rozpoznaję repo GitHuba z origin (${url}); podaj ORKIESTRACJA_REPO=właściciel/repo`);
  return `${m[1]}/${m[2]}`;
};

/**
 * Puts a commit on `BRANCH`, so the runner can fetch it. The session's git proxy refuses to delete
 * a branch (26.12), so there is one that only grows: its new tip has the old one and the commit as
 * parents, a fast-forward for any two commits. Another run may push in between: then once more.
 */
export const sendCommit = (root: string, sha: string): void => {
  for (let i = 1; ; i++) {
    const there = git(root, "ls-remote", "origin", `refs/heads/${BRANCH}`).split("\t")[0]!.trim();
    let tip = sha;
    if (there) {
      git(root, "fetch", "-q", "--no-tags", "origin", there);
      if (spawnSync("git", ["merge-base", "--is-ancestor", sha, there], { cwd: root }).status === 0) return;
      tip = git(root, "commit-tree", `${sha}^{tree}`, "-p", there, "-p", sha, "-m", `chore: ${sha.slice(0, 8)} do mutacji`).trim();
    }
    try {
      git(root, "push", "-q", "origin", `${tip}:refs/heads/${BRANCH}`);
      return;
    } catch (e) {
      if (i === 4) throw e;
    }
  }
};

const gh = (args: readonly string[]): string => {
  const r = spawnSync("gh", ["api", ...args], { encoding: "utf8", maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`gh api ${args.find((a) => a.startsWith("repos/")) ?? ""}: ${(r.stderr || r.stdout || String(r.error)).trim().slice(0, 300)}`);
  return r.stdout;
};

const sleep = (s: number): Promise<void> => new Promise((done) => setTimeout(done, s * 1000));

/** Reads that may fail once in a while during a long wait: three in a row end it. */
const patient = async <T>(read: () => T, waitS: number): Promise<T> => {
  for (let i = 1; ; i++) {
    try {
      return read();
    } catch (e) {
      if (i === 3) throw e;
      await sleep(waitS);
    }
  }
};

interface Run {
  readonly id: number;
  readonly display_title: string;
  readonly status: string;
  readonly conclusion: string | null;
  readonly html_url: string;
}

const POLL_S = 15;
/** A dispatched run shows up within seconds; past this it did not start. */
const START_S = 180;

const findRun = async (repo: string, mark: string): Promise<Run> => {
  for (let t = 0; t < START_S; t += 5) {
    const runs = await patient(() => (JSON.parse(gh([`repos/${repo}/actions/workflows/${WORKFLOW}/runs?event=workflow_dispatch&per_page=50`])) as { workflow_runs: Run[] }).workflow_runs, 5);
    const mine = runs.find((r) => r.display_title === `Mutacje ${mark}`);
    if (mine) return mine;
    await sleep(5);
  }
  throw new Error(`przebieg „Mutacje ${mark}” nie wystartował w ${START_S} s`);
};

const fetchPart = async (repo: string, id: number, name: string, dir: string): Promise<Part | null> => {
  const zip = `${dir}.zip`;
  await patient(() => {
    const fd = openSync(zip, "w");
    try {
      const r = spawnSync("gh", ["api", `repos/${repo}/actions/artifacts/${id}/zip`], { stdio: ["ignore", fd, "pipe"], encoding: "utf8" });
      if (r.status !== 0) throw new Error(`artefakt ${name}: ${r.stderr.trim().slice(0, 300)}`);
    } finally {
      closeSync(fd);
    }
  }, 10);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const u = spawnSync("unzip", ["-q", "-o", zip, "-d", dir], { encoding: "utf8" });
  rmSync(zip, { force: true });
  if (u.status !== 0) throw new Error(`unzip ${name}: ${u.stderr.trim().slice(0, 300)}`);
  const path = join(dir, "mutate.json");
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Part) : null;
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
  const text = encodeSpec(spec);
  if (text.length > SPEC_MAX) throw new Error(`lista mutacji ma po spakowaniu ${text.length} znaków, GitHub przyjmie ${SPEC_MAX}: podziel plik`);
  const repo = process.env.ORKIESTRACJA_REPO ?? repoOf(git(o.root, "remote", "get-url", "origin"));
  const n = machinesFor(spec.mutations.length, o.machines);
  const mark = `${o.sha.slice(0, 8)}-${Date.now().toString(36)}${process.pid.toString(36)}`;
  sendCommit(o.root, o.sha);
  const parts = JSON.stringify(Array.from({ length: n }, (_, i) => i + 1));
  gh(["-X", "POST", `repos/${repo}/actions/workflows/${WORKFLOW}/dispatches`, "-f", "ref=main", "-f", `inputs[sha]=${o.sha}`, "-f", `inputs[znak]=${mark}`, "-f", `inputs[czesci]=${parts}`, "-f", `inputs[lista]=${text}`]);
  let run = await findRun(repo, mark);
  o.say(`GitHub: ${n} maszyn, ${run.html_url}`);
  for (let t0 = Date.now(); run.status !== "completed"; ) {
    if (Date.now() - t0 > o.limitS * 1000) {
      gh(["-X", "POST", `repos/${repo}/actions/runs/${run.id}/cancel`]);
      throw new Error(`przebieg nie skończył się w ${o.limitS} s i został odwołany: ${run.html_url}`);
    }
    await sleep(POLL_S);
    run = await patient(() => JSON.parse(gh([`repos/${repo}/actions/runs/${run.id}`])) as Run, POLL_S);
  }
  const arts = (JSON.parse(await patient(() => gh([`repos/${repo}/actions/runs/${run.id}/artifacts?per_page=100`]), 10)) as { artifacts: { id: number; name: string }[] }).artifacts;
  const got: (Part | null)[] = [];
  for (let k = 1; k <= n; k++) {
    const a = arts.find((x) => x.name === `mutacje-${k}`);
    got.push(a ? await fetchPart(repo, a.id, a.name, join(o.out, `czesc-${k}`)) : null);
  }
  return { ...joinParts(spec, got), url: run.html_url };
};
