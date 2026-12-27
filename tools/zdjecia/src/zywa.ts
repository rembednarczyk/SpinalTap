/**
 * The process of `pnpm podglad`: one game kept open. Every order first brings it up to the sources on
 * the disk, by new shader texts where that is enough and by a build and a new start where it is not.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { freemem } from "node:os";
import { join, resolve } from "node:path";
import { openGame, setHour, shoot, type Game } from "./game.ts";
import { setAsleep, swapTexts } from "./podmiana.ts";
import { openArena, strip, type StripOrder } from "./pasek.ts";
import { picturesOf } from "./run.ts";
import { parsePlan } from "./spec.ts";
import { changedOutsideText, openTextReader, readSources, type Sources, type TextReader, type Texts } from "./teksty.ts";

/** An open game takes 4.6 GB; what is left has to carry the other work on the machine. */
export const FREE_GB = 7;
/** The arena without the city takes less. */
export const ARENA_FREE_GB = 3;
/** An open game nobody asks anything gives its memory back. */
const IDLE_MS = 30 * 60_000;

export interface Order {
  readonly plan: unknown;
  /** Strips of the arena instead of the plan's photos. */
  readonly arena: StripOrder | null;
  readonly out: string;
  /** Take the shader texts only, though something else changed too. */
  readonly textsOnly: boolean;
}

export interface State {
  readonly pid: number;
  readonly port: number;
}
export const statePath = (root: string): string => join(root, "reports/podglad/stan.json");

/** A page the process keeps open: the game with some parameters, or the arena. */
interface Page {
  readonly key: string;
  readonly open: (dist: string) => Promise<Game>;
  /** Free memory it needs to start, GB. */
  readonly free: number;
  /** The game's clock; the arena takes the hour with each situation. */
  readonly hour: number | null;
}

interface Open {
  readonly game: Game;
  readonly key: string;
  hour: number | null;
  /** What the page is made of now. */
  sources: Sources;
  texts: Texts;
}

export type Step = { readonly kind: "nic" } | { readonly kind: "podmiana"; readonly pairs: { name: string; from: string; to: string }[] } | { readonly kind: "start"; readonly why: string };

/** What the open game needs to match the sources. */
export const stepOf = (was: { sources: Sources; texts: Texts }, is: { sources: Sources; texts: Texts }, textsOnly: boolean): Step => {
  const other = textsOnly ? [] : changedOutsideText(was.sources, is.sources);
  if (other.length > 0) return { kind: "start", why: `zmiana poza tekstem shaderów: ${other.slice(0, 4).join(", ")}${other.length > 4 ? ` i ${other.length - 4} innych` : ""}` };
  const names = [...new Set([...was.texts.keys(), ...is.texts.keys()])];
  const missing = names.filter((n) => !was.texts.has(n) || !is.texts.has(n));
  if (missing.length > 0) return { kind: "start", why: `inny zestaw shaderów: ${missing.join(", ")}` };
  const pairs = names.filter((n) => was.texts.get(n) !== is.texts.get(n)).map((name) => ({ name, from: was.texts.get(name)!, to: is.texts.get(name)! }));
  return pairs.length > 0 ? { kind: "podmiana", pairs } : { kind: "nic" };
};

/** Whether the page is gone: the machine's memory is shared, and past its limit the system ends the largest program, which is the game. */
export const pageLost = (e: unknown): boolean => /crashed|(page|context|browser) has been closed/i.test(e instanceof Error ? e.message : "");

class Preview {
  #open: Open | null = null;
  #reader: TextReader | null = null;
  readonly #root: string;
  constructor(root: string) {
    this.#root = root;
  }

