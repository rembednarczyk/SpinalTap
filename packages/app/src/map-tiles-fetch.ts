import { MAP_TRAFFIC_ROUTES_FILE, type MapTileIndex, type MapTilePort, checkMapTileFormat } from "@seki/core";

/** The fetch the port uses: the browser's by default, a test's own otherwise. */
export type Fetch = (url: string, init?: { cache?: "no-cache" }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }>;

/**
 * SHA-256 of the text's UTF-8 bytes, hex, and their count. A page served over plain HTTP from another host than
 * localhost (a phone on the LAN) has no `crypto.subtle`: there the digest is not known (null) and only the size is checked.
 */
const digestOf = async (text: string): Promise<{ sha256: string | null; bytes: number }> => {
  const bytes = new TextEncoder().encode(text);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return { sha256: null, bytes: bytes.length };
  const hash = new Uint8Array(await subtle.digest("SHA-256", bytes));
  return { sha256: Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join(""), bytes: bytes.length };
};

/**
 * The game's `MapTilePort` (ADR-0114 E1a): the tiles from the server next to the page
 * (`packages/app/public/map`, copied into the build; relative, as the build's `base`, so the
 * APK's WebView and any sub-path serve them too). The index is asked for again every start
 * (`no-cache`), a layer's address carries its digest, so a cache never gives an old tile. The
 * traffic's table of routes (ADR-0115 B3c5c2) the same way, and taken only when its size and
 * digest are the index's: the game holds it whole, and its routes' indices are the tiles' graph's.
 */
export const fetchTilePort = (base = "map/", get: Fetch = (url, init) => fetch(url, init)): MapTilePort => {
  let index: MapTileIndex | undefined;
  const answer = async (url: string, init?: { cache?: "no-cache" }) => {
    const res = await get(url, init);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    return res;
  };
  return {
    index: async () => {
      const got = (await (await answer(`${base}index.json`, { cache: "no-cache" })).json()) as MapTileIndex;
      checkMapTileFormat(got.format, `${base}index.json`);
      index = got;
      return got;
    },
    load: async (id, layer) => {
      const sha = index?.tiles.find((t) => t.id === id)?.layers[layer].sha256;
      return (await answer(`${base}${id}.${layer}.json${sha ? `?v=${sha.slice(0, 12)}` : ""}`)).json();
    },
    routes: async () => {
      const file = `${base}${MAP_TRAFFIC_ROUTES_FILE}`;
      if (!index) throw new Error(`${file}: asked for before the index`);
      const want = index.routes;
      const text = await (await answer(`${file}?v=${want.sha256.slice(0, 12)}`)).text();
      const got = await digestOf(text);
      if (got.bytes !== want.bytes || (got.sha256 !== null && got.sha256 !== want.sha256)) {
        throw new Error(`${file}: ${got.bytes} B, sha256 ${got.sha256?.slice(0, 12) ?? "unknown"}; the index lists ${want.bytes} B, ${want.sha256.slice(0, 12)}`);
      }
      return JSON.parse(text) as unknown;
    },
  };
};
