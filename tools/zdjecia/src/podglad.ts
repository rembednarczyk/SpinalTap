import { spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, rmSync } from "node:fs";
import { request } from "node:http";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { repoRoot } from "../../dowod/src/copies.ts";
import { STRIP_SIZE, type StripOrder } from "./pasek.ts";
import { frameNames, parsePlan, planJson } from "./spec.ts";
import { statePath, type Order, type State } from "./zywa.ts";

const HELP = `Podgląd na żywo: gra zostaje otwarta, a zmiana w shaderze wchodzi do niej w kilka sekund, bez budowania i nowego startu.
Użycie: pnpm podglad <kadr|lista.json>… [--parametry "weather=clear&look=full"] [--godzina 22] [--rozmiar 1280x720] [--out <katalog>]
  pnpm podglad --arena stop chod cios [--godzina 13] [--rozmiar 1056x480]: pasek klatek ruchu z areny (z boku i z przodu), jeden PNG na sytuację
  pnpm podglad … --sam-shader: podmień tylko teksty shaderów, choć zmieniły się też liczby albo kod w TS (reszta zmiany nie wejdzie)
  pnpm podglad --stop: zamknij grę i oddaj 4,6 GB pamięci; po 30 minutach bez zleceń zamyka się sama
Wejście: pliki na dysku tego worktree, także przed commitem; kadry po nazwie: ${frameNames().join(", ")};
  albo lista jak w pnpm zdjecia (docs/agenci-kroki/zdjecia.md). Zmiana poza tekstem shaderów sama buduje grę i startuje ją od nowa.
Wyjście: <out>/<kadr>.png (domyślnie reports/podglad/zdjecia) i linie mówiące, co zrobiono: podmiana, nowy start z powodem, czasy.
Kody: 0 wszystkie zdjęcia są, 1 shader albo gra się nie buduje lub zdjęcia brakuje, 2 zły argument.`;

interface Args {
  readonly stop: boolean;
  readonly order: Order;
}

const sizeOf = (text: string): readonly [number, number] => {
  const size = /^(\d+)x(\d+)$/.exec(text);
  if (!size) throw new Error("--rozmiar: SZERxWYS, na przykład 1280x720");
  return [Number(size[1]), Number(size[2])];
};

export const parsePodgladArgs = (argv: readonly string[]): Args => {
  const { values: v, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { parametry: { type: "string" }, godzina: { type: "string" }, rozmiar: { type: "string" }, out: { type: "string", default: "reports/podglad/zdjecia" }, arena: { type: "boolean", default: false }, "sam-shader": { type: "boolean", default: false }, stop: { type: "boolean", default: false } },
  });
  const order = (plan: unknown, arena: StripOrder | null = null): Args => ({ stop: v.stop, order: { plan, arena, out: resolve(v.out), textsOnly: v["sam-shader"] } });
  if (v.stop) return order(null);
  if (positionals.length === 0) throw new Error(v.arena ? "podaj sytuację areny: stop, chod, cios, powalony, oslona, oslona-ranny, auto" : "podaj kadr albo listę zdjęć");
  if (v.arena) {
    const hour = Number(v.godzina ?? 13);
    if (!(hour >= 0 && hour < 24)) throw new Error("--godzina: od 0 do 24");
    return order(null, { situations: positionals, params: v.parametry ?? "", hour, size: v.rozmiar === undefined ? STRIP_SIZE : sizeOf(v.rozmiar) });
  }
  const list = positionals.find((p) => p.endsWith(".json"));
  if (list) {
    if (positionals.length > 1 || v.parametry !== undefined || v.godzina !== undefined || v.rozmiar !== undefined) throw new Error("lista zdjęć ma w sobie kadry, parametry, godzinę i rozmiar: podaj ją samą");
    return order(planJson(parsePlan(JSON.parse(readFileSync(list, "utf8")), dirname(resolve(list)))));
  }
  const common = { parametry: v.parametry ?? "", godzina: Number(v.godzina ?? 22), rozmiar: sizeOf(v.rozmiar ?? "1280x720") };
  return order(planJson(parsePlan({ wspolne: common, zdjecia: [{ kadry: positionals }] }, null)));
};

const alive = (root: string): State | null => {
  const path = statePath(root);
  if (!existsSync(path)) return null;
  const s = JSON.parse(readFileSync(path, "utf8")) as State;
  try {
    process.kill(s.pid, 0);
    return s;
  } catch {
    rmSync(path, { force: true });
    return null;
  }
};

const WAKE_MS = 20_000;

const wake = async (root: string): Promise<State> => {
  const now = alive(root);
  if (now) return now;
  mkdirSync(dirname(statePath(root)), { recursive: true });
  const log = openSync(join(dirname(statePath(root)), "dziennik.txt"), "w");
  // Its own session: the game outlives the command, its `timeout` and its place in the queue.
  spawn(process.execPath, [join(import.meta.dirname, "zywa.ts"), root], { cwd: root, detached: true, stdio: ["ignore", log, log] }).unref();
  for (const end = Date.now() + WAKE_MS; Date.now() < end; await new Promise((r) => setTimeout(r, 100))) {
    const s = alive(root);
    if (s) return s;
  }
  throw new Error(`proces podglądu nie wstał w ${WAKE_MS / 1000} s, zob. reports/podglad/dziennik.txt`);
};

/** Sends the order and prints its lines as they come; whether every picture is there. */
const send = (s: State, method: "POST" | "DELETE", body: string): Promise<boolean> =>
  new Promise((done, fail) => {
    const rq = request({ host: "127.0.0.1", port: s.port, method }, (rs) => {
      let tail = "";
      rs.setEncoding("utf8");
      rs.on("data", (d: string) => {
        const lines = (tail + d).split("\n");
        tail = lines.pop()!;
        for (const l of lines) if (l === "OK" || l === "ZLE") done(l === "OK");
          else console.log(l);
      });
      rs.on("end", () => done(method === "DELETE"));
      rs.on("error", fail);
    });
    rq.on("error", fail);
    rq.end(body);
  });

const main = async (): Promise<number> => {
  let a: Args;
  try {
    a = parsePodgladArgs(process.argv.slice(2));
  } catch (e) {
    console.error(`podglad: ${(e as Error).message}\n${HELP.split("\n").slice(1, 4).join("\n")}`);
    return 2;
  }
  const root = repoRoot();
  if (a.stop) {
    const s = alive(root);
    if (s) await send(s, "DELETE", "");
    console.log(s ? "podgląd zamknięty" : "podgląd nie był otwarty");
    return 0;
  }
  const from = Date.now();
  const good = await send(await wake(root), "POST", JSON.stringify(a.order));
  console.log(`razem ${((Date.now() - from) / 1000).toFixed(1)} s`);
  return good ? 0 : 1;
};

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (process.argv.includes("--help")) console.log(HELP);
  else process.exitCode = await main();
}
