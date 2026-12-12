import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

/**
 * The context probe (ADR-0121 (e)) on a synthetic transcript with the harness's structure: turns,
 * read at the start, the top source of carried cost and the four thresholds, each lit just above
 * its bound and dark at it (decision of 12.12: widening a bound or dropping a guard fails a test).
 */

const TOOL = fileURLToPath(new URL("../kontekst.py", import.meta.url));
const FIXTURES = fileURLToPath(new URL("./fixtures", import.meta.url));
const AGENTS = join(FIXTURES, "agenci");
const WZORZEC = join(FIXTURES, "agent-wzorzec.jsonl");

const run = (args: string[]): string => execFileSync("python3", ["-I", TOOL, ...args], { encoding: "utf8" });
const runJson = <T>(args: string[]): T => JSON.parse(run([...args, "--json"])) as T;

interface Report {
  tury: number;
  tokeny: number;
  po_wagach: number;
  kompakcje: number;
  budzet: number | null;
  start: { tura: number; czytane: number; praca: string } | null;
  zrodla: { zrodlo: string; n: number; jednorazowo: number; skumulowane: number }[];
  tury_czekania: number;
  duze_wyniki: { zrodlo: string; tokeny: number }[];
  pelne_odczyty: Record<string, number>;
  flagi: string[];
}

const dirs: string[] = [];
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

interface Bounds {
  /** Context added before the first edit, in tokens. */
  start: number;
  /** Characters of one big tool result (2 characters a token). */
  resultChars: number;
  /** Turns spent waiting (`sleep 60; tail …`). */
  waits: number;
  /** Full reads of one file of 600 tokens. */
  fullReads: number;
}

/** A transcript in the harness's format: one assistant line per block, results as user lines. */
function transcript(id: string, b: Bounds): string {
  const dir = mkdtempSync(join(tmpdir(), "kontekst-test-"));
  dirs.push(dir);
  const lines: object[] = [{ type: "user", message: { role: "user", content: "Stub briefu." } }];
  let turn = 0;
  const call = (usage: [number, number, number, number], name: string, input: object, chars: number): void => {
    const id = `m${turn}`;
    const tid = `t${turn}`;
    turn += 1;
    const [i, cc, cr, o] = usage;
    const u = { input_tokens: i, cache_creation_input_tokens: cc, cache_read_input_tokens: cr, output_tokens: o };
    lines.push({ type: "assistant", message: { id, role: "assistant", usage: u, content: [{ type: "tool_use", id: tid, name, input }] } });
    lines.push({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: tid, content: "x".repeat(chars) }] } });
  };
  const idle: [number, number, number, number] = [1, 100, 25000, 10];
  call([1, 20000, 5000, 10], "Bash", { command: "cat docs/duzy.md" }, b.resultChars);
  for (let n = 0; n < b.fullReads; n++) call(idle, "Read", { file_path: "/home/user/SpinalTap/docs/powtorka.md" }, 1200);
  for (let n = 0; n < 3; n++) call(idle, "Bash", { command: "cat /tmp/claude-0/s/scratchpad/x/stan.exit" }, 10);
  for (let n = 0; n < b.waits; n++) call(idle, "Bash", { command: "sleep 60; tail -3 /tmp/claude-0/s/scratchpad/x/test.log" }, 300);
  call([1, b.start, 25000, 10], "Edit", { file_path: "/home/user/SpinalTap/packages/sim/src/a.ts" }, 50);
  const path = join(dir, `agent-${id}.jsonl`);
  writeFileSync(path, lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
  writeFileSync(join(dir, `agent-${id}.meta.json`), JSON.stringify({ agentType: "probny", description: "Stub", finished: true }));
  return path;
}

