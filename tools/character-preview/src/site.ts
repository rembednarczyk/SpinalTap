/**
 * The preview's page built once per state of its sources, and a server for it on a free local port. Nothing here
 * goes into the game: the page is a separate bundle under `node_modules/.cache`.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { build } from "vite";

export const ROOT = resolve(import.meta.dirname, "../../..");
export const PUBLIC = join(ROOT, "packages/app/public");
const CACHE = join(ROOT, "node_modules/.cache/character-preview");
/** Everything the page is built of. */
const SOURCES = ["packages/core/src", "packages/sim/src", "packages/engine/src", "packages/app/src/map-tiles-fetch.ts", "packages/app/src/sha256.ts", "tools/character-preview/src", "pnpm-lock.yaml"];
const KEEP = 2;

const filesOf = (path: string): string[] =>
  statSync(path).isDirectory() ? readdirSync(path, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)) : [path];

/** A key of the sources' names, sizes and times: a hash of their text would read the whole city's tables. */
const sourceKey = (page: string): string => {
  const h = createHash("sha256").update(page);
  for (const f of [...SOURCES, relative(ROOT, page)].flatMap((s) => filesOf(join(ROOT, s))).sort()) {
    const s = statSync(f);
    h.update(`${f} ${s.size} ${s.mtimeMs}\n`);
  }
  return h.digest("hex").slice(0, 16);
};

/** The folder of the built page (the preview's, or another tool's in the same renderer), from the cache when no source changed. */
export const builtPage = async (page = join(import.meta.dirname, "page")): Promise<string> => {
  const out = join(CACHE, sourceKey(page));
  if (existsSync(join(out, "index.html"))) return out;
  mkdirSync(CACHE, { recursive: true });
  const making = `${out}-${process.pid}`;
  await build({
    configFile: false,
    root: page,
    base: "./",
    publicDir: false,
    logLevel: "error",
    build: { target: "es2022", outDir: making, emptyOutDir: true, minify: false, chunkSizeWarningLimit: 50_000 },
  });
  if (existsSync(out)) rmSync(making, { recursive: true, force: true });
  else renameSync(making, out);
  // Another run may clear the same folders at the same moment, so one may be gone.
  const age = (d: string): number => statSync(d, { throwIfNoEntry: false })?.mtimeMs ?? 0;
  const old = readdirSync(CACHE).map((d) => join(CACHE, d)).sort((a, b) => age(b) - age(a));
  for (const d of old.slice(KEEP)) rmSync(d, { recursive: true, force: true });
  return out;
};

const TYPES: Readonly<Record<string, string>> = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm" };

export interface Server {
  readonly url: string;
  close(): void;
}

/** The page at `/`, the game's public files at `/gra/`, `/map/` and `/garments/`, the given files at `/plik/<n>/` and their compressed twins at `/plik/<n>/ktx2/`. */
export const serve = async (page: string, files: readonly string[]): Promise<Server> => {
  const under = (dir: string, path: string): string | null => {
    const f = resolve(dir, `.${sep}${path}`);
    return f.startsWith(dir + sep) ? f : null;
  };
  const givenFile = (file: string | undefined, compressed: boolean): string | null => (file && compressed ? join(dirname(file), "ktx2", basename(file)) : (file ?? null));
  const server = createServer((ask, answer) => {
    const path = decodeURIComponent(new URL(ask.url ?? "/", "http://x").pathname);
    const given = /^\/plik\/(\d+)\/(ktx2\/)?/.exec(path);
    const file = given ? givenFile(files[Number(given[1])], given[2] !== undefined) : path.startsWith("/gra/") ? under(PUBLIC, path.slice(5)) : /^\/(map|garments)\//.test(path) ? under(PUBLIC, path) : under(page, path === "/" ? "index.html" : path);
    if (!file || !existsSync(file) || !statSync(file).isFile()) {
      answer.writeHead(404).end();
      return;
    }
    answer.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("serwer podglądu bez portu");
  return { url: `http://127.0.0.1:${address.port}`, close: () => void server.close() };
};
