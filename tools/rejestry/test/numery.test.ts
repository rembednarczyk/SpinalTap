import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

// G-1822: `g-new` and `t-new` number past the highest entry of every `origin/*` branch, not only of the files in the
// current directory, and `g-dup` names a number used for two different entries on fresh branches. The registers live
// in a temporary repo whose `refs/remotes/origin/*` are made locally (no network, like the tool itself).
const REJ = join(resolve(import.meta.dirname, "../../.."), "tools/rejestry/rej.py");
const DAY = 86400;
// The user's git config signs commits; the temporary repo must not depend on it.
const ENV = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };

const glitches = (...entries: string[]) => `# Rejestr glitchy\n\n## Otwarte\n\n${entries.map((e) => `### ${e}\n- Status: zgłoszone\n\n`).join("")}### G-132 Smoke quicksave\n- Status: później\n`;
const topo = (...rows: string[]) => `# Topografia\n\n| ID | Miejsce | W grze | W rzeczywistości | Rodzaj | Status |\n|---|---|---|---|---|---|\n${rows.map((r) => `| ${r} | a | b | teren | celowe |\n`).join("")}`;
const LOCAL = { "glitches.md": glitches("G-010 Auto przelatuje przez most"), "glitches-archiwum.md": "# Archiwum\n\n### G-001 Stary\n", "topografia.md": topo("T-001 | Podzamcze, targ"), "backlog.md": "# Backlog\n\n## Następne\n\n1. **Coś.** x\n", "decyzje.md": "# Decyzje\n\n- **D (10.12):** x\n" };

let dirs: string[] = [];
afterEach(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
  dirs = [];
});

function put(dir: string, files: Record<string, string>) {
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, "docs", name), text);
}

function git(dir: string, args: string[], date?: number) {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8", env: date === undefined ? ENV : { ...ENV, GIT_COMMITTER_DATE: `${Math.round(date)} +0000` } });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
}

function registers(): string {
  const dir = mkdtempSync(join(tmpdir(), "rej-num-"));
  dirs.push(dir);
  mkdirSync(join(dir, "docs"));
  put(dir, LOCAL);
  return dir;
}

/** Repo with branches `origin/<name>`: each carries the local registers with `files` over them, committed `age` s ago. */
function repo(branches: Record<string, { files: Record<string, string>; age?: number }>): string {
  const dir = registers();
  git(dir, ["init", "-q"]);
  for (const [name, b] of Object.entries(branches)) {
    put(dir, { ...LOCAL, ...b.files });
    git(dir, ["add", "docs"]);
    git(dir, ["commit", "-q", "--allow-empty", "-m", name], Date.now() / 1000 - (b.age ?? 3600));
    git(dir, ["update-ref", `refs/remotes/origin/${name}`, "HEAD"]);
  }
  put(dir, LOCAL);
  return dir;
}

