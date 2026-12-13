import { MAP_TRAFFIC_ROUTES_FILE, type MapTileIndex, type MapTilePort, checkMapTileFormat } from "@seki/core";
import { sha256Hex } from "./sha256";

/** The fetch the port uses: the browser's by default, a test's own otherwise. */
export type Fetch = (url: string, init?: { cache?: "no-cache"; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }>;

/**
 * How long a request of the port may take, its body read too (ms; ADR-0115 B3c8d): the largest layer (some 0.5 MB on
 * the map of 12.12) at 17 KB/s. One that takes longer is given up and fails, as a server that answers 503 does, so the
 * stream asks for the tile again after its wait (`TILE_RETRY_FRAMES`) instead of a request hanging for good, which
 * would leave the tile on its way and the game holding without a word.
 */
export const TILE_FETCH_MS = 30_000;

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
 * traffic's table of routes (ADR-0115 B3c5c2) the same way, and taken only when its size and
 * digest are the index's: the game holds it whole, and its routes' indices are the tiles' graph's. A request that
 * takes longer than `limit` ms fails (`TILE_FETCH_MS`, Timeout of Nygard's "Release It!": a call that may hang has one).
 */
export const fetchTilePort = (base = "map/", get: Fetch = (url, init) => fetch(url, init), limit = TILE_FETCH_MS): MapTilePort => {
  let index: MapTileIndex | undefined;
  /** The body `read` gives of the answer to `url`, within `limit`; a request over it is aborted and fails. */
  const answer = async <T>(url: string, read: (res: Awaited<ReturnType<Fetch>>) => Promise<T>, init: { cache?: "no-cache" } = {}): Promise<T> => {
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        abort.abort();
        reject(new Error(`${url}: no answer in ${limit / 1000} s`));
      }, limit);
    });
    const asked = (async () => {
      const res = await get(url, { ...init, signal: abort.signal });
      if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
      return read(res);
    })();
    try {
      return await Promise.race([asked, late]);
    } finally {
      clearTimeout(timer);
    }
  };
  return {
    index: async () => {
      const got = (await answer(`${base}index.json`, (res) => res.json(), { cache: "no-cache" })) as MapTileIndex;
      checkMapTileFormat(got.format, `${base}index.json`);
      index = got;
      return got;
    },
    load: async (id, layer) => {
      const sha = index?.tiles.find((t) => t.id === id)?.layers[layer].sha256;
      return answer(`${base}${id}.${layer}.json${sha ? `?v=${sha.slice(0, 12)}` : ""}`, (res) => res.json());
    },
    routes: async () => {
      const file = `${base}${MAP_TRAFFIC_ROUTES_FILE}`;
      if (!index) throw new Error(`${file}: asked for before the index`);
      const want = index.routes;
      const text = await answer(`${file}?v=${want.sha256.slice(0, 12)}`, (res) => res.text());
      const got = digestOf(text);
      if (got.bytes !== want.bytes || got.sha256 !== want.sha256) {
        throw new Error(`${file}: ${got.bytes} B, sha256 ${got.sha256.slice(0, 12)}; the index lists ${want.bytes} B, ${want.sha256.slice(0, 12)}`);
      }
      return JSON.parse(text) as unknown;
    },
  };
};
