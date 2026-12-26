/**
 * A run of one of the repository's `workflow_dispatch` workflows on GitHub's machines, from start to
 * its files on this disk: the mutations (`ci.ts`) and the photos (`tools/zdjecia`).
 */
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, rmSync } from "node:fs";
import { join } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";
import { git } from "./copies.ts";

/** GitHub takes 65 535 characters of inputs; the rest is for the other fields. */
export const INPUT_MAX = 60_000;
/** A free account runs 20 jobs at once; a pull request's CI needs some of them. */
export const MACHINES_MAX = 12;
export const MACHINES_DEFAULT = 8;

export const pack = (value: unknown): string => gzipSync(JSON.stringify(value), { level: 9 }).toString("base64");
export const unpack = (text: string): unknown => JSON.parse(gunzipSync(Buffer.from(text, "base64")).toString("utf8"));

/** Part `k` of `n` (from 1): every n-th, so slow neighbours in the file spread over the machines. */
export const partOf = <T>(xs: readonly T[], k: number, n: number): T[] => xs.filter((_, i) => i % n === k - 1);

/** The branch that holds every commit sent; it is never merged. */
export const BRANCH = "proby/mutacje";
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
      tip = git(root, "commit-tree", `${sha}^{tree}`, "-p", there, "-p", sha, "-m", `chore: ${sha.slice(0, 8)} do przebiegu na GitHubie`).trim();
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

const findRun = async (repo: string, workflow: string, title: string): Promise<Run> => {
  for (let t = 0; t < START_S; t += 5) {
    const runs = await patient(() => (JSON.parse(gh([`repos/${repo}/actions/workflows/${workflow}/runs?event=workflow_dispatch&per_page=50`])) as { workflow_runs: Run[] }).workflow_runs, 5);
    const mine = runs.find((r) => r.display_title === title);
    if (mine) return mine;
    await sleep(5);
  }
  throw new Error(`przebieg „${title}” nie wystartował w ${START_S} s`);
};

const fetchArtifact = async (repo: string, id: number, name: string, dir: string): Promise<void> => {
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
};

export interface RemoteOptions {
  readonly root: string;
  /** The commits the machines check out; the first one names the run. */
  readonly shas: readonly string[];
  readonly workflow: string;
  /** The run's title is this and the mark of the call. */
  readonly title: string;
  readonly inputs: Readonly<Record<string, string>>;
  readonly parts: number;
  /** The artifact of part `k` is `<artifact>-<k>`; its files go to `<out>/czesc-<k>`. */
  readonly artifact: string;
  readonly out: string;
  /** The wait for the whole run. */
  readonly limitS: number;
  readonly say: (line: string) => void;
}

/** Sends the commits, starts the workflow, waits and brings the parts' files; null for a part that left none. */
export const runRemote = async (o: RemoteOptions): Promise<{ parts: (string | null)[]; url: string }> => {
  const repo = process.env.ORKIESTRACJA_REPO ?? repoOf(git(o.root, "remote", "get-url", "origin"));
  const mark = `${o.shas[0]!.slice(0, 8)}-${Date.now().toString(36)}${process.pid.toString(36)}`;
  for (const [name, value] of Object.entries(o.inputs)) if (value.length > INPUT_MAX) throw new Error(`${name}: ${value.length} znaków po spakowaniu, GitHub przyjmie ${INPUT_MAX}; podziel plik`);
  for (const sha of o.shas) sendCommit(o.root, sha);
  const inputs = { ...o.inputs, znak: mark, czesci: JSON.stringify(Array.from({ length: o.parts }, (_, i) => i + 1)) };
  gh(["-X", "POST", `repos/${repo}/actions/workflows/${o.workflow}/dispatches`, "-f", "ref=main", ...Object.entries(inputs).flatMap(([k, v]) => ["-f", `inputs[${k}]=${v}`])]);
  let run = await findRun(repo, o.workflow, `${o.title} ${mark}`);
  o.say(`GitHub: ${o.parts} maszyn, ${run.html_url}`);
  for (const t0 = Date.now(); run.status !== "completed"; ) {
    if (Date.now() - t0 > o.limitS * 1000) {
      gh(["-X", "POST", `repos/${repo}/actions/runs/${run.id}/cancel`]);
      throw new Error(`przebieg nie skończył się w ${o.limitS} s i został odwołany: ${run.html_url}`);
    }
    await sleep(POLL_S);
    run = await patient(() => JSON.parse(gh([`repos/${repo}/actions/runs/${run.id}`])) as Run, POLL_S);
  }
  const arts = (JSON.parse(await patient(() => gh([`repos/${repo}/actions/runs/${run.id}/artifacts?per_page=100`]), 10)) as { artifacts: { id: number; name: string }[] }).artifacts;
  const parts: (string | null)[] = [];
  for (let k = 1; k <= o.parts; k++) {
    const a = arts.find((x) => x.name === `${o.artifact}-${k}`);
    const dir = join(o.out, `czesc-${k}`);
    if (a) await fetchArtifact(repo, a.id, a.name, dir);
    parts.push(a ? dir : null);
  }
  return { parts, url: run.html_url };
};