function rej(cwd: string, ...args: string[]) {
  const r = spawnSync("python3", ["-I", REJ, ...args], { cwd, encoding: "utf8", env: ENV });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

const gNew = (dir: string) => rej(dir, "g-new", "Nowy", "--waznosc", "S4", "--zasieg", "1", "--opis", "o", "--status", "zgłoszone", "--pakiet", "tools");

describe("g-new and t-new number past every origin/* branch (G-1822)", () => {
  it("takes the highest number of a remote branch, not only of the current files", () => {
    const dir = repo({ main: { files: {} }, "fix/pr": { files: { "glitches.md": glitches("G-140 Z gałęzi PR-a"), "topografia.md": topo("T-001 | Podzamcze, targ", "T-009 | Plac") } } });
    const g = gNew(dir);
    expect(g.out).toBe("G-141\n");
    expect(g.err).toBe("");
    expect(readFileSync(join(dir, "docs/glitches.md"), "utf8")).toContain("### G-141 Nowy\n");
    expect(rej(dir, "t-new", "Gdzie", "w grze", "w Lublinie", "teren", "zgłoszone").out).toBe("T-010\n");
  });

  it("counts the archive of a remote branch too", () => {
    const dir = repo({ "rejestr-1": { files: { "glitches-archiwum.md": "# Archiwum\n\n### G-150 Zamknięty na gałęzi\n" } } });
    expect(gNew(dir).out).toBe("G-151\n");
  });

  it("keeps the current files' number when they are ahead of the branches", () => {
    const dir = repo({ main: { files: { "glitches.md": glitches("G-020 Stary") } } });
    expect(gNew(dir).out).toBe("G-133\n");
  });

  it("without a repo numbers from the current files and warns on stderr", () => {
    const dir = registers();
    const g = gNew(dir);
    expect(g.code).toBe(0);
    expect(g.out).toBe("G-133\n");
    expect(g.err).toContain("uwaga: numer G tylko z bieżących plików");
    expect(rej(dir, "t-new", "Gdzie", "w grze", "w Lublinie", "teren", "zgłoszone").out).toBe("T-002\n");
  });
});

describe("g-dup: one number, two entries on two branches (G-1822)", () => {
  it("names a G number with different titles on two branches", () => {
    const dir = repo({ "fix/a": { files: { "glitches.md": glitches("G-140 Auto wjeżdża w latarnię") } }, "fix/b": { files: { "glitches.md": glitches("G-140 Pieszy stoi w ławce") } } });
    const r = rej(dir, "g-dup");
    expect(r.code).toBe(1);
    expect(r.out).toContain("G-140: „Auto wjeżdża w latarnię” (origin/fix/a) ≠ „Pieszy stoi w ławce” (origin/fix/b)\n");
    expect(r.out).toContain("g-dup: 1 numerów");
  });

  it("is silent for the same entry on two branches", () => {
    const same = { "glitches.md": glitches("G-140 Auto wjeżdża w latarnię"), "topografia.md": topo("T-001 | Podzamcze, targ", "T-005 | Plac") };
    const r = rej(repo({ "fix/a": { files: same }, "fix/b": { files: same } }), "g-dup");
    expect(r.code).toBe(0);
    expect(r.out).toBe("g-dup: 0 numerów z różnymi tytułami w gałęziach origin/* z 3 dni (stan ostatniego fetch)\n");
  });

  it("names a T row number with different places on two branches", () => {
    const r = rej(repo({ "fix/a": { files: { "topografia.md": topo("T-001 | Podzamcze, targ", "T-005 | Plac Litewski") } }, "fix/b": { files: { "topografia.md": topo("T-001 | Podzamcze, targ", "T-005 | Most Kułaka") } } }), "g-dup");
    expect(r.code).toBe(1);
    expect(r.out).toContain("T-005: „Plac Litewski” (origin/fix/a) ≠ „Most Kułaka” (origin/fix/b)\n");
  });

  // SAME_TITLE 0.5: 3 of 5 words kept (0.6) is the same entry retitled, 2 of 5 (0.4) is another entry.
  it.each([
    ["a retitled entry (3 of 5 words)", "G-140 jeden dwa trzy cztery pięć", "G-140 jeden dwa trzy sześć siedem", 0],
    ["another entry (2 of 5 words)", "G-140 jeden dwa trzy cztery pięć", "G-140 jeden dwa osiem sześć siedem", 1],
  ])("tells %s apart by word similarity", (_, a, b, code) => {
    const dir = repo({ "fix/a": { files: { "glitches.md": glitches(a) } }, "fix/b": { files: { "glitches.md": glitches(b) } } });
    expect(rej(dir, "g-dup").code).toBe(code);
  });

  // FRESH_DAYS 3: a branch with its last commit 3 days minus an hour ago counts, 3 days plus an hour ago does not.
  it.each([
    [3 * DAY - 3600, 1],
    [3 * DAY + 3600, 0],
  ])("checks branches committed in the last 3 days (age %i s)", (age, code) => {
    const dir = repo({ "fix/a": { files: { "glitches.md": glitches("G-140 Auto wjeżdża w latarnię") } }, "fix/stara": { files: { "glitches.md": glitches("G-140 Pieszy stoi w ławce") }, age } });
    expect(rej(dir, "g-dup").code).toBe(code);
  });

  it("refuses to run outside a repo", () => {
    const r = rej(registers(), "g-dup");
    expect(r.code).not.toBe(0);
    expect(r.err).toContain("g-dup: git niedostępny albo katalog poza repo");
  });
});