  async run(o: Order, say: (line: string) => void): Promise<boolean> {
    const { arena } = o;
    const plan = arena ? null : parsePlan(o.plan, null);
    if (plan && plan.scripts.length > 0) throw new Error("skrypty: tylko w pnpm zdjecia");
    mkdirSync(o.out, { recursive: true });
    const sources = readSources(this.#root);
    this.#reader ??= await openTextReader(this.#root);
    const is = { sources, texts: await this.#reader.read(sources) };
    try {
      if (arena) {
        const page: Page = { key: JSON.stringify(["arena", arena.params, arena.size]), open: (dist) => openArena(dist, arena.params, arena.situations[0]!, arena.size, say), free: ARENA_FREE_GB, hour: null };
        return await this.#take(page, arena.situations.map((name) => ({ name, take: (g) => strip(g.page, name, arena.hour, arena.size) })), is, o, say);
      }
      for (const p of plan!.photos) {
        const page: Page = { key: JSON.stringify([p.params, p.size]), open: (dist) => openGame(dist, p.params, p.hour, p.size, say), free: FREE_GB, hour: p.hour };
        if (!(await this.#take(page, picturesOf(p).map(({ name, camera }) => ({ name, take: (g) => shoot(g.page, camera) })), is, o, say))) return false;
      }
    } finally {
      if (this.#open) await setAsleep(this.#open.game.page, true);
    }
    return true;
  }

  /** The pictures of one page into the order's folder; false when the new texts do not compile. */
  async #take(p: Page, pictures: readonly { readonly name: string; readonly take: (game: Game) => Promise<Buffer> }[], is: { sources: Sources; texts: Texts }, o: Order, say: (line: string) => void): Promise<boolean> {
    const again = () => this.#start(p, is, "strona padła, zwykle z braku pamięci", say);
    let game = await this.#ready(p, is, o.textsOnly, say).catch((e: unknown) => (this.#open && pageLost(e) ? again() : Promise.reject(e as Error)));
    if (!game) return false;
    for (const { name, take } of pictures) {
      const from = Date.now();
      const file = join(o.out, `${name}.png`);
      const picture = await take(game).catch(async (e: unknown) => {
        if (!pageLost(e)) throw e;
        game = await again();
        return take(game);
      });
      writeFileSync(file, picture);
      say(`${file}  ${seconds(from)}`);
    }
    return true;
  }

  /** The page up to date and awake; null: the new texts do not compile. */
  async #ready(p: Page, is: { sources: Sources; texts: Texts }, textsOnly: boolean, say: (line: string) => void): Promise<Game | null> {
    const open = this.#open;
    const step: Step = !open ? { kind: "start", why: "nie ma otwartej gry" } : open.key !== p.key ? { kind: "start", why: "inna strona, parametry albo rozmiar" } : stepOf(open, is, textsOnly);
    if (!open || step.kind === "start") return this.#start(p, is, step.kind === "start" ? step.why : "", say);
    await setAsleep(open.game.page, false);
    if (step.kind === "podmiana") {
      const from = Date.now();
      const r = await swapTexts(open.game.page, step.pairs);
      if (r.errors.length > 0) {
        say(`shader się nie kompiluje, gra została na poprzednim:\n${r.errors.join("\n")}`);
        return null;
      }
      say(`podmiana ${step.pairs.map((x) => x.name).join(", ")}: ${r.programs} programów, ${seconds(from)}`);
      if (r.unused.length > 0) say(`uwaga: na tej stronie nic nie używa ${r.unused.join(", ")} (inne parametry albo inne miejsce)`);
      open.texts = is.texts;
      // With `textsOnly` the rest of the change stays owed, and the next order names it again.
      if (!textsOnly) open.sources = is.sources;
    }
    if (p.hour !== null && open.hour !== p.hour) {
      await setHour(open.game.page, p.hour);
      open.hour = p.hour;
    }
    return open.game;
  }

  async #start(p: Page, is: { sources: Sources; texts: Texts }, why: string, say: (line: string) => void): Promise<Game> {
    say(`nowy start (${why})`);
    await this.close();
    const free = freemem() / 1e9;
    if (free < p.free) throw new Error(`wolne ${free.toFixed(1)} GB pamięci, a otwarta strona potrzebuje ${p.free}: zamknij inny podgląd (pnpm podglad --stop) albo użyj pnpm zdjecia --ci`);
    const from = Date.now();
    const dist = join(this.#root, "reports/podglad/dist");
    // The texts' reader is a Vite server, which leaves `development` in this process's environment: the build would take React's slow code.
    const b = spawnSync("pnpm", ["--filter", "@seki/app", "exec", "vite", "build", "--logLevel", "error", "--outDir", dist, "--emptyOutDir"], { cwd: this.#root, encoding: "utf8", env: { ...process.env, NODE_ENV: "production" } });
    if (b.status !== 0) throw new Error(`gra się nie buduje:\n${`${b.stdout}${b.stderr}`.trim().slice(-1500)}`);
    const built = seconds(from);
    const game = await p.open(dist);
    this.#open = { game, key: p.key, hour: p.hour, ...is };
    say(`build ${built}, start ${game.seconds} s`);
    return game;
  }

  async close(): Promise<void> {
    const open = this.#open;
    this.#open = null;
    await open?.game.stop();
  }
}

const seconds = (from: number): string => `${((Date.now() - from) / 1000).toFixed(1)} s`;

const serve = async (root: string): Promise<void> => {
  const preview = new Preview(root);
  const state = statePath(root);
  let last: Promise<unknown> = Promise.resolve();
  const end = async (): Promise<void> => {
    rmSync(state, { force: true });
    await preview.close();
    process.exit(0);
  };
  let idle = setTimeout(() => void end(), IDLE_MS);
  const server = createServer((rq, rs) => {
    if (rq.method === "DELETE") {
      rs.end();
      void last.finally(() => void end());
      return;
    }
    let body = "";
    rq.on("data", (d: Buffer) => (body += d.toString()));
    rq.on("end", () => {
      clearTimeout(idle);
      const mine = last.then(async () => {
        const say = (line: string): void => void rs.write(`${line}\n`);
        let good = false;
        try {
          good = await preview.run(JSON.parse(body) as Order, say);
        } catch (e) {
          say(`błąd: ${(e as Error).message}`);
          // After an error nobody knows what the page shows; the next order starts a new one.
          await preview.close();
        }
        rs.end(good ? "OK\n" : "ZLE\n");
        idle.refresh();
      });
      last = mine;
    });
  });
  // The order of a long start keeps one request open for minutes.
  server.requestTimeout = 0;
  for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => void end());
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  mkdirSync(join(root, "reports/podglad"), { recursive: true });
  writeFileSync(state, JSON.stringify({ pid: process.pid, port: (server.address() as AddressInfo).port } satisfies State));
  idle = setTimeout(() => void end(), IDLE_MS);
};

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) await serve(process.argv[2]!);
