import { MAP_TRAFFIC_ROUTES_FILE, type MapTileFile, type MapTileIndex, type MapTilePort, checkMapTileFormat } from "@seki/core";
import { sha256Hex } from "./sha256";

/** The fetch the port uses: the browser's by default, a test's own otherwise; `body` read as it comes, when there is one. */
export type Fetch = (
  url: string,
  init?: { cache?: "no-cache"; signal?: AbortSignal },
) => Promise<{ ok: boolean; status: number; body?: ReadableStream<Uint8Array> | null; json(): Promise<unknown>; text(): Promise<string> }>;

/**
 * How long the port may go without a byte coming to any of its requests (ms; ADR-0115 B3c8d, v1706b): an answer's head
 * or a piece of a body, of whichever request. Then every request on its way is given up and fails, as a server that
 * answers 503 does, so the stream asks for the tiles again after its wait (`TILE_RETRY_FRAMES`) instead of requests
 * hanging for good, which would leave the tiles on their way and the game holding without a word. A limit per request
 * would fail a slow link that is still bringing: the boot asks for some 40 layers at once (4.2 MB on the map of 12.12),
 * which share the link, and over HTTP/1.1 the browser sends six at a time, so the others wait in its queue without a
 * byte. A limit of the whole request failed the boot below some 140 KB/s (v1706), one of each request's silence below
 * some 120 KB/s (v1706b).
 */
export const TILE_IDLE_MS = 30_000;

/** SHA-256 of the text's UTF-8 bytes, hex, and their count: on every page, `crypto.subtle` or not (`sha256.ts`). */
const digestOf = (text: string): { sha256: string; bytes: number } => {
  const bytes = new TextEncoder().encode(text);
  return { sha256: sha256Hex(bytes), bytes: bytes.length };
};

/**
 * The game's `MapTilePort` (ADR-0114 E1a): the tiles from the server next to the page
 * (`packages/app/public/map`, copied into the build; relative, as the build's `base`, so the
 * APK's WebView and any sub-path serve them too). The index is asked for again every start
 * (`no-cache`), a layer's address carries its digest, so a cache never gives an old tile. The
 * traffic's table of routes (ADR-0115 B3c5c2) the same way. Each is taken only when its size and digest are the
 * index's: the game holds the table whole, and its routes' indices are the tiles' graph's; a tile that left and comes
 * back is the tile it let go of (ADR-0115 B3c8d2), as the read points that keep only their numbers and the ids of
 * those pinned off their chunks (G-188) take it to be, not that of a map baked again since the index. The requests on
 * their way fail once the port goes `limit` ms without a byte (`TILE_IDLE_MS`, Timeout of Nygard's "Release It!": a call that may hang has one).
 */
export const fetchTilePort = (base = "map/", get: Fetch = (url, init) => fetch(url, init), limit = TILE_IDLE_MS): MapTilePort => {
  let index: MapTileIndex | undefined;
  /** The requests on their way, each with what gives it up. */
  const pending = new Set<() => void>();
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  /** A byte came to any request (or one started with none on its way): the port's limit runs again from now. */
  const alive = () => {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => {
      for (const stall of [...pending]) stall();
    }, limit);
  };
  /** The answer to `url` as JSON or text; given up, aborted, when the port got no byte for `limit` ms. */
  const answer = async (url: string, as: "json" | "text", init: { cache?: "no-cache" } = {}): Promise<unknown> => {
    const abort = new AbortController();
    let stall: () => void = () => {};
    const stalled = new Promise<never>((_, reject) => {
      stall = () => {
        abort.abort();
        reject(new Error(`${url}: nothing came to the port in ${limit / 1000} s`));
      };
    });
    if (pending.size === 0) alive();
    pending.add(stall);
    const asked = (async () => {
      const res = await get(url, { ...init, signal: abort.signal });
      alive();
      if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
      if (!res.body) return as === "json" ? res.json() : res.text();
      const reader = res.body.getReader();
      const parts: Uint8Array[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        alive();
        parts.push(value);
      }
      const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
      parts.reduce((at, p) => (bytes.set(p, at), at + p.length), 0);
      const text = new TextDecoder().decode(bytes);
      return as === "json" ? (JSON.parse(text) as unknown) : text;
    })();
    try {
      return await Promise.race([asked, stalled]);
    } finally {
      pending.delete(stall);
      if (pending.size === 0) clearTimeout(watchdog);
    }
  };
  /**
   * The file at `file` as JSON, taken only when its size and digest are `want`'s (the index's): a file of another bake
   * fails as a server's error does, so the stream asks again and names the tile once it gives up (`stuck`).
   */
  const checked = async (file: string, want: MapTileFile): Promise<unknown> => {
    const text = (await answer(`${file}?v=${want.sha256.slice(0, 12)}`, "text")) as string;
    const got = digestOf(text);
    if (got.bytes !== want.bytes || got.sha256 !== want.sha256) {
      throw new Error(`${file}: ${got.bytes} B, sha256 ${got.sha256.slice(0, 12)}; the index lists ${want.bytes} B, ${want.sha256.slice(0, 12)}`);
    }
    return JSON.parse(text) as unknown;
  };
  return {
    index: async () => {
      const got = (await answer(`${base}index.json`, "json", { cache: "no-cache" })) as MapTileIndex;
      checkMapTileFormat(got.format, `${base}index.json`);
      index = got;
      return got;
    },
    load: async (id, layer) => {
      const file = `${base}${id}.${layer}.json`;
      if (!index) throw new Error(`${file}: asked for before the index`);
      const want = index.tiles.find((t) => t.id === id)?.layers[layer];
      if (!want) throw new Error(`${file}: the index lists no tile ${id}`);
      return checked(file, want);
    },
    routes: async () => {
      const file = `${base}${MAP_TRAFFIC_ROUTES_FILE}`;
      if (!index) throw new Error(`${file}: asked for before the index`);
      return checked(file, index.routes);
    },
  };
};
