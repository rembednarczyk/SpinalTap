import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Shared by the tests of tools/orkiestracja: processes, git, files and the `gh` stub's log. */

export const HERE = dirname(fileURLToPath(import.meta.url));

export interface Run {
  status: number;
  stdout: string;
  stderr: string;
}

/** A script that never ends (a broken wait loop) is killed after 60 s and fails its test, not the whole file. */
export const run = (cmd: string, args: string[], cwd: string, env: Record<string, string> = {}): Run => {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, ...env }, timeout: 60_000, killSignal: "SIGKILL" });
  return { status: r.status ?? -1, stdout: r.stdout, stderr: r.stderr };
};

export const git = (cwd: string, ...args: string[]): string => {
  const r = run("git", args, cwd);
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

export const write = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

/** The `gh` stub (`gh-atrapa.sh`) as `<stub>/bin/gh`; it answers from files in `stub`. */
export const atrapa = (stub: string): void => {
  mkdirSync(join(stub, "bin"), { recursive: true });
  copyFileSync(join(HERE, "gh-atrapa.sh"), join(stub, "bin", "gh"));
  chmodSync(join(stub, "bin", "gh"), 0o755);
};

export interface Call {
  m: string;
  ep: string;
  a: string[];
}

/** Every `gh` call the stub logged. */
export const calls = (fx: { stub: string }): Call[] =>
  existsSync(join(fx.stub, "log"))
    ? readFileSync(join(fx.stub, "log"), "utf8").trim().split("\n").map((l) => JSON.parse(l) as Call)
    : [];
