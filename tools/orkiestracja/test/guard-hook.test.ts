import { copyFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { git, HERE, run, write } from "./pomoc.ts";
import { cleanup, identity, tempDir } from "./repo.ts";

/**
 * `guard-hook.sh`, the PreToolUse hook for Bash of `.claude/settings.json` (guard of 19.12), fed synthetic hook
 * JSON on stdin: a copy of a script from the scratchpad is denied with the `pnpm` command to use instead, an
 * orchestrator command in a checkout behind origin/main gets a warning, anything else passes; broken input passes
 * (fail open), and without round.sh beside it (before the PR with the commands is merged) only pkill and killall
 * are denied.
 */

const HOOK = join(HERE, "..", "guard-hook.sh");
const SP = "/tmp/claude-0/x/scratchpad";

afterEach(cleanup);

const hook = (input: string, script = HOOK): { status: number; out: Record<string, unknown> | null } => {
  const r = run("bash", ["-c", `printf '%s' "$IN" | bash "$0"`, script], HERE, { IN: input });
  return { status: r.status, out: r.stdout.trim() === "" ? null : (JSON.parse(r.stdout) as Record<string, unknown>) };
};
const call = (command: string, cwd = "/tmp"): string => JSON.stringify({ tool_input: { command }, cwd });
const reason = (o: Record<string, unknown> | null): string => {
  const h = o?.hookSpecificOutput as { permissionDecision?: string; permissionDecisionReason?: string } | undefined;
  return h?.permissionDecision === "deny" ? (h.permissionDecisionReason ?? "") : "";
};

describe("guard-hook.sh", () => {
  it("denies the scratchpad copies with the pnpm command to use, and lets other commands pass", () => {
    expect(reason(hook(call(`bash ${SP}/orkiestracja-kopia/oddaj.sh wt t o.md`)).out)).toContain("pnpm handoff");
    expect(reason(hook(call(`cd /home/user/SpinalTap && bash ${SP}/scal.sh 1903 wt`)).out)).toContain("pnpm after-merge");
    expect(reason(hook(call(`bash ${SP}/oddaj.sh wt t o.md`)).out)).toContain("pnpm handoff");
    expect(reason(hook(call(`bash ${SP}/oddaj-wiele.sh "1|a|b"`)).out)).toContain("--refresh");
    const holds = [`pnpm state --hold 1903 "NIE PRZYJĘTE: G-1517"`, "pnpm state --release 1903", `pnpm state --holds-file ${SP}/wstrzymane.txt --hold 1 x`, "pnpm handoff --keep-body wt t o.md"];
    for (const c of ["pnpm handoff wt t o.md", "ls tools/orkiestracja/scal.sh", `cat ${SP}/scal.sh.przed-1912`, "git status", ...holds]) {
      expect(hook(call(c)), c).toEqual({ status: 0, out: null });
    }
  });

  it("denies pkill and killall as a command anywhere, also without round.sh, and lets kill <PID> and mentions pass", () => {
    const d = tempDir("orkiestracja-hook-");
    const lone = join(d, "guard-hook.sh");
    copyFileSync(HOOK, lone);
    const denied = ["pkill -f tools/dowod", "killall node", "sleep 1; pkill vitest", "true && sudo killall -9 tsc", "a\npkill x", "(pkill x)", "x | pkill -f y"];
    for (const c of denied) {
      expect(reason(hook(call(c)).out), c).toContain("kill <PID>");
      expect(reason(hook(call(c), lone).out), c).toContain("G-1699");
    }
    for (const c of ["kill 1234", "grep pkill docs/x.md", `git commit -m "fix: bez pkill"`, "ls /usr/bin/killall-extra", "echo mypkill x"]) {
      expect(hook(call(c)), c).toEqual({ status: 0, out: null });
    }
  });

  it("warns, without blocking, when an orchestrator command runs in a checkout behind origin/main", () => {
    const d = tempDir("orkiestracja-hook-");
    git(d, "init", "-q", "-b", "main", "repo");
    const repo = join(d, "repo");
    identity(repo);
    write(join(repo, "a.txt"), "a\n");
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "a");
    const old = git(repo, "rev-parse", "HEAD");
    git(repo, "commit", "-q", "--allow-empty", "-m", "b");
    git(repo, "update-ref", "refs/remotes/origin/main", "HEAD");
    git(repo, "checkout", "-q", "--detach", old);
    const warned = hook(call("pnpm -s after-merge --dry-run 42", repo));
    expect(warned.status).toBe(0);
    expect(warned.out?.systemMessage).toMatch(/^Uwaga: checkout .* jest 1 commitów za origin\/main .*pnpm after-merge/);
    expect(reason(warned.out)).toBe("");
    expect(hook(call("pnpm lint", repo)).out).toBeNull();
    git(repo, "checkout", "-q", "main");
    expect(hook(call("pnpm round", repo)).out).toBeNull();
  });

  it("fails open on broken input, and denies no scratchpad copy without round.sh beside it", () => {
    for (const input of ["nie json", "{}", JSON.stringify({ tool_input: {} }), call("pnpm round", "/nie/ma")]) {
      expect(hook(input), input).toEqual({ status: 0, out: null });
    }
    const d = tempDir("orkiestracja-hook-");
    const lone = join(d, "guard-hook.sh");
    copyFileSync(HOOK, lone);
    expect(hook(call(`bash ${SP}/orkiestracja-kopia/scal.sh 1`), lone)).toEqual({ status: 0, out: null });
  });

  it("is registered in .claude/settings.json for Bash beside the hooks that were there, failing open", () => {
    const settings = JSON.parse(readFileSync(join(HERE, "..", "..", "..", ".claude", "settings.json"), "utf8")) as {
      hooks: Record<string, Array<{ matcher?: string; hooks: Array<{ command: string }> }>>;
    };
    expect(Object.keys(settings.hooks).sort()).toEqual(["PreToolUse", "Stop", "SubagentStop", "UserPromptSubmit"]);
    const pre = settings.hooks.PreToolUse![0]!;
    expect(pre.matcher).toBe("Bash");
    expect(pre.hooks[0]!.command).toMatch(/tools\/orkiestracja\/guard-hook\.sh .*\|\| true$/);
  });
});
