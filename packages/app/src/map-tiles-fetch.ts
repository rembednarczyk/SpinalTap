import { type MapTileIndex, type MapTilePort, checkMapTileFormat } from "@seki/core";

/** The fetch the port uses: the browser's by default, a test's own otherwise. */
export type Fetch = (url: string, init?: { cache?: "no-cache" }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/**
 * The game's `MapTilePort` (ADR-0114 E1a): the tiles from the server next to the page
 * (`packages/app/public/map`, copied into the build; relative, as the build's `base`, so the
 * APK's WebView and any sub-path serve them too). The index is asked for again every start
 * (`no-cache`), a layer's address carries its digest, so a cache never gives an old tile.
 */
export const fetchTilePort = (base = "map/", get: Fetch = (url, init) => fetch(url, init)): MapTilePort => {
  let index: MapTileIndex | undefined;
  const json = async (url: string, init?: { cache?: "no-cache" }): Promise<unknown> => {
    const res = await get(url, init);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    return res.json();
  };
  return {
    index: async () => {
      const got = (await json(`${base}index.json`, { cache: "no-cache" })) as MapTileIndex;
      checkMapTileFormat(got.format, `${base}index.json`);
      index = got;
      return got;
    },
    load: async (id, layer) => {
      const sha = index?.tiles.find((t) => t.id === id)?.layers[layer].sha256;
      return json(`${base}${id}.${layer}.json${sha ? `?v=${sha.slice(0, 12)}` : ""}`);
    },
  };
};