describe("the context probe on the sample transcript", () => {
  const rep = runJson<Report>([WZORZEC]);

  it("counts the turns, the tokens and the compaction", () => {
    expect(rep.tury).toBe(9);
    expect(rep.tokeny).toBe(254089);
    expect(rep.po_wagach).toBeCloseTo(96739.7, 1);
    expect(rep.kompakcje).toBe(1);
  });

  it("ends the start at the first edit in the repo, past the read of the brief in the scratchpad", () => {
    expect(rep.start).toMatchObject({ tura: 3, czytane: 9803, praca: "Edit packages/sim/src/a.ts" });
  });

  it("reads the role's start budget from its definition", () => {
    expect(rep.budzet).toBe(30000);
  });

  it("ranks the sources by tokens times the turns that carry them, cut at the compaction", () => {
    expect(rep.zrodla[0]).toEqual({ zrodlo: "Read docs/agenci-zasady.md", n: 2, jednorazowo: 4000, skumulowane: 14000, udzial: 14000 / 254089 });
    expect(rep.zrodla.map((s) => s.zrodlo)).toEqual([
      "Read docs/agenci-zasady.md",
      "Read scratchpad/brief.md",
      "Read packages/sim/src/a.ts",
      "grep packages/sim/src/a.ts",
      "git diff --stat",
    ]);
  });

  it("finds one waiting turn, two full reads and no flag", () => {
    expect(rep.tury_czekania).toBe(1);
    expect(rep.pelne_odczyty).toEqual({ "docs/agenci-zasady.md": 2, "scratchpad/brief.md": 1 });
    expect(rep.flagi).toEqual([]);
    expect(run([WZORZEC])).toContain("Kontekst: w normie");
  });
});

describe("the four thresholds of ADR-0121 (e)", () => {
  const above = runJson<Report>([transcript("ponad", { start: 20001, resultChars: 20002, waits: 6, fullReads: 3 }), "--agenci", AGENTS]);
  const at = runJson<Report>([transcript("na-progu", { start: 20000, resultChars: 20000, waits: 5, fullReads: 2 }), "--agenci", AGENTS]);

  it("lights each flag just above its bound", () => {
    expect(above.budzet).toBe(20000);
    expect(above.start?.czytane).toBe(20001);
    expect(above.duze_wyniki).toEqual([{ zrodlo: "cat docs/duzy.md", tokeny: 10001, tura: 0 }]);
    expect(above.tury_czekania).toBe(6);
    expect(above.flagi.map((f) => f.split(" (")[0])).toEqual([
      "start ponad budżet",
      "wynik ponad 10 tys.",
      "czekanie ponad 5 tur",
      "pełny odczyt ponad 2 razy",
    ]);
  });

  it("keeps every flag dark at its bound, and skips full reads of tiny state files", () => {
    expect(at.start?.czytane).toBe(20000);
    expect(at.duze_wyniki).toEqual([]);
    expect(at.tury_czekania).toBe(5);
    expect(at.pelne_odczyty["docs/powtorka.md"]).toBe(2);
    expect(at.pelne_odczyty["scratchpad/x/stan.exit"]).toBeUndefined();
    expect(at.flagi).toEqual([]);
  });

  it("prints the flags on one line for the orchestrator's note", () => {
    const line = run([transcript("linia", { start: 20001, resultChars: 20002, waits: 6, fullReads: 3 }), "--agenci", AGENTS]).trim().split("\n").at(-1);
    expect(line).toMatch(/^Kontekst: start ponad budżet \(20,0 tys\. > 20,0 tys\.\); wynik ponad 10 tys\..*; czekanie ponad 5 tur \(6\); pełny odczyt ponad 2 razy \(docs\/powtorka\.md: 3\)$/);
  });
});

describe("the summary of the last finished agents", () => {
  it("gives the medians and the flag counts per type", () => {
    const dir = mkdtempSync(join(tmpdir(), "kontekst-ostatnie-"));
    dirs.push(dir);
    copyFileSync(WZORZEC, join(dir, "agent-wzorzec.jsonl"));
    copyFileSync(join(FIXTURES, "agent-wzorzec.meta.json"), join(dir, "agent-wzorzec.meta.json"));
    for (const [id, start] of [["a", 20001], ["b", 10000]] as const) {
      const src = transcript(id, { start, resultChars: 100, waits: 0, fullReads: 0 });
      copyFileSync(src, join(dir, `agent-${id}.jsonl`));
      copyFileSync(src.replace(/\.jsonl$/, ".meta.json"), join(dir, `agent-${id}.meta.json`));
    }
    const out = runJson<{ agenci: number; typy: { typ: string; n: number; czytane_med: number; flagi: Record<string, number>; w_normie: number }[] }>(["--ostatnie", "3", "--katalog", dir, "--agenci", AGENTS]);
    expect(out.agenci).toBe(3);
    const probny = out.typy.find((t) => t.typ === "probny");
    expect(probny).toMatchObject({ n: 2, czytane_med: 15000.5, w_normie: 1, flagi: { "start ponad budżet": 1 } });
    expect(out.typy.find((t) => t.typ === "feature-builder")).toMatchObject({ n: 1, w_normie: 1 });
  });
});
