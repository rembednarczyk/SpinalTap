import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { atrapa, git, HERE, run, write, type Run } from "./pomoc.ts";
import { cleanup, tempDir } from "./repo.ts";

/**
 * `night.sh`, `refresh-board.py` (moved from the registry branch to main, 19.12) and `state.sh` on files in a
 * temporary directory: the night block put into the state file and taken off, the night log; the board's packs
 * from a registry and the stub's open PRs, written once and then up to date; the state file's PR and agent lines
 * replaced and the journal appended, --dry-run touching nothing. The real state under /root/.claude is never read.
 */

const NIGHT = join(HERE, "..", "night.sh");
const BOARD = join(HERE, "..", "refresh-board.py");
const STATE = join(HERE, "..", "state.sh");

afterEach(cleanup);

describe("night.sh", () => {
  it("puts the night block after the state's first line, logs while on, takes it off and hands the log over", () => {
    const d = tempDir("orkiestracja-noc-");
    const [state, log] = [join(d, "stan.md"), join(d, "noc.md")];
    writeFileSync(state, "# Stan\nreszta\n");
    const env = { NIGHT_STATE: state, NIGHT_LOG: log };
    const night = (...a: string[]): Run => run("bash", [NIGHT, ...a], d, env);
    expect(night("--status").stdout).toBe("night: wyłączony\n");
    expect(night("--log", "x").status).toBe(1);
    const on = night("--night", "--agents", "2");
    expect(on.status, on.stderr).toBe(0);
    const text = readFileSync(state, "utf8").split("\n");
    expect(text.slice(0, 3)).toEqual(["# Stan", "<!-- TRYB-NOCNY -->", expect.stringMatching(/^## TRYB NOCNY \(od /)]);
    expect(text).toContain("- Najwyżej 2 agentów z ciężkimi przebiegami naraz (jeden stale na Lublinie).");
    // 20.12: the night of 19/20.12 left the board 6.5 h unchanged, the block said nothing about it.
    expect(text).toContain("- Tablica kanban: after-merge zawsze z --board; po nowych glitchach pnpm board plan/confirm, najwyżej raz na rundę.");
    expect(night("--status").stdout).toMatch(/^night: włączony\n/);
    expect(night("--log", "Scalone #42").status).toBe(0);
    const off = run("bash", [NIGHT, "--state", state, "--journal", log, "--off"], d);
    expect(off.status, off.stderr).toBe(0);
    expect(off.stdout).toMatch(/Scalone #42/);
    expect(readFileSync(state, "utf8")).toBe("# Stan\nreszta\n");
    expect(existsSync(log)).toBe(false);
    expect(readdirSync(d).filter((f) => f.startsWith("noc-"))).toHaveLength(1);
    expect(night("--bogus").status).toBe(2);
    expect(night("--help").stdout).toMatch(/Składnia: pnpm night /);
  });
});

describe("refresh-board.py", () => {
  it("plans the packs of the registry and the open PRs once, confirms them, and then finds the board up to date", () => {
    const d = tempDir("orkiestracja-tablica-");
    const [reg, stub, state] = [join(d, "reg"), join(d, "stub"), join(d, "tablica")];
    git(d, "init", "-q", reg);
    write(join(reg, "docs/glitches.md"), "# Rejestr\n\n### G-1401 Coś w ruchu\n- Status: otwarte\n- Ważność: S2\n- Pakiet właściciela: packages/sim\n\n### G-1402 Inne\n- Status: później\n- Ważność: S4\n");
    write(join(reg, "docs/glitches-archiwum.md"), "# Archiwum\n\n### G-1300 Stary\n- Status: naprawione (1.12, #1800 scalony)\n");
    atrapa(stub);
    const sha = "a".repeat(40);
    writeFileSync(join(stub, "open.json"), JSON.stringify([{ number: 1905, title: "fix: G-1401 ruch", head: { sha, ref: "feat/a" } }]));
    writeFileSync(join(stub, "pr-1905.json"), JSON.stringify({ mergeable: true, mergeable_state: "clean", body: "Opis\n\n## Dowód\nG-1402" }));
    writeFileSync(join(stub, `checks-${sha}.json`), JSON.stringify({ check_runs: [{ name: "unit", status: "completed", conclusion: "success", id: 1 }] }));
    const env = { PATH: `${join(stub, "bin")}:${process.env.PATH ?? ""}`, GH_STUB: stub, ORKIESTRACJA_REPO: "wlasciciel/repo", BOARD_STATE: join(d, "nie-ten"), ORKIESTRACJA_WSTRZYMANE: join(d, "wstrzymane.txt") };
    const board = (...a: string[]): Run => run("python3", ["-I", BOARD, "--registry", reg, "--state", state, ...a], d, env);
    const plan = board("plan");
    expect(plan.status, plan.stderr).toBe(0);
    const lines = plan.stdout.trimEnd().split("\n");
    expect(lines[0]).toBe("4 zapisów w 1 batch(ach); po każdym udanym: confirm");
    expect((JSON.parse(lines[2]) as Array<{ doc_id: string }>).map((w) => w.doc_id)).toEqual(["g07", "pr", "z06", "board"]);
    const g07 = JSON.parse(readFileSync(join(state, "out", "g07.json"), "utf8")) as { items: Array<{ id: string; status: string; url?: string }> };
    expect(g07.items.map((c) => [c.id, c.status, c.url])).toEqual([
      ["G-1401", "pr", "https://github.com/wlasciciel/repo/pull/1905"],
      ["G-1402", "todo", undefined],
    ]);
    expect(existsSync(join(d, "nie-ten"))).toBe(false);
    expect(board("confirm").stdout).toBe("zapisano 4 dokumentów\n");
    expect(board("plan").stdout).toBe("tablica aktualna, nic do zapisu\n");
    expect(board("--bogus").status).toBe(2);
    expect(board("praca", "x", "sam tytuł").status).toBe(2);
    expect(run("python3", ["-I", BOARD, "--help"], d).stdout).toMatch(/Składnia: pnpm board /);
  });
});

describe("refresh-board.py, the columns (31.12)", () => {
  it("keeps running works in doing, held PRs and views in review, partly fixed glitches in todo, ADRs from the docs", () => {
    const d = tempDir("orkiestracja-kolumny-");
    const [reg, stub, state] = [join(d, "reg"), join(d, "stub"), join(d, "tablica")];
    git(d, "init", "-q", reg);
    const glitch = (n: number, status: string): string => `### G-${n} Coś\n- Status: ${status}\n- Ważność: S3\n`;
    write(join(reg, "docs/glitches.md"), `# R\n\n${glitch(1, "częściowo (1.12)")}\n${glitch(2, "w naprawie")}\n${glitch(3, "w naprawie")}\n${glitch(4, "w PR #1905")}`);
    write(join(reg, "docs/glitches-archiwum.md"), "# Archiwum\n");
    write(join(reg, "docs/adr/README.md"), ["| # | Decyzja | Status |", "|---|---|---|", "| [0001](0001-a.md) | Warstwy | Reguła |",
      "| [0002](0002-b.md) | Coś **ważnego** | Przyjęty; zostają E2 i E3 |", "| [0003](0003-c.md) | Trzecie | Przyjęty; jeszcze nic w kodzie |"].join("\n"));
    write(join(reg, "docs/adr/0001-a.md"), "# ADR-0001: Warstwy\n");
    const table = "| Etap | Zakres | Zależy od |\n|---|---|---|\n| E1 (zrobione 1.12) | a \\| b | nic |\n| E2 | c | E1, zrobione |\n| E3 | d | E2 |\n";
    write(join(reg, "docs/adr/0002-b.md"), `# ADR-0002: Druga\n\n### Etapy, które zostały\n\n${table}\n| Inna | tabela |\n|---|---|\n| x | y |\n\n## Dalej\n`);
    write(join(reg, "docs/adr/0003-c.md"), "# ADR-0003: Trzecia\n");
    write(join(reg, "docs/adr/archiwum/README.md"), "| ADR | Tytuł | Data | Wdrożony |\n|---|---|---|---|\n| [0004](0004-d.md) | Stara | 1.11 | #7 |\n");
    atrapa(stub);
    const sha = "b".repeat(40);
    writeFileSync(join(stub, "open.json"), JSON.stringify([{ number: 1905, title: "fix: G-4", head: { sha, ref: "feat/a" } }]));
    writeFileSync(join(stub, "pr-1905.json"), JSON.stringify({ mergeable: true, mergeable_state: "clean", body: "Opis" }));
    writeFileSync(join(stub, `checks-${sha}.json`), JSON.stringify({ check_runs: [{ name: "unit", status: "completed", conclusion: "success", id: 1 }] }));
    const holds = join(d, "wstrzymane.txt");
    writeFileSync(holds, "1905|kontrola trwa|31.12 00:00 UTC\n");
    const env = { PATH: `${join(stub, "bin")}:${process.env.PATH ?? ""}`, GH_STUB: stub, ORKIESTRACJA_REPO: "wlasciciel/repo", ORKIESTRACJA_WSTRZYMANE: holds };
    const board = (...a: string[]): Run => run("python3", ["-I", BOARD, "--registry", reg, "--state", state, ...a], d, env);
    type Card = { id: string; status: string; tags: string[]; left?: number; url?: string; summary: string; stages?: Array<{ id: string; status: string }> };
    const pack = (name: string): Card[] => (JSON.parse(readFileSync(join(state, "out", `${name}.json`), "utf8")) as { items: Card[] }).items;
    expect(board("praca", "seki", "Nowa Seki", "piąta runda", "ADR-0002:E3", "G-3").stdout).toBe("prace: seki wpisane, razem 1\n");
    expect(board("obejrzyj", "film", "Film", "ruch rąk", "https://example.com/", "od stycznia").status).toBe(0);
    expect(board("plan").status).toBe(0);
    expect(pack("w0").map((c) => [c.id, c.status, c.tags])).toEqual([["seki", "doing", ["ADR-0002", "G-3"]]]);
    expect(pack("v0").map((c) => [c.id, c.status, c.tags, c.url])).toEqual([["film", "review", ["do obejrzenia", "od stycznia"], "https://example.com/"]]);
    expect(pack("pr").map((c) => [c.id, c.status, c.summary])).toEqual([["PR-1905", "review", "Otwarty pull request #1905. Czeka: kontrola trwa"]]);
    expect(pack("g00").map((c) => [c.id, c.status, c.tags])).toEqual([
      ["G-1", "todo", ["S3", "częściowo"]],
      ["G-2", "todo", ["S3", "zaczęte"]],
      ["G-3", "doing", ["S3"]],
      ["G-4", "review", ["PR #1905", "S3"]],
    ]);
    expect(pack("a0").map((c) => [c.id, c.status, c.left, c.tags])).toEqual([
      ["ADR-0001", "done", undefined, ["reguła"]],
      ["ADR-0002", "doing", 2, ["częściowo"]],
      ["ADR-0003", "todo", undefined, ["nie zaczęte"]],
    ]);
    expect(pack("a0")[1]?.stages?.map((s) => [s.id, s.status])).toEqual([["E1", "done"], ["E2", "todo"], ["E3", "doing"]]);
    expect(pack("a1").map((c) => [c.id, c.status])).toEqual([["ADR-0004", "done"]]);
    // The control is over and the work is done: the PR goes to its own column, the ADR back to the queue.
    writeFileSync(holds, "");
    expect(board("praca", "seki").stdout).toBe("prace: seki zdjęte, razem 0\n");
    expect(board("plan").status).toBe(0);
    expect(pack("pr")[0]?.status).toBe("pr");
    expect(pack("a0")[1]?.status).toBe("todo");
  });
});

describe("state.sh", () => {
  it("replaces the PR and agent lines with the time, appends to the journal, and --dry-run writes nothing", () => {
    const d = tempDir("orkiestracja-stan-");
    const [file, journal] = [join(d, "stan.md"), join(d, "dziennik.md")];
    const text = "# Stan\n- PR-y (stare): #1\n- Agenci (stare): a\n- PR-y (drugie): zostaje\n";
    writeFileSync(file, text);
    writeFileSync(journal, "# Dziennik");
    const env = { ORKIESTRACJA_STAN: file, ORKIESTRACJA_DZIENNIK: journal };
    const state = (...a: string[]): Run => run("bash", [STATE, ...a], d, env);
    const dry = state("--dry-run", "--prs", "#2 & #3", "--journal", "j");
    expect(dry.status, dry.stderr).toBe(0);
    expect(dry.stdout).toMatch(/^state: \[dry-run\] .*stan\.md: - PR-y \(\d\d\.\d\d \d\d:\d\d UTC\): #2 & #3\n/);
    expect(readFileSync(file, "utf8")).toBe(text);
    expect(readFileSync(journal, "utf8")).toBe("# Dziennik");
    const r = state("--prs", "#2 & #3 \\ x", "--agents", "b", "--journal", "Scalone #2");
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout.trimEnd().split("\n")).toHaveLength(3);
    expect(readFileSync(file, "utf8")).toMatch(/^# Stan\n- PR-y \(\d\d\.\d\d \d\d:\d\d UTC\): #2 & #3 \\ x\n- Agenci \(\d\d\.\d\d \d\d:\d\d UTC\): b\n- PR-y \(drugie\): zostaje\n$/);
    expect(readFileSync(journal, "utf8")).toMatch(/^# Dziennik\n- \d\d\.\d\d \d\d:\d\d Scalone #2\n$/);
    writeFileSync(file, "# Stan\n");
    const missing = state("--agents", "c");
    expect(missing.status).toBe(2);
    expect(missing.stderr).toContain("nie ma linii „- Agenci (…”");
    expect(state().status).toBe(2);
    expect(state("--help").stdout).toMatch(/Składnia: pnpm state /);
  });

  it("holds a PR after NIE PRZYJĘTE with its reason, replaces a second hold, releases it; no file is an empty list", () => {
    const d = tempDir("orkiestracja-wstrzymane-");
    const holds = join(d, "wstrzymane.txt");
    const state = (...a: string[]): Run => run("bash", [STATE, ...a], d, { ORKIESTRACJA_WSTRZYMANE: join(d, "nie-ten.txt") });
    const when = String.raw`\d\d\.\d\d \d\d:\d\d UTC`;
    expect(state("--holds-file", holds, "--release", "1903").stdout).toBe(`state: #1903 nie był wstrzymany (${holds})\n`);
    expect(existsSync(holds)).toBe(false);
    expect(state("--holds-file", holds, "--hold", "1903", "NIE PRZYJĘTE | niedopałki").status).toBe(0);
    expect(readFileSync(holds, "utf8")).toMatch(/^1903\|NIE PRZYJĘTE \/ niedopałki\|/);
    expect(state("--holds-file", holds, "--hold", "#1900", "inny").status).toBe(0);
    expect(state("--holds-file", holds, "--hold", "1903", "NIE PRZYJĘTE: niedopałki wiszą").status).toBe(0);
    expect(readFileSync(holds, "utf8")).toMatch(new RegExp(`^1900\\|inny\\|${when}\n1903\\|NIE PRZYJĘTE: niedopałki wiszą\\|${when}\n$`));
    const dry = state("--holds-file", holds, "--dry-run", "--release", "1900");
    expect(dry.stdout).toBe(`state: [dry-run] ${holds} -= #1900\n`);
    expect(readFileSync(holds, "utf8")).toMatch(/^1900\|/);
    expect(state("--holds-file", holds, "--release", "1900").stdout).toBe(`state: ${holds} -= #1900\n`);
    expect(readFileSync(holds, "utf8")).toMatch(new RegExp(`^1903\\|NIE PRZYJĘTE: niedopałki wiszą\\|${when}\n$`));
    expect(state("--hold", "1903").status).toBe(2);
    expect(state("--hold", "x", "powód").status).toBe(2);
    expect(existsSync(join(d, "nie-ten.txt"))).toBe(false);
  });
});
