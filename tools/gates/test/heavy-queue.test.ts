import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

/* The machine's two slots for heavy work (`tools/heavy.sh`) go to whoever came first (G-2090). */

const HEAVY = resolve(import.meta.dirname, "../../heavy.sh");
const dirs: string[] = [];
const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const until = async (what: () => boolean): Promise<void> => {
  while (!what()) await sleep(5);
};

const machine = () => {
  const dir = mkdtempSync(join(tmpdir(), "heavy-"));
  dirs.push(dir);
  const env: NodeJS.ProcessEnv = { ...process.env, SEKI_HEAVY_DIR: dir, SEKI_HEAVY_LOG: join(dir, "log"), SEKI_HEAVY_POLL: "0.02" };
  for (const k of ["SEKI_HEAVY_SLOT", "SEKI_HEAVY_MERGE", "SEKI_HEAVY_TICKET"]) delete env[k];
  const start = (script: string) => {
    const child = spawn("bash", [HEAVY, "bash", "-c", script], { env, cwd: dir, stdio: "ignore" });
    return { child, code: new Promise<number | null>((done) => child.on("exit", done)) };
  };
  const has = (f: string): boolean => existsSync(join(dir, f));
  const waiting = (): string[] => (has("seki-heavy.queue") ? readdirSync(join(dir, "seki-heavy.queue")) : []);
  /** Holds a slot until the file `free-<name>` is there, or the directory gone with a test that failed. */
  const holder = async (name: string) => {
    const h = start(`touch on-${name}; while [ -e on-${name} ] && [ ! -e free-${name} ]; do sleep 0.01; done`);
    await until(() => has(`on-${name}`));
    return h;
  };
  const free = (name: string): void => writeFileSync(join(dir, `free-${name}`), "");
  return { dir, start, holder, free, waiting, order: (): string => readFileSync(join(dir, "order"), "utf8") };
};

afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("the queue for the heavy slots (G-2090)", () => {
  it("serves them in the order they came, one slot free or both, and leaves no ticket behind", async () => {
    const m = machine();
    const held = [await m.holder("a"), await m.holder("b")];
    const waiters = [];
    for (let i = 0; i < 6; i++) {
      waiters.push(m.start(`printf ${i} >> order; exit ${i}`));
      await until(() => m.waiting().length === i + 1);
    }
    m.free("a");
    expect(await Promise.all(waiters.map((w) => w.code))).toEqual([0, 1, 2, 3, 4, 5]);
    m.free("b");
    await Promise.all(held.map((h) => h.code));
    expect(m.order()).toBe("012345");
    expect(m.waiting()).toEqual([]);
  });

  it("does not wait for one that died in the queue, killed outright or its number taken by another process", async () => {
    const m = machine();
    const held = [await m.holder("a"), await m.holder("b")];
    const dead = m.start("printf dead >> order");
    await until(() => m.waiting().length === 1);
    dead.child.kill("SIGKILL");
    await dead.code;
    // A ticket older still, of a process that lives but began at another time.
    writeFileSync(join(m.dir, "seki-heavy.queue", `1.${process.pid}.1`), "");
    const next = m.start("printf next >> order");
    m.free("a");
    expect(await next.code).toBe(0);
    m.free("b");
    await Promise.all(held.map((h) => h.code));
    expect(m.order()).toBe("next");
    expect(m.waiting()).toEqual([]);
  });
});
