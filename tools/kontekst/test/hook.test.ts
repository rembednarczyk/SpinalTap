import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

/**
 * The context probe's `SubagentStop` hook (ADR-0122 P6): the hook's JSON on stdin, one line appended to the
 * diary, nothing on stdout and exit 0 whatever happens (a failing probe never keeps an agent from stopping).
 * The last case runs the command exactly as `.claude/settings.json` has it.
 */

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const HOOK = fileURLToPath(new URL("../hook.py", import.meta.url));
const FIXTURES = fileURLToPath(new URL("./fixtures", import.meta.url));
const WZORZEC = join(FIXTURES, "agent-wzorzec.jsonl");
const LINE = "wzorzec (feature-builder): czytane na starcie 9,8 tys. / budżet 30,0 tys.; tury 9, 0,25 mln; Kontekst: w normie | Stub zadania";

const dirs: string[] = [];
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

const tmp = (): string => {
  const d = mkdtempSync(join(tmpdir(), "kontekst-hook-"));
  dirs.push(d);
  return d;
};

const hook = (input: string, diary: string, cmd = ["python3", "-I", HOOK], env: Record<string, string> = {}) => {
  const r = spawnSync(cmd[0], cmd.slice(1), { input, encoding: "utf8", env: { ...process.env, KONTEKST_DZIENNIK: diary, ...env } });
  return { status: r.status, stdout: r.stdout };
};

const lines = (diary: string): string[] => readFileSync(diary, "utf8").trimEnd().split("\n");
const STAMP = /^- \d{4}-\d\d-\d\d \d\d:\d\d /;

describe("tools/kontekst/hook.py", () => {
  it("appends one line for the agent of `agent_transcript_path`", () => {
    const diary = join(tmp(), "sub", "dziennik.md");
    const input = JSON.stringify({ hook_event_name: "SubagentStop", agent_id: "wzorzec", agent_type: "feature-builder", agent_transcript_path: WZORZEC });
    expect(hook(input, diary)).toEqual({ status: 0, stdout: "" });
    expect(hook(input, diary).status).toBe(0);
    const got = lines(diary);
    expect(got).toHaveLength(2);
    for (const l of got) {
      expect(l).toMatch(STAMP);
      expect(l.replace(STAMP, "")).toBe(LINE);
    }
  });

  it("finds the transcript from the session's `transcript_path` and `agent_id` when the path is missing", () => {
    const d = tmp();
    const sub = join(d, "sesja", "subagents");
    mkdirSync(sub, { recursive: true });
    copyFileSync(WZORZEC, join(sub, "agent-wzorzec.jsonl"));
    copyFileSync(join(FIXTURES, "agent-wzorzec.meta.json"), join(sub, "agent-wzorzec.meta.json"));
    const diary = join(d, "dziennik.md");
    const input = JSON.stringify({ hook_event_name: "SubagentStop", agent_id: "wzorzec", transcript_path: join(d, "sesja.jsonl") });
    expect(hook(input, diary)).toEqual({ status: 0, stdout: "" });
    expect(lines(diary)[0].replace(STAMP, "")).toBe(LINE);
  });

  it.each([
    ["broken JSON", "nie json", "agent ?: błąd sondy: JSONDecodeError"],
    ["a missing transcript", JSON.stringify({ agent_id: "zaginiony", agent_transcript_path: "/nie/ma/agent-zaginiony.jsonl" }), "agent zaginiony: błąd sondy: FileNotFoundError"],
    ["no agent at all", "{}", "agent ?: błąd sondy: ValueError"],
  ])("writes the probe's error for %s and still exits 0", (_name, input, text) => {
    const diary = join(tmp(), "dziennik.md");
    expect(hook(input, diary)).toEqual({ status: 0, stdout: "" });
    expect(lines(diary)).toHaveLength(1);
    expect(lines(diary)[0].replace(STAMP, "")).toContain(text);
  });

  it("exits 0 when the diary cannot be written", () => {
    const d = tmp();
    expect(hook(JSON.stringify({ agent_transcript_path: WZORZEC }), d)).toEqual({ status: 0, stdout: "" });
  });

  it("runs as configured in .claude/settings.json, and exits 0 from a checkout without the hook", () => {
    const settings = JSON.parse(readFileSync(join(ROOT, ".claude", "settings.json"), "utf8")) as {
      hooks: Record<string, { hooks: { type: string; command: string; timeout: number }[] }[]>;
    };
    const [entry] = settings.hooks.SubagentStop[0].hooks;
    expect(entry.type).toBe("command");
    expect(entry.timeout).toBe(30);
    const diary = join(tmp(), "dziennik.md");
    const input = JSON.stringify({ agent_transcript_path: WZORZEC });
    expect(hook(input, diary, ["bash", "-c", entry.command], { CLAUDE_PROJECT_DIR: ROOT })).toEqual({ status: 0, stdout: "" });
    expect(lines(diary)[0].replace(STAMP, "")).toBe(LINE);
    const r = spawnSync("bash", ["-c", entry.command], { input, encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: tmp() } });
    expect(r.status).toBe(0);
    expect(r.stdout).toBe("");
  });
});
